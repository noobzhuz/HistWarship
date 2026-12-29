import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { checkMigrationFiles, checkProductionHistory, moderationMigration } from "../../scripts/production-migrations";

const files = checkMigrationFiles("prisma/migrations");
const history = files.map(file => ({ ...file, complete: true }));
const baseline = history.slice(0, 5);

test("backup and production preflight agree on the exact five recorded checksums", () => {
  const sql = readFileSync("scripts/release-v202-baseline.sql", "utf8");
  assert.equal(history.length, 6);
  assert.equal(history[5].name, moderationMigration);
  for (const { name, checksum } of baseline) assert.ok(sql.includes(`('${name}', '${checksum}')`));
  assert.ok(!sql.includes(moderationMigration));
  checkProductionHistory(baseline, "before");
  checkProductionHistory(history, "after");
});

test("deployment rejects missing, partial, reordered, changed, repeated and already applied histories", () => {
  for (const bad of [history, baseline.slice(1), baseline.toReversed(), [...baseline, baseline[0]],
    ...[{ complete: false }, { checksum: "changed" }, { name: "unexpected" }].map(change =>
      baseline.map((row, i) => i === 3 ? { ...row, ...change } : row))]) {
    assert.throws(() => checkProductionHistory(bad, "before"));
  }
  assert.throws(() => checkProductionHistory(baseline, "after"));
  assert.throws(() => checkProductionHistory([...baseline, { ...history[5], checksum: "changed" }], "after"));
});
