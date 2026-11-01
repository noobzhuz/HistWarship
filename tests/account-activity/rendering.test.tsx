import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { ActivityDashboard } from "../../components/account/activity-dashboard";
import type {
  ActivityPage,
  MyCommentActivity,
  MyDiscussionActivity,
  ResponseToMeActivity,
} from "../../lib/account-activity";

const createdAt = new Date("2026-10-30T12:00:00.000Z");

const discussions: ActivityPage<MyDiscussionActivity> = {
  items: [{
    kind: "discussion",
    id: "discussion-id",
    title: '<script>alert("title")</script>',
    excerpt: "<img src=x onerror=alert(1)>",
    createdAt,
    updatedAt: createdAt,
    ship: { name: "USS Test", slug: "uss-test" },
    site: null,
    postHref: "/community/posts/discussion-id",
    editHref: "/community/posts/discussion-id/edit",
  }],
  nextCursor: "next-cursor",
};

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

test("discussion rendering keeps content inert and uses existing view and edit routes", () => {
  const html = renderToStaticMarkup(
    <ActivityDashboard
      activeTab="discussions"
      discussions={discussions}
      comments={null}
      responses={null}
      hasCursor={false}
    />,
  );

  assert.doesNotMatch(html, /<script>|<img src=x/);
  assert.match(html, /&lt;script&gt;alert/);
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.match(html, /href="\/community\/posts\/discussion-id"/);
  assert.match(html, /href="\/community\/posts\/discussion-id\/edit"/);
  assert.match(html, /My Discussions/);
  assert.match(html, /aria-current="page"/);
  assert.doesNotMatch(html, /email|ADMIN|session|auth metadata/i);
});

test("comment rendering links to the comments section without leaking deleted-parent content", () => {
  const html = renderToStaticMarkup(
    <ActivityDashboard
      activeTab="comments"
      discussions={null}
      comments={comments}
      responses={null}
      hasCursor={false}
    />,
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
    <ActivityDashboard
      activeTab="responses"
      discussions={null}
      comments={null}
      responses={responses}
      hasCursor={false}
    />,
  );

  assert.match(html, /Responses to Me/);
  assert.match(html, /Reply in a deleted-comment thread/);
  assert.match(html, /href="\/community\/posts\/post-id#comment-response-id"/);
  assert.doesNotMatch(html, /<script>|<img src=x/);
  assert.match(html, /&lt;script&gt;alert/);
  assert.match(html, /&lt;img src=x onerror=alert/);
  assert.doesNotMatch(html, /deleted parent body|deleted parent author|email|role|session/i);
});

test("empty states provide the approved next actions", () => {
  const empty = { items: [], nextCursor: null };
  const discussionsHtml = renderToStaticMarkup(
    <ActivityDashboard
      activeTab="discussions"
      discussions={empty}
      comments={null}
      responses={null}
      hasCursor={false}
    />,
  );
  const commentsHtml = renderToStaticMarkup(
    <ActivityDashboard
      activeTab="comments"
      discussions={null}
      comments={empty}
      responses={null}
      hasCursor={false}
    />,
  );

  assert.match(discussionsHtml, /You haven&#x27;t started any discussions yet/);
  assert.match(discussionsHtml, /href="\/community\/posts\/new"/);
  assert.match(commentsHtml, /You haven&#x27;t joined a conversation yet/);
  assert.match(commentsHtml, /href="\/community"/);

  const responsesHtml = renderToStaticMarkup(
    <ActivityDashboard
      activeTab="responses"
      discussions={null}
      comments={null}
      responses={empty}
      hasCursor={false}
    />,
  );
  assert.match(responsesHtml, /No responses yet/);
  assert.match(responsesHtml, /href="\/community"/);
});
