import "./require-development";
import { PrismaClient } from "@prisma/client";
import { retire } from "../lib/avatars/change";
import { maxAvatarBytes } from "../lib/avatars/crop";
import { bucket, developmentStorage, managedKey, developmentPrefix as publicPrefix, publisher } from "../lib/avatars/storage";

const db = new PrismaClient({ log: [] });

async function verifyIsolation() {
  const [checks] = await db.$queryRaw<{ restricted: boolean }[]>`
    SELECT NOT EXISTS (
      SELECT FROM pg_policies WHERE schemaname = 'storage'
    ) AND (
      SELECT count(*) = 2 FROM pg_class WHERE relnamespace = 'storage'::regnamespace
        AND relname IN ('objects','buckets') AND relrowsecurity
    ) AS restricted`;
  if (!checks.restricted) throw new Error("Review Storage grants first");
}

async function run() {
  const mode = process.argv[2];
  if (!["--create", "--check", "--sweep"].includes(mode)) throw new Error();
  await verifyIsolation();
  if (mode === "--create") {
    const storage = developmentStorage();
    const { data, error } = await storage.listBuckets();
    if (error) throw new Error();
    if (!data.some(item => item.id === bucket)) {
      const result = await storage.createBucket(bucket, {
        public: true, fileSizeLimit: maxAvatarBytes, allowedMimeTypes: ["image/webp"],
      });
      if (result.error) throw new Error();
      console.log("Created development avatars bucket.");
    }
    await publisher();
    console.log("Verified development avatars bucket.");
    return;
  }

  // Read catalog metadata only. Delete through the Storage API, never via SQL.
  const candidates = await db.$queryRaw<{ name: string }[]>`
    SELECT o.name FROM storage.objects o
    WHERE o.bucket_id = 'avatars' AND o.name LIKE 'v1/%.webp'
      AND o.created_at < now() - interval '24 hours'
      AND NOT EXISTS (
        SELECT FROM public."UserProfile" p WHERE p."avatarUrl" = ${publicPrefix} || o.name
      )
    ORDER BY o.created_at LIMIT 50`;
  const urls = candidates.map(item => publicPrefix + item.name).filter(url => managedKey(url, publicPrefix));
  console.log("Unreferenced managed files older than 24 hours (up to 50)", urls.length);
  if (mode === "--sweep" && urls.length) {
    const storage = await publisher();
    for (const url of urls) await retire(db, storage, url);
    console.log("Sweep complete. Run --check to verify.");
  }
}

run().catch(() => {
  console.error("Avatar maintenance failed. Check development access, bucket settings and policies.");
  process.exitCode = 1;
}).finally(() => db.$disconnect());
