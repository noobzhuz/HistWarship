import { defineConfig } from "prisma/config";
import { checkMigrationFiles, checkProductionOperation } from "./scripts/production-migrations";

// Explicit --config only. No dotenv loading or seed runner in the release job.
checkProductionOperation(process.argv.slice(2), process.env);
checkMigrationFiles("prisma/migrations");

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
});
