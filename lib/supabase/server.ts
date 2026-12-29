import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export const isSupabaseConfigured = () =>
  Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );

export async function createClient(responseHeaders?: Record<string, string>) {
  if (!isSupabaseConfigured()) {
    throw new Error("Supabase Auth environment variables are not configured.");
  }

  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookieOptions: { httpOnly: true, sameSite: "lax", secure: process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://") },
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet, headers) {
          // Route handlers can forward the SDK headers on their final response.
          // Middleware already protects Server Actions and session refreshes.
          if (responseHeaders) Object.assign(responseHeaders, headers);
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // Server Components cannot write cookies. The middleware refreshes
            // sessions, while Server Actions and Route Handlers can write them.
          }
        },
      },
    },
  );
}
