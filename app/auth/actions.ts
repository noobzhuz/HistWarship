"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { detailReturn } from "@/lib/detail-return";

import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const getCallbackUrl = (target: string) => {
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL;

  if (!configuredUrl) return null;

  try {
    const siteUrl = new URL(configuredUrl);

    if (!(["http:", "https:"] as string[]).includes(siteUrl.protocol)) return null;

    siteUrl.pathname = "/auth/callback";
    siteUrl.search = "";
    if (target) siteUrl.searchParams.set("next", target);
    siteUrl.hash = "";

    return siteUrl.toString();
  } catch {
    return null;
  }
};

export async function requestMagicLink(formData: FormData) {
  const target = detailReturn(formData.get("next"));
  const suffix = target ? "&next=" + encodeURIComponent(target) : "";
  const submittedEmail = formData.get("email");
  const email = typeof submittedEmail === "string" ? submittedEmail.trim() : "";

  if (!email || email.length > 254 || !emailPattern.test(email)) {
    redirect("/auth/login?error=invalid-email" + suffix);
  }

  const callbackUrl = getCallbackUrl(target);

  if (!callbackUrl || !isSupabaseConfigured()) {
    console.error("Magic-link request failed: auth environment is not configured.");
    redirect("/auth/login?error=configuration" + suffix);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: callbackUrl,
      shouldCreateUser: true,
    },
  });

  if (error) {
    console.error("Magic-link request failed.", {
      code: error.code,
      status: error.status,
    });
    redirect((error.status === 429 ? "/auth/login?error=rate-limited" : "/auth/login?error=request-failed") + suffix);
  }

  redirect("/auth/check-email");
}

export async function logout() {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();

  if (error) {
    console.error("Sign-out failed.", {
      code: error.code,
      status: error.status,
    });
  }

  revalidatePath("/", "layout");
  redirect("/");
}
