import type { MapMarks } from "./collections/states";

export const filters = ["all", "marked", "favorites", "want", "visited"] as const;
export type MapFilter = typeof filters[number];

export function readFilter(href: string): MapFilter {
  const values = new URL(href).searchParams.getAll("filter");
  return filters.find(key => values.length === 1 && key === values[0]) ?? "all";
}

// Keep references to the catalog sites and all their independent marks.
export function groupSites<T extends { id: string }>(sites: T[], marks: MapMarks) {
  const groups: Record<MapFilter, T[]> = { all: sites, marked: [], favorites: [], want: [], visited: [] };
  for (const site of sites) {
    const state = marks[site.id];
    if (!state) continue;
    if (state.favorite || state.want || state.visited) groups.marked.push(site);
    if (state.favorite) groups.favorites.push(site);
    if (state.want) groups.want.push(site);
    if (state.visited) groups.visited.push(site);
  }
  return groups;
}
