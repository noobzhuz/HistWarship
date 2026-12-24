import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const sql = readFileSync("prisma/migrations/20261223000100_personal_collections/migration.sql", "utf8");

test("migration text adds only the five intended tables and hardens them atomically", () => {
  const tables = ["PersonalCollection", "ShipIntent", "SiteIntent", "Visit", "VisitShip"];
  assert.deepEqual([...sql.matchAll(/CREATE TABLE "(\w+)"/g)].map(m => m[1]), tables);
  assert.match(sql, /^BEGIN;[\s\S]*COMMIT;\s*$/);
  assert.doesNotMatch(sql, /ALTER TABLE (public\.)?"(Ship|MuseumSite|UserProfile)"|CREATE POLICY|DROP TABLE|TRUNCATE/i);
  const revoked = sql.match(/REVOKE ALL ON TABLE ([^;]+) FROM PUBLIC, anon, authenticated;/)?.[1];
  for (const table of tables) {
    assert(sql.includes('ALTER TABLE public."' + table + '" ENABLE ROW LEVEL SECURITY;'));
    assert(revoked?.includes('public."' + table + '"'));
  }
  assert.equal(sql.match(/BOOLEAN NOT NULL DEFAULT false/g)?.length, 5);
  assert.match(sql, /REVOKE EXECUTE ON FUNCTION public.guard_visit_origin\(\), public.guard_visit_ship\(\)\s+FROM PUBLIC, anon, authenticated/);
});

test("migration text preserves repeated days, enforces new memberships and permits historical moves", () => {
  assert.equal(sql.match(/FOREIGN KEY/g)?.length, 9);
  assert.equal(sql.match(/CREATE INDEX/g)?.length, 6);
  assert.equal(sql.match(/CREATE TRIGGER/g)?.length, 2);
  assert.match(sql, /PRIMARY KEY \("visitId","shipId"\)/);
  assert.match(sql, /"visitedOn" DATE,/);
  assert.doesNotMatch(sql, /UNIQUE|REFERENCES "Ship"\("id",/);
  assert.match(sql, /char_length\("notes"\) <= 2000/);
  assert.match(sql, /BEFORE UPDATE OF "ownerId", "siteId" ON public."Visit"/);
  assert.match(sql, /BEFORE INSERT OR UPDATE OF "visitId", "shipId" ON public."VisitShip"/);
  assert.match(sql, /v\."siteId" = s\."siteId"[\s\S]*FOR SHARE OF s/);
});
