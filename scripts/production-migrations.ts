import { createHash } from "node:crypto";
import { lstatSync, readdirSync, readFileSync } from "node:fs";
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
  "20261228000100_community_moderation": "cd92fb00b70a4ef37cdd1fa38a025c93cb63432ab237cc2d71cfb24484f253eb",
};

export const moderationMigration = "20261228000100_community_moderation";
const digest = (sql: string) => createHash("sha256").update(sql).digest("hex");

export function checkMigrationFiles(directory: string) {
  const entries = readdirSync(directory, { withFileTypes: true });
  if (entries.some(e => e.isSymbolicLink() || (e.isDirectory() && !Object.hasOwn(reviewed, e.name)))) {
    throw new Error("Unreviewed migration directory.");
  }
  const files = Object.entries(reviewed).map(([name, expected]) => {
    if (!lstatSync(join(directory, name, "migration.sql")).isFile()) throw new Error("Invalid migration file.");
    const sql = readFileSync(join(directory, name, "migration.sql"), "utf8");
    const lf = sql.replace(/\r\n/g, "\n");
    const crlf = lf.replace(/\n/g, "\r\n");
    if (digest(lf) !== expected || (sql !== lf && sql !== crlf)) {
      throw new Error("Reviewed migration SQL changed.");
    }
    // Production recorded LF for init and CRLF for the four subsequent V2 files.
    // The new migration must match the bytes used by the protected release checkout.
    const checksum = digest(name === moderationMigration ? sql : name.endsWith("_init") ? lf : crlf);
    return { name, checksum };
  });
  if (files.length !== 6 || files[5].name !== moderationMigration) throw new Error("Unexpected release set.");
  return files;
}

type HistoryRow = { name: string; checksum: string; complete: boolean };

export function checkProductionHistory(rows: HistoryRow[], phase: "before" | "after") {
  const files = checkMigrationFiles("prisma/migrations");
  const required = phase === "before" ? 5 : 6;
  if (rows.length !== required || rows.some((row, i) => !row.complete ||
      row.name !== files[i].name || row.checksum !== files[i].checksum)) {
    throw new Error("Unexpected production migration history. Stop and review checksums and completion.");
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
