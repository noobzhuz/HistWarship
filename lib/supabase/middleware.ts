import { needsPrivateResponse, protectResponse } from "./cache";
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (needsPrivateResponse(request.method, request.nextUrl.pathname, request.cookies.getAll())) {
    protectResponse(response.headers);
  }
  const cacheHeaders = {};
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabasePublishableKey) return response;

  const supabase = createServerClient(
    supabaseUrl,
    supabasePublishableKey,
    {
      cookieOptions: { httpOnly: true, sameSite: "lax", secure: process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://") },
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          Object.assign(cacheHeaders, headers);
          const previous = response.cookies.getAll();
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          protectResponse(response.headers, cacheHeaders);
          previous.forEach(cookie => response.cookies.set(cookie));
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  // This refreshes cookie state only. Authorization must still happen inside
  // every protected Server Action or Route Handler.
  await supabase.auth.getClaims();

  return response;
}
