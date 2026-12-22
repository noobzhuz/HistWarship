import { AppRouterContext, type AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import type { PrismaClient } from "@prisma/client";
import { MyCommentsList, ResponsesToMeList } from "../../components/account/profile-activity";
import { ProfileView } from "../../components/account/profile-view";
import { loadProfilePage } from "../../lib/profile-page";
import type {
  ActivityPage,
  MyCommentActivity,
  ResponseToMeActivity,
} from "../../lib/account-activity";

const createdAt = new Date("2026-10-30T12:00:00.000Z");

const comments: ActivityPage<MyCommentActivity> = {
  items: [{
    kind: "reply",
    id: "comment-id",
    excerpt: '<script>alert("comment")</script>',
    createdAt,
    parentDeleted: true,
    post: {
      id: "post-id",
      title: "A public post",
    },
    ship: null,
    site: { name: "Test Harbor", slug: "test-harbor" },
    conversationHref: "/community/posts/post-id#comment-comment-id",
  }],
  nextCursor: null,
};

const responses: ActivityPage<ResponseToMeActivity> = {
  items: [{
    kind: "reply-to-deleted-comment",
    id: "response-id",
    label: "Reply in a deleted-comment thread",
    excerpt: '<img src=x onerror=alert("response")>',
    createdAt,
    authorUsername: null,
    avatarUrl: null,
    authorName: '<script>alert("author")</script>',
    post: {
      id: "post-id",
      title: "A public post",
    },
    ship: null,
    site: null,
    conversationHref: "/community/posts/post-id#comment-response-id",
  }],
  nextCursor: null,
};

function fixture(visible = false) {
  const calls: unknown[] = [];
  const db = {
    userProfile: {
      findUnique: async () => ({ postListPublic: visible, commentListPublic: visible, bioPublic: false, joinDatePublic: false }),
      findFirst: async () => ({ id: "owner-id", displayName: "Marina", createdAt, bio: null, coverShip: null }),
    },
    post: { findMany: async (args: unknown) => {
      calls.push(args);
      return ["DISCUSSION", "TRIP_REPORT"].map(type => ({
        type, id: type, title: "<script>title</script>", body: "<img src=x onerror=alert(1)>",
        author: { displayName: "Marina" }, createdAt, _count: { comments: 0 },
      }));
    } },
    comment: { findMany: async (args: unknown) => { calls.push(args); return []; } },
  } as unknown as PrismaClient;
  return { db, calls };
}

test("owner sees private posts and edit links only for discussions", async () => {
  const { db, calls } = fixture();
  const data = await loadProfilePage(db, "marina", "marina", { tab: "posts" });
  assert(data);
  const html = renderToStaticMarkup(
    <AppRouterContext.Provider value={{} as AppRouterInstance}><ProfileView data={data} /></AppRouterContext.Provider>,
  );
  assert.match(html, /Edit avatar/);
  assert.doesNotMatch(html, /<script>|<img src=x|TRIP_REPORT\/edit/);
  assert.match(html, /&lt;script&gt;title/);
  assert(html.includes('href="/community/posts/DISCUSSION/edit"'));
  assert(html.includes('href="/community/posts/TRIP_REPORT"'));
  assert(html.includes('href="/settings/profile"'));
  assert(html.includes('href="/u/marina?tab=responses"'));
  assert.equal(calls.length, 1);
  assert.match(JSON.stringify(calls), /"author":\{"username":"marina"\}/);
  assert.match(JSON.stringify(calls), /PUBLISHED/);
});

test("only owners can load private comments and responses, one list per request", async () => {
  const { db, calls } = fixture();
  for (const tab of ["comments", "responses"]) {
    const data = await loadProfilePage(db, "marina", "marina", { tab });
    assert(data);
    assert(tab === "comments" ? data.ownComments : data.responses);
    assert.equal(calls.length, 1);
    assert.match(JSON.stringify(calls.pop()), /owner-id/);
    assert.doesNotMatch(JSON.stringify(data), /owner-id/);
    assert.equal(await loadProfilePage(db, "marina", "other", { tab }), null);
    assert.equal(await loadProfilePage(db, "marina", "marina", { tab, preview: "public" }), null);
    assert.equal(calls.length, 0);
  }
});

test("public lists and owner preview never include private actions or responses", async () => {
  const { db } = fixture(true);
  for (const viewer of [null, "other", "marina"]) {
    const preview = viewer === "marina" ? "public" : undefined;
    assert.equal(await loadProfilePage(db, "marina", viewer, { tab: "responses", preview }), null);
    const data = await loadProfilePage(db, "marina", viewer, { tab: "posts", preview });
    assert(data);
    assert.doesNotMatch(renderToStaticMarkup(<ProfileView data={data} />), /Edit avatar|DISCUSSION\/edit|tab=responses|settings\/profile/);
  }
});

test("comment rendering links to the comments section without leaking deleted-parent content", () => {
  const html = renderToStaticMarkup(
    <MyCommentsList page={comments} />,
  );

  assert.match(html, />Reply</);
  assert.match(html, /Original comment deleted/);
  assert.match(html, /href="\/community\/posts\/post-id#comment-comment-id"/);
  assert.match(html, /&lt;script&gt;alert/);
  assert.doesNotMatch(html, /deleted parent body|deleted parent author/i);
  assert.match(html, /#comment-comment-id/);
});

test("response rendering uses approved labels, exact deep links, and inert public text", () => {
  const html = renderToStaticMarkup(
    <ResponsesToMeList page={responses} />,
  );

  assert.match(html, /Reply in a deleted-comment thread/);
  assert.match(html, /href="\/community\/posts\/post-id#comment-response-id"/);
  assert.doesNotMatch(html, /<script>|<img src=x/);
  assert.match(html, /&lt;script&gt;alert/);
  assert.match(html, /&lt;img src=x onerror=alert/);
  assert.doesNotMatch(html, /deleted parent body|deleted parent author|email|role|session/i);
});

test("empty states provide the approved next actions", () => {
  const empty = { items: [], nextCursor: null };
  const commentsHtml = renderToStaticMarkup(<MyCommentsList page={empty} />);
  const responsesHtml = renderToStaticMarkup(<ResponsesToMeList page={empty} />);
  assert.match(commentsHtml, /joined a conversation yet/);
  assert(commentsHtml.includes('href="/community"'));
  assert.match(responsesHtml, /No responses yet/);
  assert(responsesHtml.includes('href="/community"'));
});
