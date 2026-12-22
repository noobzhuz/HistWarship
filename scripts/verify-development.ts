import { PrismaClient } from "@prisma/client";
import { developmentProject, loadDevelopmentEnv } from "./development-env";

const env = loadDevelopmentEnv();

async function database(key: "DATABASE_URL" | "DIRECT_URL") {
  const db = new PrismaClient({ datasourceUrl: env[key], log: [] });
  try {
    const [row] = await db.$queryRaw<{ ok: number }[]>`SELECT 1 AS ok`;
    if (row?.ok !== 1) throw new Error();
    console.log(`${key} SELECT 1 passed`);
    if (key === "DIRECT_URL") {
      const [schema] = await db.$queryRaw<{ count: number }[]>`
        SELECT count(*)::int AS count FROM pg_catalog.pg_tables WHERE schemaname = 'public'
      `;
      console.log("Public tables", schema.count);
    }
  } finally {
    await db.$disconnect();
  }
}

async function endpoint(name: string, path: string) {
  const response = await fetch(env.NEXT_PUBLIC_SUPABASE_URL + path, {
    headers: { apikey: env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY },
    redirect: "error",
    signal: AbortSignal.timeout(12000),
  });
  // The empty project has no MuseumSite yet. Never request actual rows.
  let ok = response.ok;
  if (name === "REST" && [401, 403].includes(response.status)) {
    ok = (await response.json()).code === "42501";
    if (ok) console.log("REST direct table access denied as expected");
  } else if (name === "REST" && response.status === 404) {
    ok = (await response.json()).code === "PGRST205";
    if (ok) console.log("REST reachable, MuseumSite missing from schema cache");
  } else if (name === "Auth" && ok) {
    ok = typeof (await response.json()).external === "object";
  }
  if (!response.bodyUsed) await response.body?.cancel();
  console.log(name, response.status);
  if (!ok) throw new Error();
}

async function verify() {
  console.log("Read-only checks for", developmentProject);
  const checks = {
    Auth: () => endpoint("Auth", "/auth/v1/settings"),
    REST: () => endpoint("REST", "/rest/v1/MuseumSite?select=id&limit=0"),
    Storage: () => endpoint("Storage", "/storage/v1/status"),
    pooled: () => database("DATABASE_URL"),
    session: () => database("DIRECT_URL"),
  };
  for (const [name, check] of Object.entries(checks)) {
    try {
      await check();
    } catch {
      // Driver errors can contain connection details.
      console.error(`${name} check failed`);
      process.exitCode = 1;
    }
  }
}

void verify();
