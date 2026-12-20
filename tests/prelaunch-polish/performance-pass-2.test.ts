import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  invalidatePublicCommunityCache,
  PUBLIC_COMMUNITY_CACHE_TAG,
} from "../../lib/community-cache";
import { loadCommunityPreviewPosts } from "../../lib/home-data";

test("public Community cache invalidation targets the shared bounded cache", () => {
  const invalidatedTags: string[] = [];

  invalidatePublicCommunityCache((tag) => invalidatedTags.push(tag));

  assert.deepEqual(invalidatedTags, [PUBLIC_COMMUNITY_CACHE_TAG]);
});

test("failed Community preview reads reject instead of becoming an empty success", async () => {
  const failingClient = {
    post: {
      findMany: async () => {
        throw new Error("database unavailable");
      },
    },
  } as unknown as Parameters<typeof loadCommunityPreviewPosts>[0];

  await assert.rejects(
    () => loadCommunityPreviewPosts(failingClient),
    /database unavailable/,
  );
});

test("homepage and default Community public reads use tagged 60-second caches", () => {
  const cacheSource = readFileSync("lib/community-cache.ts", "utf8");
  const homeDataSource = readFileSync("lib/home-data.ts", "utf8");
  const communityDataSource = readFileSync("lib/community-data.ts", "utf8");

  assert.match(cacheSource, /PUBLIC_COMMUNITY_REVALIDATE_SECONDS = 60/);
  assert.match(homeDataSource, /public-community-preview-v1[\s\S]*tags: \[PUBLIC_COMMUNITY_CACHE_TAG\]/);
  assert.match(communityDataSource, /public-community-page-v2[\s\S]*tags: \[PUBLIC_COMMUNITY_CACHE_TAG\]/);
  assert.match(communityDataSource, /cursor \|\| filters.ship \|\| filters.site \|\| filters.type \|\| filters.sort[\s\S]*: getCachedCommunityPagePosts\(\)/);
  assert.doesNotMatch(communityDataSource, /getCachedFilteredCommunityPosts/);
});

test("homepage streams Community independently with a reserved fallback", () => {
  const pageSource = readFileSync("app/page.tsx", "utf8");
  const previewSource = readFileSync("components/home/community-preview.tsx", "utf8");

  assert.match(pageSource, /<Suspense fallback={<CommunityPreviewFallback \/>}>/);
  assert.doesNotMatch(pageSource, /getCommunityPreviewPosts/);
  assert.match(previewSource, /export async function CommunityPreviewStream/);
  assert.match(previewSource, /data-community-preview-state="loading"[\s\S]*min-h-\[32rem\]/);
  assert.match(previewSource, /catch \(error\)[\s\S]*CommunityPreviewUnavailable/);
});

test("successful post mutations invalidate public Community data", () => {
  const createSource = readFileSync("app/community/posts/new/actions.ts", "utf8");
  const manageSource = readFileSync("app/community/posts/[id]/actions.ts", "utf8");

  assert.match(createSource, /invalidatePublicCommunityCache\(\);[\s\S]*redirect/);
  assert.match(manageSource, /revalidateDiscussionPaths[\s\S]*invalidatePublicCommunityCache\(\)/);
});

test("successful comment creation, reply and deletion invalidate cached counts", () => {
  const source = readFileSync("app/community/posts/[id]/comments/actions.ts", "utf8");
  const actions = source.split("export async function ");
  for (const name of ["createTopLevelComment", "createReply", "deleteComment"]) {
    const action = actions.find((part) => part.startsWith(name + "("));
    assert.ok(action);
    assert.match(action, /if \(!result.success\) return result.state;\s+invalidatePublicCommunityCache\(\);/);
  }
});

test("map loader reserves the final global map height before hydration", () => {
  const source = readFileSync("components/map/map-loader.tsx", "utf8");

  assert.match(source, /h-\[calc\(100vh-4rem\)\]/);
  assert.match(source, /hero[\s\S]*h-\[54svh\] min-h-\[430px\]/);
});
