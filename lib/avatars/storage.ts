import { createClient } from "@supabase/supabase-js";
import { maxAvatarBytes } from "./crop";
import { databaseTargetIssue, developmentProject, productionProject, productionSite } from "../supabase/targets";

export const bucket = "avatars";
export const developmentOrigin = "https://" + developmentProject + ".supabase.co";
const publicPath = "/storage/v1/object/public/" + bucket + "/";
export const developmentPrefix = developmentOrigin + publicPath;

function avatarSiteIssue() {
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  const env = process.env.VERCEL_ENV;
  if (env && /\s/.test(env)) return "VERCEL_ENV_WHITESPACE";
  if (env === undefined && site !== "http://localhost:3000") return "VERCEL_ENV_MISSING";
  if (!site) return "SITE_MISSING";
  if (/\s/.test(site)) return "SITE_WHITESPACE";
  switch (env) {
    case "production": return site === productionSite ? null : "SITE_MISMATCH";
    case "preview": return site === "https://warship-explorer-git-v2-warship-explorer.vercel.app" ? null : "SITE_MISMATCH";
    case undefined:
    case "development": return site === "http://localhost:3000" ? null : "SITE_MISMATCH";
    default: return "VERCEL_ENV_UNSUPPORTED";
  }
}

export function approvedAvatarSite() {
  return avatarSiteIssue() === null;
}

export function managedKey(url: string | null, publicPrefix: string) {
  if (!url?.startsWith(publicPrefix)) return null;
  const key = url.slice(publicPrefix.length);
  return /^v1\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.webp$/.test(key) ? key : null;
}

function targetIssue(project: typeof productionProject | typeof developmentProject) {
  if (typeof window !== "undefined") return "BROWSER_RUNTIME";
  const siteIssue = avatarSiteIssue();
  if (siteIssue) return siteIssue;
  const key = process.env.AVATAR_STORAGE_SECRET_KEY;
  if (!key) return "SECRET_MISSING";
  if (/\s/.test(key)) return "SECRET_WHITESPACE";
  if (!/^sb_secret_[\w-]+$/.test(key)) return "SECRET_FORMAT";
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) return "SUPABASE_URL_MISSING";
  if (/\s/.test(url)) return "SUPABASE_URL_WHITESPACE";
  if (url !== "https://" + project + ".supabase.co") return "SUPABASE_URL_MISMATCH";
  const publishable = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!publishable) return "PUBLISHABLE_MISSING";
  if (/\s/.test(publishable)) return "PUBLISHABLE_WHITESPACE";
  if (!/^sb_publishable_[\w-]+$/.test(publishable)) return "PUBLISHABLE_FORMAT";
  const runtime = databaseTargetIssue(process.env.DATABASE_URL, project);
  if (runtime) return `DATABASE_URL_${runtime}` as const;
  const direct = databaseTargetIssue(process.env.DIRECT_URL, project, true);
  if (direct) return `DIRECT_URL_${direct}` as const;
  return null;
}

type Reason = NonNullable<ReturnType<typeof targetIssue>>
  | "DEVELOPMENT_ONLY" | "CLIENT_INIT" | "BUCKET_REQUEST" | "BUCKET_DENIED"
  | "BUCKET_MISSING" | "BUCKET_PRIVATE" | "BUCKET_SIZE" | "BUCKET_MIME_COUNT" | "BUCKET_MIME_TYPE"
  | "UPLOAD_KEY" | "REMOVE_KEY" | "UPLOAD_FAILED" | "REMOVE_FAILED";

// Only fixed codes. Never log SDK errors, request context, URLs or input values.
function reject(reason: Reason, message: string): never {
  if (typeof window === "undefined") console.error("[avatar-storage]", reason);
  throw new Error(message);
}

export function checkAvatarTarget() {
  const project = process.env.VERCEL_ENV === "production" ? productionProject : developmentProject;
  const issue = targetIssue(project);
  if (issue) reject(issue, "Avatar storage configuration unavailable");
  return "https://" + project + ".supabase.co";
}

// Never reuse the SSR client or forward cookies, redirects or user headers.
function storageClient(origin: string) {
  try {
    return createClient(origin, process.env.AVATAR_STORAGE_SECRET_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: { fetch: (input, init) => fetch(input, {
        ...init, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(10000),
      }) },
    }).storage;
  } catch {
    reject("CLIENT_INIT", "Avatar storage configuration unavailable");
  }
}

export function developmentStorage() {
  const origin = checkAvatarTarget();
  if (origin !== developmentOrigin) reject("DEVELOPMENT_ONLY", "Development storage only");
  return storageClient(origin);
}

export async function publisher() {
  const origin = checkAvatarTarget();
  const storage = storageClient(origin);
  const publicPrefix = origin + publicPath;
  const message = "Check avatar bucket configuration";
  const { data, error } = await storage.getBucket(bucket).catch(() => reject("BUCKET_REQUEST", message));
  if (error) {
    const status = error.status;
    if (status === 401 || status === 403) reject("BUCKET_DENIED", message);
    if (status === 404) reject("BUCKET_MISSING", message);
    reject("BUCKET_REQUEST", message);
  }
  if (!data) reject("BUCKET_MISSING", message);
  if (!data.public) reject("BUCKET_PRIVATE", message);
  if (Number(data.file_size_limit) !== maxAvatarBytes) reject("BUCKET_SIZE", message);
  if (data.allowed_mime_types?.length !== 1) reject("BUCKET_MIME_COUNT", message);
  if (data.allowed_mime_types[0] !== "image/webp") reject("BUCKET_MIME_TYPE", message);
  const objects = storage.from(bucket);
  return {
    publicPrefix,
    async upload(key: string, bytes: Buffer) {
      if (!managedKey(publicPrefix + key, publicPrefix)) reject("UPLOAD_KEY", "Invalid key");
      const { error } = await objects.upload(key, bytes, {
        contentType: "image/webp", upsert: false, cacheControl: "300",
      });
      if (error) reject("UPLOAD_FAILED", "Avatar upload failed");
    },
    async remove(key: string) {
      if (!managedKey(publicPrefix + key, publicPrefix)) reject("REMOVE_KEY", "Invalid key");
      const { error } = await objects.remove([key]);
      if (error) reject("REMOVE_FAILED", "Could not remove avatar");
    },
  };
}

export type Publisher = Awaited<ReturnType<typeof publisher>>;
