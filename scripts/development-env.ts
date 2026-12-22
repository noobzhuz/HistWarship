import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";

export const developmentProject = "djxhoinbjqwrksgguvnz";
const productionProject = "ddsyfvmbxowseykvyozf";
const pooler = "aws-0-us-west-2.pooler.supabase.com";
const fields = [
  "DATABASE_URL", "DIRECT_URL", "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "NEXT_PUBLIC_SITE_URL",
] as const;
const unsupported = [
  "SHADOW_DATABASE_URL", "SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SECRET_KEY",
];

function refuse(reason: string): never {
  throw new Error(`Development environment blocked: ${reason}. See docs/DEVELOPMENT_ENVIRONMENT.md`);
}

function password(value: string, pooled: boolean) {
  const field = pooled ? "DATABASE_URL" : "DIRECT_URL";
  let url: URL;
  try {
    url = new URL(value);
    decodeURIComponent(url.password);
  } catch {
    return refuse(`invalid URL or password encoding in ${field}`);
  }

  // Exact authority and options prevent host overrides, ambiguous credentials and extra parameters.
  const suffix = pooled ? "6543/postgres?pgbouncer=true&sslmode=require" : "5432/postgres?sslmode=require";
  const expected = `postgresql://postgres.${developmentProject}:${url.password}@${pooler}:${suffix}`;
  if (value !== expected || !/^(?:[\w.~-]|%[\da-f]{2})+$/i.test(url.password)) {
    refuse(`unexpected target or encoding in ${field}`);
  }
  return url.password;
}

export function loadDevelopmentEnv() {
  if (!existsSync(".env")) refuse("missing root .env");
  const raw = readFileSync(".env", "utf8");
  const parsed = parseEnv(raw);
  const values = {} as Record<(typeof fields)[number], string>;
  if (raw.includes(productionProject)) refuse("production reference");
  for (const file of [".env.local", ".env.development", ".env.development.local", "prisma/.env"]) {
    if (!existsSync(file)) continue;
    const overrides = parseEnv(readFileSync(file, "utf8"));
    if ([...fields, ...unsupported, "AVATAR_STORAGE_SECRET_KEY"].some((key) => key in overrides)) refuse(`conflicting ${file}`);
  }
  const secret = parsed.AVATAR_STORAGE_SECRET_KEY;
  if ((secret !== undefined && (!/^sb_secret_[\w-]+$/.test(secret) ||
      raw.match(/^\s*(?:export\s+)?AVATAR_STORAGE_SECRET_KEY\s*=/gm)?.length !== 1)) ||
      (process.env.AVATAR_STORAGE_SECRET_KEY !== undefined && process.env.AVATAR_STORAGE_SECRET_KEY !== secret)) {
    refuse("invalid or conflicting avatar storage secret");
  }
  if (secret) process.env.AVATAR_STORAGE_SECRET_KEY = secret;
  for (const key of unsupported) {
    if (key in parsed || key in process.env) refuse(`unexpected ${key}`);
  }
  for (const key of fields) {
    const entries = raw.match(new RegExp(`^\\s*(?:export\\s+)?${key}\\s*=`, "gm"));
    const value = parsed[key];
    if (!value || entries?.length !== 1) refuse(`missing or duplicate ${key}`);
    if (process.env[key] !== undefined && process.env[key] !== value) refuse(`override of ${key}`);
    values[key] = value;
  }
  if (password(values.DATABASE_URL, true) !== password(values.DIRECT_URL, false)) {
    refuse("mismatched database credentials");
  }
  if (values.NEXT_PUBLIC_SUPABASE_URL !== `https://${developmentProject}.supabase.co` ||
      values.NEXT_PUBLIC_SITE_URL !== "http://localhost:3000" ||
      !/^sb_publishable_[\w-]+$/.test(values.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)) {
    refuse("invalid Supabase or site configuration");
  }
  for (const key of fields) process.env[key] = values[key];
  return values;
}
