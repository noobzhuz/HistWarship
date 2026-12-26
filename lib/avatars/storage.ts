import { createClient } from "@supabase/supabase-js";
import { maxAvatarBytes } from "./crop";

export const bucket = "avatars";
export const developmentOrigin = "https://djxhoinbjqwrksgguvnz.supabase.co";
export const publicPrefix = developmentOrigin + "/storage/v1/object/public/" + bucket + "/";

export function approvedAvatarSite() {
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  return process.env.VERCEL_ENV !== "production" && (
    site === "http://localhost:3000" ||
    site === "https://warship-explorer-git-v2-warship-explorer.vercel.app"
  );
}

export function managedKey(url: string | null) {
  if (!url?.startsWith(publicPrefix)) return null;
  const key = url.slice(publicPrefix.length);
  return /^v1\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.webp$/.test(key) ? key : null;
}

// Imported exclusively by Node route handlers and guarded development scripts.
// Never reuse the SSR client or forward cookies, redirects or user headers.
export function developmentStorage() {
  const key = process.env.AVATAR_STORAGE_SECRET_KEY;
  if (typeof window !== "undefined" || !key?.startsWith("sb_secret_") ||
      process.env.NEXT_PUBLIC_SUPABASE_URL !== developmentOrigin ||
      !approvedAvatarSite() ||
      !process.env.DATABASE_URL?.startsWith("postgresql://postgres.djxhoinbjqwrksgguvnz:")) {
    throw new Error("Development avatar storage unavailable");
  }
  return createClient(developmentOrigin, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: (input, init) => fetch(input, {
      ...init, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(10000),
    }) },
  }).storage;
}

export async function publisher() {
  const storage = developmentStorage();
  const { data, error } = await storage.getBucket(bucket);
  if (error || !data.public || Number(data.file_size_limit) !== maxAvatarBytes ||
      data.allowed_mime_types?.length !== 1 || data.allowed_mime_types[0] !== "image/webp") {
    throw new Error("Check avatar bucket configuration");
  }
  const objects = storage.from(bucket);
  return {
    async upload(key: string, bytes: Buffer) {
      if (!managedKey(publicPrefix + key)) throw new Error("Invalid key");
      const { error } = await objects.upload(key, bytes, {
        contentType: "image/webp", upsert: false, cacheControl: "300",
      });
      if (error) throw new Error("Avatar upload failed");
    },
    async remove(key: string) {
      if (!managedKey(publicPrefix + key)) throw new Error("Invalid key");
      const { error } = await objects.remove([key]);
      if (error) throw new Error("Could not remove avatar");
    },
  };
}

export type Publisher = Awaited<ReturnType<typeof publisher>>;
