import { protectResponse } from "@/lib/supabase/cache";
import { NextResponse, type NextRequest } from "next/server";

import { ensureUserProfile } from "@/lib/auth";
import { detailReturn } from "@/lib/detail-return";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

const safeErrorDetails = (error: unknown) => {
  if (!error || typeof error !== "object") return { name: "UnknownError" };

  const candidate = error as { name?: unknown; code?: unknown };

  return {
    name: typeof candidate.name === "string" ? candidate.name : "UnknownError",
    code: typeof candidate.code === "string" ? candidate.code : undefined,
  };
};

export async function GET(request: NextRequest) {
  const cacheHeaders = {};
  function redirect(path: string) {
    const response = NextResponse.redirect(new URL(path, request.url));
    protectResponse(response.headers, cacheHeaders);
    return response;
  }
  const redirectToLoginError = (error: string) => redirect("/auth/login?error=" + encodeURIComponent(error));

  if (!isSupabaseConfigured()) {
    return redirectToLoginError("configuration");
  }

  const code = request.nextUrl.searchParams.get("code");
  const flowId = request.nextUrl.searchParams.get("sb_flow_id");
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const type = request.nextUrl.searchParams.get("type");
  const hasPkceParameters = Boolean(code || flowId);
  const hasTokenHashParameters = Boolean(tokenHash || type);

  if (hasPkceParameters && hasTokenHashParameters) {
    return redirectToLoginError("invalid-link");
  }

  const supabase = await createClient(cacheHeaders);

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(
      code,
      flowId ? { flowId } : undefined,
    );

    if (error) {
      return redirectToLoginError("invalid-link");
    }
  } else if (tokenHash && type === "email") {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: "email",
    });

    if (error) {
      return redirectToLoginError("invalid-link");
    }
  } else {
    return redirectToLoginError("invalid-link");
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    await supabase.auth.signOut();
    return redirectToLoginError("invalid-link");
  }

  try {
    await ensureUserProfile(user.id);
  } catch (error) {
    console.error("Auth profile provisioning failed.", safeErrorDetails(error));
    await supabase.auth.signOut();
    return redirectToLoginError("profile-setup");
  }

  return redirect(detailReturn(request.nextUrl.searchParams.get("next")) || "/community?auth=signed-in");
}
