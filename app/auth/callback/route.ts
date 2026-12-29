import { protectResponse } from "@/lib/supabase/cache";
import { NextResponse, type NextRequest } from "next/server";

import { writeFlow } from "@/lib/auth/state";
import { verified } from "@/lib/auth/flow";
import { ensureUserProfile } from "@/lib/auth";
import { detailReturn } from "@/lib/detail-return";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const cacheHeaders = {};
  // Use the configured site rather than a proxy-supplied Host or Next's
  // normalized loopback hostname. Keep the session on its original origin.
  const site = process.env.NEXT_PUBLIC_SITE_URL || request.url;
  function redirect(path: string) {
    const response = NextResponse.redirect(new URL(path, site));
    protectResponse(response.headers, cacheHeaders);
    response.headers.set("Referrer-Policy", "no-referrer");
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

  let expectedUserId: string | undefined;
  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(
      code,
      flowId ? { flowId } : undefined,
    );

    if ("redirectType" in data && data.redirectType === "recovery") {
      await supabase.auth.signOut({ scope: "local" });
      return redirectToLoginError("invalid-link");
    }
    expectedUserId = data.session?.user.id;
    if (error || !expectedUserId) {
      return redirectToLoginError("invalid-link");
    }
  } else if (tokenHash && type === "email") {
    const { data, error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: "email",
    });

    expectedUserId = data.session?.user.id;
    if (error || !expectedUserId) {
      return redirectToLoginError("invalid-link");
    }
  } else {
    return redirectToLoginError("invalid-link");
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !verified(user) || user.id !== expectedUserId) {
    await supabase.auth.signOut({ scope: "local" });
    return redirectToLoginError("invalid-link");
  }

  try {
    await ensureUserProfile(user.id);
  } catch {
    await supabase.auth.signOut({ scope: "local" });
    return redirectToLoginError("profile-setup");
  }

  await writeFlow(null);
  return redirect(detailReturn(request.nextUrl.searchParams.get("next")) || "/community?auth=signed-in");
}
