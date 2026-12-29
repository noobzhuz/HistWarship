import { PrismaClient } from "@prisma/client";
import { checkProductionHistory, checkProductionOperation, moderationMigration } from "./production-migrations";

async function main() {
  const phase = process.argv[2];
  if (process.argv.length !== 3 || (phase !== "before" && phase !== "after")) throw new Error();
  checkProductionOperation(["migrate", "status", "--config", "./prisma.production.config.ts"], process.env);
  const db = new PrismaClient({ datasourceUrl: process.env.DIRECT_URL, log: [] });
  try {
    await db.$transaction(async tx => {
      await tx.$executeRaw`SET TRANSACTION READ ONLY`;
      const rows = await tx.$queryRaw<{ name: string; checksum: string; complete: boolean }[]>`
        SELECT migration_name AS name, checksum, finished_at IS NOT NULL AND rolled_back_at IS NULL
          AND applied_steps_count = 1 AS complete
        FROM public."_prisma_migrations" ORDER BY migration_name`;
      checkProductionHistory(rows, phase);
      const [state] = await tx.$queryRaw<{ ok: boolean; tables: number; objects: number; guard: boolean }[]>`
        SELECT current_database()='postgres' AND current_schema()='public' AND current_user='postgres'
          AND current_setting('transaction_read_only')='on'
          AND bool_and(c.relrowsecurity AND NOT c.relforcerowsecurity AND c.relowner='postgres'::regrole
            AND NOT has_table_privilege(r.oid,c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN')
            AND NOT has_any_column_privilege(r.oid,c.oid,'SELECT,INSERT,UPDATE,REFERENCES')) AS ok,
          count(*)::int AS tables,
          (SELECT count(*)::int FROM pg_class WHERE relnamespace='public'::regnamespace
            AND relname LIKE 'ModerationAction%') AS objects,
          to_regprocedure('public.protect_moderation_history()') IS NOT NULL AS guard
        FROM pg_class c CROSS JOIN pg_roles r
        WHERE c.relnamespace='public'::regnamespace AND c.relkind IN ('r','p')
          AND r.rolname IN ('anon','authenticated')`;
      if (!state.ok || state.tables !== (phase === "before" ? 28 : 30) ||
          state.guard !== (phase === "after") || state.objects !== (phase === "before" ? 0 : 6)) throw new Error();
      if (phase === "after") {
        const [audit] = await tx.$queryRaw<{ ok: boolean }[]>`
          SELECT NOT EXISTS (SELECT FROM public."ModerationAction")
            AND NOT EXISTS (SELECT FROM pg_policy WHERE polrelid=c.oid)
            AND (SELECT count(*) FROM pg_constraint WHERE conrelid=c.oid AND convalidated AND contype='f')=3
            AND EXISTS (SELECT FROM pg_constraint WHERE conrelid=c.oid AND convalidated AND conname='ModerationAction_transition')
            AND EXISTS (SELECT FROM pg_trigger WHERE tgrelid=c.oid AND tgenabled='O' AND tgtype=58
              AND tgfoid='public.protect_moderation_history()'::regprocedure)
            AND NOT EXISTS (SELECT FROM pg_roles r WHERE rolname IN ('anon','authenticated') AND
              (has_sequence_privilege(r.oid,'public."ModerationAction_id_seq"','SELECT,UPDATE,USAGE') OR
               has_function_privilege(r.oid,'public.protect_moderation_history()','EXECUTE'))) AS ok
          FROM pg_class c WHERE c.oid='public."ModerationAction"'::regclass`;
        if (!audit.ok) throw new Error();
      }
    }, { timeout: 30000 });
    console.log(phase === "before" ? "Only pending migration: " + moderationMigration : "Six verified migrations and protected empty audit table.");
  } finally {
    await db.$disconnect();
  }
}

// Do not print connection strings or driver diagnostics to the terminal.
main().catch(() => {
  console.error("Production history, privileges or connection check failed. Stop and inspect read-only.");
  process.exitCode = 1;
});
