import "./require-development";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient({ log: [] });

async function inspect() {
  await db.$transaction(async tx => {
    await tx.$executeRaw`SET TRANSACTION READ ONLY`;
    console.table(await tx.$queryRaw`SELECT id, public, file_size_limit::text, allowed_mime_types FROM storage.buckets`);
    console.table(await tx.$queryRaw`
      SELECT count(*)::int AS avatar_objects FROM storage.objects WHERE bucket_id = 'avatars'`);
    console.table(await tx.$queryRaw`
      SELECT tablename, policyname, roles::text, cmd, qual, with_check
      FROM pg_policies WHERE schemaname = 'storage'`);
    console.table(await tx.$queryRaw`
      SELECT relname, relrowsecurity, relforcerowsecurity FROM pg_class
      WHERE relnamespace = 'storage'::regnamespace AND relkind = 'r'`);
  });
}

inspect().catch(() => {
  console.error("Could not inspect development Storage.");
  process.exitCode = 1;
}).finally(() => db.$disconnect());
