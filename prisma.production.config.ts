import { execFileSync } from "node:child_process";
import { defineConfig } from "prisma/config";
import { checkMigrationFiles, checkProductionOperation } from "./scripts/production-migrations";

// Explicit --config only. No dotenv loading or seed runner in the release job.
checkProductionOperation(process.argv.slice(2), process.env);
checkMigrationFiles("prisma/migrations");

// Even a direct guarded deploy must recheck the live baseline before Prisma runs.
if (process.argv[3] === "deploy") {
  execFileSync(process.execPath, ["--import", "tsx", "scripts/check-production-history.ts", "before"], {
    stdio: "inherit", windowsHide: true, timeout: 60000,
  });
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
});
