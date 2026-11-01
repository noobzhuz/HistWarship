export const commentAnchorId = (commentId: string) => `comment-${commentId}`;

export const commentDeepLink = (postId: string, commentId: string) =>
  `/community/posts/${postId}#${commentAnchorId(commentId)}`;
