import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import L from "leaflet";
import { AtlasMap } from "../../components/map/atlas-map";
import { MapFilters } from "../../components/map/map-controls";
import { CommentsSection } from "../../app/community/posts/[id]/comments/comments-section";
import { CommunityFeed } from "../../components/community/community-feed";
import { Submit } from "../../app/auth/fields";
import { ActionBar } from "../../components/collections/action-bar";
import { VisitEditor } from "../../components/collections/visits";
import { ProfileCollections } from "../../components/account/profile-collections";
import { VisitTimeline } from "../../components/account/visit-timeline";

const root = createRoot(document.querySelector("main"));
const render = component => flushSync(() => root.render(component));
const tick = () => new Promise(resolve => setTimeout(resolve, 350));
const find = selector => document.querySelector(selector);
const result = document.body.dataset;
let failed = false;
window.addEventListener("error", event => {
  failed = true;
  result.result += " " + event.error?.name;
  if (event.error?.message?.includes("_source")) result.result += " (tooltip _source)";
});

// A translator detaches the original Text nodes, including intervening spaces.
function translate(selector) {
  const container = find(selector);
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) {
    if (!walker.currentNode.parentElement.closest('[translate="no"],font')) nodes.push(walker.currentNode);
  }
  if (!nodes.length) throw Error("missing translatable text");
  for (const node of nodes) {
    const font = document.createElement("font");
    font.textContent = "中文 " + node.data;
    node.replaceWith(font);
  }
}

let map;
L.Map.addInitHook(function () { map = this; });
const sites = [-70, -67, -54].map((lng, i) => ({
  id: String(i), slug: "site-" + i, name: "Museum " + i,
  coordinates: [40, lng], country: "Canada", ships: [],
}));

async function exercise() {
  result.result = "map";
  render(<AtlasMap hero sites={sites} account="" marks={{}} status="guest" />);
  await tick();
  map.setView([40, -63], 3, { animate: false });
  await tick();
  const markers = [];
  map.eachLayer(layer => { if (layer instanceof L.Marker) markers.push(layer); });
  const cluster = markers.find(m => m.getElement().matches(".atlas-cluster-marker"));
  const site = markers.find(m => m.getElement().matches(".atlas-marker"));
  for (const marker of [site, cluster]) {
    result.result = marker === site ? "site hover" : "cluster hover";
    marker.fire("mouseover");
    await tick();
    translate(".leaflet-tooltip:last-child");
    if (marker === site) marker.fire("mouseout");
  }
  result.result = "zoom in";
  cluster.fire("click");
  await tick();
  map.setView([40, -68.5], 7, { animate: false });
  await tick();
  result.result = "labels";
  translate(".atlas-site-label");
  result.result = "zoom out";
  map.setZoom(3, { animate: false });
  await tick();
  if (failed || !find(".atlas-cluster-marker")) return;

  result.result = "full view favorites";
  const marks = { 0: { favorite: true }, 1: { favorite: true }, 2: { visited: true } };
  render(<AtlasMap key="full" sites={sites} marks={marks} account="" status="ready"
    profile={{ full: true, owner: false, preview: false, username: "visitor", publicMarks: marks }} />);
  await tick();
  translate('[aria-label="Filter museums"]');
  const favorites = Array.from(document.querySelectorAll('[aria-label="Filter museums"] button'))
    .find(button => button.textContent.includes("Favorites"));
  favorites.click();
  await tick();
  if (favorites.getAttribute("aria-pressed") !== "true" || document.querySelectorAll(".atlas-personal-marker").length !== 2) return;
  map.setView([40, -68.5], 3, { animate: false });
  await tick();
  const origin = find(".atlas-personal-marker");
  origin.focus({ preventScroll: true });
  await tick();
  translate(".leaflet-tooltip");
  origin.click();
  await tick();
  // Keep focus inside the popup while zooming through the label threshold.
  // Closing it restores focus before React has rebound the marker's hover hint.
  const close = find('[aria-label="Close museum"]');
  close.focus();
  map.setZoom(7, { animate: false });
  await tick();
  translate(".atlas-site-label");
  map.setZoom(3, { animate: false });
  await tick();
  result.result = "restore marker focus after favorites zoom";
  close.click();
  await tick();
  if (failed || document.activeElement !== origin || find(".museum-popup")) return;
  result.result = "favorites hint after zoom";
  const hint = document.getElementById(origin.getAttribute("aria-describedby"));
  if (!hint?.textContent.includes("Canada")) return;
  origin.blur();
  await tick();
  if (failed || hint.isConnected || origin.hasAttribute("aria-describedby")) return;

  result.result = "filter icon";
  const filters = filter => <MapFilters filter={filter} status="ready"
    groups={{ all: sites, marked: sites, favorites: sites, want: [], visited: sites }} />;
  render(filters("favorites"));
  translate("button[aria-expanded]");
  render(filters("visited"));
  if (failed || !find("button[aria-expanded]").textContent.includes("Visited")) return;

  result.result = "submit spinner";
  let finish;
  render(<form action={() => new Promise(resolve => { finish = resolve; })}><Submit>Send code</Submit></form>);
  translate("form button");
  find("form").requestSubmit();
  await tick();
  if (failed || !find("form button:disabled svg")) return;
  finish();
  await tick();
  if (failed || !find("form button:enabled")) return;

  result.result = "visited button";
  render(<ActionBar target={{ site: sites[0], ships: [] }} account="local" />);
  await tick();
  if (!find(".visited").textContent.includes("2")) return;
  translate(".visited");
  document.dispatchEvent(new Event("visibilitychange"));
  await tick();
  if (failed || find(".visited").textContent !== "Visited") return;

  result.result = "collection pages";
  const collection = offset => <ProfileCollections base="/u/viewer" data={{ visible: ["visited"], grid: {
    filters: { category: "visited", scope: "all", sort: "name", offset, limit: 1 },
    items: [{ ...sites[0], entity: "museum", visits: 2, hasUndated: !offset, latest: "2026-08-01" }], total: 3,
  } }} />;
  render(collection(0));
  translate("main");
  render(collection(1));
  if (failed || !find('[aria-label="Collection pages"]').textContent.includes("Page 2")) return;

  result.result = "timeline pages";
  const timeline = page => <VisitTimeline base="/u/viewer" timeline={{ events: [], page, more: true, dates: true }} />;
  render(timeline(1));
  translate('[aria-label="Visit pages"]');
  render(timeline(2));
  if (failed || !find('[aria-label="Visit pages"]').textContent.includes("Page 2")) return;

  result.result = "visit counter";
  render(<VisitEditor target={{ site: sites[0], ships: [sites[1]] }} clearPrompt={() => {}} />);
  translate("legend");
  find("input[type=checkbox]").click();
  await tick();
  if (failed || !find("legend").textContent.includes("1 selected")) return;
  result.result = "comment counts";
  const post = { id: "thread", authorName: "Visitor", createdAt: "2026-01-01", title: "Museum visit" };
  const comment = { id: "first", kind: "published", createdAt: new Date(), authorName: "Visitor", body: "Hello" };
  const discussion = replies => <>
    <CommunityFeed page={{ items: [{ ...post, commentCount: 1 + replies.length }] }} targets={[]} filters={{}} />
    <CommentsSection postId={post.id} threads={[{ ...comment, replies }]} />
  </>;
  render(discussion([]));
  translate("main");
  render(discussion([{ ...comment, id: "second" }]));
  if (!find("#comments").textContent.includes("2 comments")) return;
  if (!find('[aria-label="Community posts"]').textContent.includes("2 comments")) return;
  if (!failed) result.result = "passed";
}

void exercise().catch(error => {
  result.result += " " + error.message;
  throw error;
});
