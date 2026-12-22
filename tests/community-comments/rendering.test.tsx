import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import {
  CommentManagementControls,
  DeleteCommentConfirmationView,
} from "../../app/community/posts/[id]/comments/comment-management-controls";
import { CommentsSection } from "../../app/community/posts/[id]/comments/comments-section";
import { EditCommentFormView } from "../../app/community/posts/[id]/comments/edit-comment-form";
import { getCommentTargetId } from "../../app/community/posts/[id]/comments/comment-target-highlighter";

test("comment target hashes resolve without accepting unrelated or malformed fragments", () => {
  assert.equal(getCommentTargetId("#comment-comment-id"), "comment-comment-id");
  assert.equal(getCommentTargetId("#comment-reply%2Did"), "comment-reply-id");
  assert.equal(getCommentTargetId("#comments"), null);
  assert.equal(getCommentTargetId("#comment-%E0%A4%A"), null);
});

test("parent and reply rendering escape HTML-like content as inert text", () => {
  const html = renderToStaticMarkup(
    <CommentsSection
      postId="post-id"
      viewerName={null}
      successMessage={null}
      threads={[{
        kind: "published",
        id: "parent-id",
        body: '<script>alert("parent")</script>',
        authorUsername: null,
        avatarUrl: null,
        authorName: "Parent author",
        createdAt: new Date("2026-10-29T11:00:00.000Z"),
        canManage: false,
        replies: [{
          id: "reply-id",
          body: "<img src=x onerror=alert(1)>",
          authorUsername: null,
          avatarUrl: null,
          authorName: "Reply author",
          createdAt: new Date("2026-10-29T12:00:00.000Z"),
          canManage: false,
        }],
      }]}
    />,
  );

  assert.doesNotMatch(html, /<script>|<img src=x/);
  assert.match(html, /&lt;script&gt;alert/);
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.ok(html.indexOf("Parent author") < html.indexOf("Reply author"));
  assert.match(html, /id="comment-parent-id" class="comment-anchor-target[^"]*"><article>/);
  assert.match(html, /id="comment-reply-id" class="comment-anchor-target[^"]*"><article/);
  assert.doesNotMatch(html, />Reply</);
  assert.doesNotMatch(html, />Edit<|>Delete</);
});

test("deleted parents render a neutral tombstone followed by published replies", () => {
  const html = renderToStaticMarkup(
    <CommentsSection
      postId="post-id"
      viewerName={null}
      successMessage={null}
      threads={[{
        kind: "deleted",
        id: "deleted-parent",
        replies: [{
          id: "visible-reply",
          body: "A visible reply",
          authorUsername: null,
          avatarUrl: null,
          authorName: "Reply author",
          createdAt: new Date("2026-10-29T12:00:00.000Z"),
          canManage: false,
        }],
      }]}
    />,
  );

  assert.match(html, /Comment deleted/);
  assert.match(html, /A visible reply/);
  assert.match(html, /Reply author/);
  assert.match(html, /id="comment-deleted-parent" class="comment-anchor-target[^"]*"><p/);
  assert.match(html, /id="comment-visible-reply" class="comment-anchor-target[^"]*"><article/);
  assert.doesNotMatch(html, /deleted parent body|deleted parent author/i);
  assert.doesNotMatch(html, />Reply</);
});

test("owner management controls are available without exposing them on non-owner threads", () => {
  const html = renderToStaticMarkup(
    <CommentManagementControls
      postId="post-id"
      commentId="comment-id"
      initialBody="Public body"
    />,
  );

  assert.match(html, />Edit</);
  assert.match(html, />Delete</);
});

test("failed edit view retains its controlled local body without receiving it in action state", () => {
  const retainedBody = "Locally retained <draft>";
  const state = {
    message: "The update failed safely.",
    fieldErrors: {},
  };
  const html = renderToStaticMarkup(
    <EditCommentFormView
      body={retainedBody}
      commentId="comment-id"
      isPending={false}
      state={state}
      onBodyChange={() => undefined}
      onCancel={() => undefined}
      onSubmit={() => undefined}
    />,
  );

  assert.match(html, /Locally retained &lt;draft&gt;/);
  assert.match(html, /The update failed safely/);
  assert.doesNotMatch(JSON.stringify(state), new RegExp(retainedBody));
});

test("delete confirmation keeps Cancel outside the submitting action", () => {
  const html = renderToStaticMarkup(
    <DeleteCommentConfirmationView
      isPending={false}
      state={{ message: null, fieldErrors: {} }}
      onCancel={() => undefined}
      onSubmit={() => undefined}
    />,
  );

  assert.match(html, /type="submit"[^>]*>Confirm delete</);
  assert.match(html, /type="button"[^>]*>Cancel</);
});
