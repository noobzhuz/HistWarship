export type CommunityFilters = {
  type?: "discussion" | "trip-report";
  ship?: string;
  site?: string;
  sort?: "oldest";
};

export function communityHref(filters: CommunityFilters, cursor?: string | null) {
  const params = new URLSearchParams();
  if (filters.type) params.set("type", filters.type);
  if (filters.ship) params.set("ship", filters.ship);
  if (filters.site) params.set("site", filters.site);
  if (filters.sort) params.set("sort", filters.sort);
  if (cursor) params.set("cursor", cursor);
  return params.size ? `/community?${params}` : "/community";
}
