import { defineConfig } from "prisma/config";
import { loadDevelopmentEnv } from "./scripts/development-env";

// Client generation during deployment does not open a database connection.
const args = process.argv.slice(2);
if (args[0] !== "generate") {
  if (args.some((arg) => /^--(?:url|from-url|to-url|shadow-database-url|schema|from-schema-datasource|to-schema-datasource)(?:=|$)/.test(arg))) {
    throw new Error("Use the checked-in Prisma schema and validated development targets.");
  }
  loadDevelopmentEnv();
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
});
