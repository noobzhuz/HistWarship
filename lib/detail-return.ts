import { parseMapNavigationUrl, readBasemap, updateMapNavigationUrl } from "./map-navigation";
import { readFilter } from "./map-filters";

export function detailReturn(value: unknown) {
  // Rebuild local map destinations from a closed set of validated fields.
  if (typeof value === "string" && /^\/(?:map|u\/[a-z0-9_]{3,24})?\?/.test(value) && value.length < 512) {
    const url = new URL(value, "https://local.invalid");
    const profile = url.pathname.startsWith("/u/");
    if (profile && url.searchParams.get("tab") !== "map") return "";
    const site = url.searchParams.get("site");
    if (!site || !/^[a-zA-Z0-9_-]{1,180}$/.test(site)) return "";
    const view = parseMapNavigationUrl(url.href);
    const destination = new URL(url.pathname, url.origin);
    const basemap = readBasemap(url.searchParams);
    if (url.pathname === "/map" && basemap) destination.searchParams.set("basemap", basemap);
    if (profile) {
      destination.searchParams.set("tab", "map");
      if (url.searchParams.get("full") === "1") destination.searchParams.set("full", "1");
      if (url.searchParams.get("preview") === "public") destination.searchParams.set("preview", "public");
    }
    if (!view) {
      destination.searchParams.set("site", site);
      return destination.pathname + destination.search;
    }
    return updateMapNavigationUrl(destination.href, {
      ...view, filter: url.pathname !== "/" ? readFilter(url.href) : "all",
    });
  }
  return typeof value === "string" && /^\/(ships|sites)\/[a-zA-Z0-9_-]{1,180}$/.test(value) ? value : "";
}
