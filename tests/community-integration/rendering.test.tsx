import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PostType } from "@prisma/client";
import { publicAuthor } from "../../lib/identity";
import { AuthorIdentity } from "../../components/community/author-identity";

import { CreatePostFormView } from "../../app/community/posts/new/create-post-form";
import { CommunityFeed, ConversationEntry } from "../../components/community/community-feed";
import { RelatedCommunitySection } from "../../components/community/related-community-section";
import type { RelatedCommunityPost } from "../../lib/community-data";

const post: RelatedCommunityPost = {
  id: "post-id",
  title: '<script>alert("title")</script>',
  excerpt: '<img src=x onerror=alert("excerpt")>',
  type: PostType.TRIP_REPORT,
  typeLabel: "Trip report",
  authorUsername: null,
  avatarUrl: null,
  authorName: '<script>alert("author")</script>',
  createdAt: new Date("2026-11-01T12:00:00.000Z"),
  createdAtLabel: "Nov 1, 2026",
  postHref: "/community/posts/post-id",
};

test("public author links wrap avatar and name without exposing private fields", () => {
  const profile = { username: "marina", displayName: "Marina Chen", avatarUrl: "https://example.org/avatar.webp",
    id: "private-id", bio: "private bio", email: "private@example.org" };
  const author = publicAuthor(profile);
  const html = renderToStaticMarkup(<AuthorIdentity author={author} />);
  assert.match(html, /<a [^>]*href="\/u\/marina"[^>]*>.*<img .*Marina Chen.*<\/a>/);
  assert.doesNotMatch(JSON.stringify(author), /private/);
  const unclaimed = publicAuthor({ ...profile, username: null, displayName: profile.email });
  const fallback = renderToStaticMarkup(<AuthorIdentity author={unclaimed} />);
  assert.match(fallback, /<img .*Community contributor/);
  assert.doesNotMatch(fallback, /<a |private/);
});

test("ship Community preview renders escaped content and correct generic and filtered links", () => {
  const html = renderToStaticMarkup(
    <RelatedCommunitySection
      entityKind="ship"
      entityName="USS Test"
      entitySlug="uss-test"
      posts={[post]}
    />,
  );

  assert.match(html, />Community</);
  assert.match(html, />Trip report</);
  assert.match(html, /href="\/community\/posts\/post-id"/);
  assert.match(html, /href="\/community\?ship=uss-test"/);
  assert.match(html, /href="\/community\/posts\/new\?ship=uss-test"/);
  assert.match(html, /Start a discussion/);
  assert.match(html, /View all community posts/);
  assert.doesNotMatch(html, /<script>|<img src=x/);
  assert.match(html, /&lt;script&gt;alert/);
  assert.match(html, /&lt;img src=x onerror=alert/);
});

test("empty museum-site Community preview explains direct ownership and omits View all", () => {
  const html = renderToStaticMarkup(
    <RelatedCommunitySection
      entityKind="site"
      entityName="Test Harbor"
      entitySlug="test-harbor"
      posts={[]}
    />,
  );

  assert.match(html, /No community posts directly about Test Harbor yet/);
  assert.match(html, /individual ships appear on their ship pages/);
  assert.match(html, /href="\/community\/posts\/new\?site=test-harbor"/);
  assert.doesNotMatch(html, /View all community posts/);
});

test("filtered ship results show canonical entity and cursor-preserving navigation", () => {
  const html = renderToStaticMarkup(
    <CommunityFeed
      paginated={false}
      filters={{ ship: "uss-test" }}
      targets={[{
        kind: "ship",
        id: "ship-id",
        slug: "uss-test",
        name: "USS Test",
        href: "/ships/uss-test",
      }]}
      page={{ items: [{ ...post, authorUsername: "captain", createdAt: post.createdAt.toISOString(), avatarUrl: null, commentCount: 1,
        ship: { slug: "uss-test", name: "USS Test" }, site: { slug: "test-harbor", name: "Test Harbor" } }], nextCursor: "next-cursor" }}
    />,
  );

  assert.match(html, /USS Test/);
  assert.match(html, /1 comment</);
  assert(html.includes('href="/u/captain"'));
  assert.doesNotMatch(html, /<a [^>]*>(?:(?!<\/a>)[\s\S])*<a /);
  assert.doesNotMatch(html, /<script>|<img src=x/);
  assert.match(html, /href="\/sites\/test-harbor"/);
  assert.match(html, /href="\/community\/posts\/post-id#comments"/);
  assert.match(html, /href="\/ships\/uss-test"/);
  assert.match(html, /href="\/community"/);
  assert.match(html, /href="\/community\?ship=uss-test&amp;cursor=next-cursor"/);
  assert.match(html, /href="\/community\/posts\/post-id"/);
});

test("filtered museum-site results use the canonical site link and escape entity names", () => {
  const html = renderToStaticMarkup(
    <CommunityFeed
      paginated={false}
      filters={{ site: "test-harbor" }}
      targets={[{
        kind: "site",
        id: "site-id",
        slug: "test-harbor",
        name: '<script>alert("site")</script>',
        href: "/sites/test-harbor",
      }]}
      page={{ items: [], nextCursor: null }}
    />,
  );

  assert.match(html, /href="\/sites\/test-harbor"/);
  assert.match(html, /No matching posts found/);
  assert.match(html, /Reset all/);
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /&lt;script&gt;alert/);
  assert.doesNotMatch(html, /Older posts/);
});

test("controlled creation fields survive validation, duplicate, rate-limit, and transient errors", () => {
  const title = "Retained discussion title";
  const body = "Retained body with <script-like> text";
  const states = [
    { message: "Review the highlighted fields and try again.", fieldErrors: { title: "Review this title." } },
    { message: "You recently published the same discussion.", fieldErrors: {} },
    { message: "You are posting too quickly. Please wait and try again later.", fieldErrors: {} },
    { message: "We could not publish this discussion. Please wait a moment and try again.", fieldErrors: {} },
  ];

  for (const state of states) {
    const html = renderToStaticMarkup(
      <CreatePostFormView
        authorName="Test member"
        targets={{
          ships: [{ id: "ship-id", label: "USS Test — Test Harbor" }],
          sites: [{ id: "site-id", label: "Test Harbor — Test City" }],
        }}
        state={state}
        isPending={false}
        title={title}
        body={body}
        target="site:site-id"
        targetWarning={null}
        onTitleChange={() => undefined}
        onBodyChange={() => undefined}
        onTargetChange={() => undefined}
        onSubmit={(event) => event.preventDefault()}
      />,
    );

    assert.match(html, /value="Retained discussion title"/);
    assert.match(html, /Retained body with &lt;script-like&gt; text/);
    assert.match(html, /<option value="site:site-id" selected="">/);
    assert.doesNotMatch(JSON.stringify(state), new RegExp(title));
    assert.doesNotMatch(JSON.stringify(state), new RegExp(body.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  }
});

test("invalid contextual target warnings keep the creation form usable and unselected", () => {
  const html = renderToStaticMarkup(
    <CreatePostFormView
      authorName="Test member"
      targets={{ ships: [{ id: "ship-id", label: "USS Test" }], sites: [] }}
      state={{ message: null, fieldErrors: {} }}
      isPending={false}
      title=""
      body=""
      target=""
      targetWarning="The requested related ship or museum site is no longer available. Choose another target or continue with a general discussion."
      onTitleChange={() => undefined}
      onBodyChange={() => undefined}
      onTargetChange={() => undefined}
      onSubmit={(event) => event.preventDefault()}
    />,
  );

  assert.match(html, /role="status"/);
  assert.match(html, /no longer available/i);
  assert.match(html, /<option value="" selected="">General discussion<\/option>/);
  assert.match(html, /Publish discussion/);
});

test("empty feed and posting entry respect the viewer without showing account details", () => {
  const empty = renderToStaticMarkup(
    <CommunityFeed page={{ items: [], nextCursor: null }} filters={{}} targets={[]} paginated={false} />,
  );
  assert.match(empty, /Start the first discussion/);
  assert.doesNotMatch(empty, /No matching posts|Reset all/);
  const guest = renderToStaticMarkup(<ConversationEntry viewer={null} target={null} />);
  assert.match(guest, /href="\/auth\/login"/);
  assert.doesNotMatch(guest, /posts\/new/);
  const member = renderToStaticMarkup(
    <ConversationEntry viewer={{ id: "private-id", displayName: "Test Member", avatarUrl: null, role: "USER" }} target={null} />,
  );
  assert.match(member, /href="\/community\/posts\/new"/);
  assert.match(member, /Start a conversation/);
  assert.match(member, />TM</);
  assert.doesNotMatch(member, /private-id|auth\/login/);
});
