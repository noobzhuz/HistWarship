import { createClient } from "@supabase/supabase-js";
import { maxAvatarBytes } from "./crop";
import { databaseTarget, developmentProject, productionProject, productionSite } from "../supabase/targets";

export const bucket = "avatars";
export const developmentOrigin = "https://" + developmentProject + ".supabase.co";
const publicPath = "/storage/v1/object/public/" + bucket + "/";
export const developmentPrefix = developmentOrigin + publicPath;

export function approvedAvatarSite() {
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  switch (process.env.VERCEL_ENV) {
    case "production": return site === productionSite;
    case "preview": return site === "https://warship-explorer-git-v2-warship-explorer.vercel.app";
    case undefined:
    case "development": return site === "http://localhost:3000";
    default: return false;
  }
}

export function managedKey(url: string | null, publicPrefix: string) {
  if (!url?.startsWith(publicPrefix)) return null;
  const key = url.slice(publicPrefix.length);
  return /^v1\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.webp$/.test(key) ? key : null;
}

// Imported exclusively by Node route handlers and guarded development scripts.
// Never reuse the SSR client or forward cookies, redirects or user headers.
export function checkAvatarTarget() {
  const project = process.env.VERCEL_ENV === "production" ? productionProject : developmentProject;
  const origin = "https://" + project + ".supabase.co";
  const key = process.env.AVATAR_STORAGE_SECRET_KEY;
  if (typeof window !== "undefined" || !key || !/^sb_secret_[\w-]+$/.test(key) ||
      !approvedAvatarSite() ||
      process.env.NEXT_PUBLIC_SUPABASE_URL !== origin ||
      !/^sb_publishable_[\w-]+$/.test(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "") ||
      !databaseTarget(process.env.DATABASE_URL, project) ||
      !databaseTarget(process.env.DIRECT_URL, project, true)) {
    throw new Error("Avatar storage configuration unavailable");
  }
  return origin;
}

function storageClient(origin: string) {
  return createClient(origin, process.env.AVATAR_STORAGE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: (input, init) => fetch(input, {
      ...init, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(10000),
    }) },
  }).storage;
}

export function developmentStorage() {
  const origin = checkAvatarTarget();
  if (origin !== developmentOrigin) throw new Error("Development storage only");
  return storageClient(origin);
}

export async function publisher() {
  const origin = checkAvatarTarget();
  const storage = storageClient(origin);
  const publicPrefix = origin + publicPath;
  const { data, error } = await storage.getBucket(bucket);
  if (error || !data.public || Number(data.file_size_limit) !== maxAvatarBytes ||
      data.allowed_mime_types?.length !== 1 || data.allowed_mime_types[0] !== "image/webp") {
    throw new Error("Check avatar bucket configuration");
  }
  const objects = storage.from(bucket);
  return {
    publicPrefix,
    async upload(key: string, bytes: Buffer) {
      if (!managedKey(publicPrefix + key, publicPrefix)) throw new Error("Invalid key");
      const { error } = await objects.upload(key, bytes, {
        contentType: "image/webp", upsert: false, cacheControl: "300",
      });
      if (error) throw new Error("Avatar upload failed");
    },
    async remove(key: string) {
      if (!managedKey(publicPrefix + key, publicPrefix)) throw new Error("Invalid key");
      const { error } = await objects.remove([key]);
      if (error) throw new Error("Could not remove avatar");
    },
  };
}

export type Publisher = Awaited<ReturnType<typeof publisher>>;
