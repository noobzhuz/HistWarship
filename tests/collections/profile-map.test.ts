import assert from "node:assert/strict";
import test from "node:test";
import type { Prisma, PrismaClient } from "@prisma/client";
import { loadProfilePage } from "../../lib/profile-page";
import { groupSites } from "../../lib/map-filters";
import { markerStyle } from "../../lib/map-markers";
import { privateSettings, type Settings } from "../../lib/collections/rules";

function fixture(settings: Settings | null) {
  let reads = 0;
  const db = {
    userProfile: {
      findUnique: () => ({ postListPublic: false, commentListPublic: false }),
      findFirst: () => ({ id: "subject", displayName: "Harbor", avatarUrl: null, updatedAt: new Date(), createdAt: new Date() }),
    },
    $transaction(run: (tx: unknown) => unknown, options: { isolationLevel: string }) {
      assert.equal(options.isolationLevel, "RepeatableRead");
      return run({
        personalCollection: { findUnique: ({ where }: { where: unknown }) => {
          assert.deepEqual(where, { ownerId: "subject" });
          return settings;
        } },
        $queryRaw(query: Prisma.Sql) {
          reads++;
          assert.doesNotMatch(query.sql, /notes|visitedOn|revision|VisitShip|addedAt|createdAt/);
          const intents = !!(settings?.favoritesPublic || settings?.wantToVisitPublic);
          assert.equal(query.sql.includes('"ShipIntent"'), intents);
          assert.equal(query.sql.includes('"SiteIntent"'), intents);
          assert.equal(query.sql.includes('"Visit"'), settings?.visitedPublic);
          const both = settings?.favoritesPublic && settings.wantToVisitPublic;
          const rows = [];
          for (const kind of ["FAVORITE", "WANT_TO_VISIT"]) {
            const enabled = kind === "FAVORITE" ? settings?.favoritesPublic : settings?.wantToVisitPublic;
            assert.equal(query.values.filter(value => value === kind).length, enabled && !both ? 2 : 0);
            if (enabled) rows.push({ siteId: "A", kind }, { siteId: kind, kind });
          }
          if (settings?.visitedPublic) rows.push({ siteId: "A", kind: null }, { siteId: "VISIT", kind: null });
          return rows;
        },
      });
    },
  } as unknown as PrismaClient;
  return { db, reads: () => reads };
}

test("profile maps gate direct URLs and aggregate only public categories for guests, members and previews", async () => {
  for (let mask = 0; mask < 64; mask++) {
    const flags = {
      mapPublic: !!(mask & 8), favoritesPublic: !!(mask & 1), wantToVisitPublic: !!(mask & 2),
      visitedPublic: !!(mask & 4), visitDatesPublic: !!(mask & 16), visitHistoryPublic: !!(mask & 32),
    };
    for (const viewer of [null, "visitor", "harbor"]) {
      const { db, reads } = fixture(flags);
      const page = await loadProfilePage(db, "harbor", viewer, {
        tab: "map", full: "1", preview: viewer === "harbor" ? "public" : undefined,
      });
      assert.equal(!!page, flags.mapPublic);
      assert.equal(reads(), flags.mapPublic && (mask & 7) ? 1 : 0);
      if (!page) continue;
      assert(!page.owner && page.personal.mapVisible);
      assert.equal(page.preview, viewer === "harbor");
      const marks = page.personal.publicMarks!;
      const visible = [flags.favoritesPublic, flags.wantToVisitPublic, flags.visitedPublic];
      const n = visible.filter(Boolean).length;
      const groups = groupSites(Object.keys(marks).map(id => ({ id })), marks);
      assert.equal(groups.marked.length, n ? n + 1 : 0);
      assert.deepEqual([groups.favorites.length, groups.want.length, groups.visited.length], visible.map(v => v ? 2 : 0));
      assert.deepEqual(marks.A, n ? {
        ...(flags.favoritesPublic && { favorite: true }), ...(flags.wantToVisitPublic && { want: true }),
        ...(flags.visitedPublic && { visited: true }),
      } : undefined);
      assert.doesNotMatch(JSON.stringify(page), /notes|visitedOn|subject|mapPublic|addedAt|snapshot/);
      if ((mask & 7) === 1) assert.match(markerStyle(marks.A)!.svg, /#FFBF00/);
      if ((mask & 7) === 4) assert.match(markerStyle(marks.A)!.svg, /#10B981/);
    }
  }
});

test("an empty or private collection still gives its owner a map and never a shared snapshot", async () => {
  for (const settings of [null, privateSettings]) {
    const { db, reads } = fixture(settings);
    const page = await loadProfilePage(db, "harbor", "harbor", { tab: "map" });
    assert(page?.owner && page.personal.mapVisible);
    assert.equal(page.personal.publicMarks, undefined);
    assert.equal(await loadProfilePage(db, "harbor", null, { tab: "map" }), null);
    assert.equal(reads(), 0);
  }
});
