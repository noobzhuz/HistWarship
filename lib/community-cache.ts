import { revalidateTag } from "next/cache";

export const PUBLIC_COMMUNITY_CACHE_TAG = "public-community";
export const PUBLIC_COMMUNITY_REVALIDATE_SECONDS = 60;

type RevalidatePublicCommunityTag = (tag: string) => void;

export function invalidatePublicCommunityCache(
  revalidate: RevalidatePublicCommunityTag = revalidateTag,
) {
  revalidate(PUBLIC_COMMUNITY_CACHE_TAG);
}
