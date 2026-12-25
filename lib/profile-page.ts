import { avatarRevision } from "./avatars/revision";
import type { PrismaClient } from "@prisma/client";
import { validateUsername, publicName, publicAvatar, validateBio } from "./identity";
import { coverSelect, eligibleCover } from "./profile-cover";
import { loadCommunityPagePosts, encodeCommunityCursor, parseCommunityCursor } from "./community-data";
import { publicCommunityPostVisibility, HIDDEN_DEMO_COMMUNITY_AUTHOR_IDS } from "./community-visibility";
import { loadMyComments, loadResponsesToMe } from "./account-activity";
import { profileCollection } from "./collections/profile";
import { visibilitySelect } from "./collections/read";

type Query = Record<string, string | string[] | undefined>;

export async function loadProfilePage(db: PrismaClient, input: string, viewerName: string | null, query: Query) {
  const parsed = validateUsername(input);
  if ("error" in parsed) return null;
  const username = parsed.value;
  if (Array.isArray(query.preview)) return null;
  const preview = viewerName === username && query.preview === "public";
  const owner = viewerName === username && !preview;
  const tab = query.tab ?? "overview";
  if (tab !== "overview" && tab !== "collection" && tab !== "map" && tab !== "posts" && tab !== "comments" && !(owner && tab === "responses")) return null;
  const cursor = parseCommunityCursor(query.cursor);
  if (query.cursor !== undefined && (!cursor || tab === "overview" || tab === "collection" || tab === "map")) return null;

  const flags = owner ? null : await db.userProfile.findUnique({
    where: { username },
    select: { bioPublic: true, joinDatePublic: true, postListPublic: true, commentListPublic: true },
  });
  if (!owner && !flags) return null;
  const showPosts = owner || !!flags?.postListPublic;
  const showComments = owner || !!flags?.commentListPublic;
  if ((tab === "posts" && !showPosts) || (tab === "comments" && !showComments)) return null;

  const profile = await db.userProfile.findFirst({
    where: { username, ...flags },
    select: {
      collection: !owner && tab !== "overview" && tab !== "collection" && tab !== "map" && { select: visibilitySelect },
      id: true, updatedAt: owner, avatarUrl: true, displayName: true, bio: owner || !!flags?.bioPublic, createdAt: owner || !!flags?.joinDatePublic,
      coverShip: { select: coverSelect }, coverPositionY: true,
    },
  });
  if (!profile) return null;
  const limit = tab === "overview" ? 3 : 12;
  const [personal, posts, comments, ownComments, responses] = await Promise.all([
    profileCollection(db, profile.id, owner, profile.collection, tab, query),
    showPosts && (tab === "overview" || tab === "posts") ? loadCommunityPagePosts(db, {}, cursor, {
      author: { username, ...(!owner && { postListPublic: true }) }, limit, owner,
    }) : null,
    showComments && (tab === "overview" || (!owner && tab === "comments")) ? db.comment.findMany({
      where: {
        author: { username, ...(!owner && { commentListPublic: true }) },
        authorId: { notIn: [...HIDDEN_DEMO_COMMUNITY_AUTHOR_IDS] },
        status: "PUBLISHED",
        post: { status: "PUBLISHED", type: { in: ["DISCUSSION", "TRIP_REPORT"] }, ...publicCommunityPostVisibility },
        OR: [{ parentId: null }, { parent: { parentId: null, status: { in: ["PUBLISHED", "DELETED"] } } }],
        ...(cursor && { AND: [{ OR: [
          { createdAt: { lt: cursor.createdAt } },
          { createdAt: cursor.createdAt, id: { lt: cursor.id } },
        ] }] }),
      },
      select: { id: true, body: true, createdAt: true, post: { select: { id: true, title: true } } },
      take: limit + 1, orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    }) : null,
    owner && tab === "comments" ? loadMyComments(db, profile.id, cursor) : null,
    owner && tab === "responses" ? loadResponsesToMe(db, profile.id, cursor) : null,
  ]);
  if (!personal) return null;
  const bio = validateBio(profile.bio ?? null);
  const visible = comments?.slice(0, limit);
  return {
    username, owner, preview, tab, personal, showPosts, showComments, cursor: !!cursor,
    name: publicName(profile.displayName), avatarUrl: publicAvatar(profile.avatarUrl),
    revision: owner ? avatarRevision(profile) : null,
    bio: owner ? profile.bio : flags?.bioPublic && "value" in bio ? bio.value : null,
    joined: owner || !!flags?.joinDatePublic ? profile.createdAt.toISOString().slice(0, 7) : null,
    cover: eligibleCover(profile.coverShip), y: profile.coverPositionY,
    posts, comments: visible, ownComments, responses,
    next: tab === "overview" ? null : posts?.nextCursor ?? ownComments?.nextCursor ?? responses?.nextCursor ??
      (comments && comments.length > limit ? encodeCommunityCursor(comments[limit - 1]) : null),
  };
}

export type ProfilePageData = NonNullable<Awaited<ReturnType<typeof loadProfilePage>>>;
