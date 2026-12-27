import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { databaseTarget, productionProject, productionSite } from "../lib/supabase/targets";

// Release allowlist, including the expected V1 baseline. Review together
// with the SQL before extending this list in a later release.
const reviewed = {
  "20260623002754_init": "9eb48aa43899bb779ad4a933d38792a4204df5046d033b912ce4180e9aed2d21",
  "20261221000100_user_identity": "6fcc38f04f2df9d338dd1fbe381fde40f7169d197378f5b0566109e403c44e2b",
  "20261221000200_profile_cover": "1bfff3df6739ce236326b200ccb01f98e102474a6e50dfb306e8081fe3644301",
  "20261223000100_personal_collections": "8578b065dbb546842252acc3bbaed14de37fd65865e7f0462181f85825f3e1a0",
  "20261225000100_personal_map_visibility": "e912458477704b090cb0714127fd9210944b1655dcf12662079fbe5cc262fa32",
};

export function checkMigrationFiles(directory: string) {
  const entries = readdirSync(directory, { withFileTypes: true });
  if (entries.some(e => e.isSymbolicLink() || (e.isDirectory() && !Object.hasOwn(reviewed, e.name)))) {
    throw new Error("Unreviewed migration directory.");
  }
  for (const [name, expected] of Object.entries(reviewed)) {
    const sql = readFileSync(join(directory, name, "migration.sql"), "utf8");
    if (createHash("sha256").update(sql.replace(/\r\n/g, "\n")).digest("hex") !== expected) {
      throw new Error("Reviewed migration SQL changed.");
    }
  }
}

export function checkProductionOperation(args: string[], env: Record<string, string | undefined>) {
  const [command, operation, flag, config] = args;
  if (args.length !== 4 || command !== "migrate" || !["status", "deploy"].includes(operation) ||
      flag !== "--config" || config !== "./prisma.production.config.ts") {
    throw new Error("Only approved production migration commands are allowed.");
  }
  if (env.WARSHIP_PRODUCTION_MIGRATION !== productionProject ||
      env.NEXT_PUBLIC_SITE_URL !== productionSite ||
      env.NEXT_PUBLIC_SUPABASE_URL !== "https://" + productionProject + ".supabase.co" ||
      (env.VERCEL_ENV !== undefined && env.VERCEL_ENV !== "production") ||
      env.SHADOW_DATABASE_URL !== undefined || env.SUPABASE_URL !== undefined ||
      !databaseTarget(env.DATABASE_URL, productionProject) ||
      !databaseTarget(env.DIRECT_URL, productionProject, true)) {
    throw new Error("Production migration target rejected. Review the V2 release runbook.");
  }
}
