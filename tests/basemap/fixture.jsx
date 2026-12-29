import L from "leaflet";
import { createRoot } from "react-dom/client";
import { MapContainer } from "react-leaflet";
import { BasemapControl } from "../../components/map/basemap-control";
import { preferenceKey, fallbackKey } from "../../lib/basemap";

const container = document.querySelector("main");
const root = createRoot(container);
const status = document.body.dataset;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const find = selector => document.querySelector(selector);
let map, mounts, created, errors = 0;

window.addEventListener("error", () => errors++);
window.addEventListener("unhandledrejection", () => errors++);
L.Map.addInitHook(function () {
  map = this;
  this.on("layeradd", ({ layer }) => {
    if (!(layer instanceof L.TileLayer)) return;
    mounts++;
    // Simulate a grid with no surviving tile events, without a network stall.
    if (status.result === "missing" && mounts === 1) layer.remove();
  });
});

function count() { created++; }
function currentLayer() {
  let current;
  map.eachLayer(layer => { if (layer instanceof L.TileLayer) current = layer; });
  return current;
}
async function open(scenario, query = "") {
  root.render(null);
  await sleep(50);
  mounts = created = 0;
  status.result = scenario;
  sessionStorage.clear();
  localStorage.clear();
  history.replaceState(null, "", "/map" + query);
  window.tileRoot = container.dataset.origin + "/" + scenario;
  root.render(<MapContainer key={scenario} center={[35, 5]} zoom={4} zoomSnap={0.01}>
    <BasemapControl />
  </MapContainer>);
  await sleep(850);
}
async function exercise() {
  for (const scenario of ["blocked", "server", "cors", "invalid"]) {
    await open(scenario);
    if (mounts !== 2 || sessionStorage.getItem(fallbackKey) !== "arcgis" || find(".atlas-retry")) return;
  }
  await open("both");
  if (mounts !== 2 || !find(".atlas-retry")) return;
  await open("edge");
  if (mounts !== 1 || find(".atlas-retry")) return;
  await open("missing");
  if (mounts !== 1) return;
  await sleep(5000);
  if (mounts !== 2 || sessionStorage.getItem(fallbackKey) !== "arcgis") return;
  await open("manual", "?basemap=osm");
  if (mounts !== 1 || !find(".atlas-retry button:disabled") || localStorage.getItem(preferenceKey)) return;
  await open("rate", "?basemap=osm");
  const retry = find(".atlas-retry button");
  if (!retry?.disabled) return;
  await sleep(2600);
  if (retry.disabled) return;
  window.tileRoot = container.dataset.origin + "/recovered";
  retry.click();
  await sleep(750);
  if (mounts !== 2 || find(".atlas-retry")) return;
  await open("choice", "?basemap=osm");
  const alternative = find(".atlas-retry button:last-child");
  if (!alternative?.textContent.includes("ArcGIS") || mounts !== 1) return;
  alternative.click();
  await sleep(750);
  if (mounts !== 2 || find(".atlas-retry") || localStorage.getItem(preferenceKey) !== "arcgis"
      || location.search.includes("basemap")) return;
  await open("good");
  const initial = currentLayer();
  initial.on("tileloadstart", count);
  for (let i = 1; i <= 20; i++) {
    map.setZoom(4 + i / 10, { animate: false });
    await sleep(26);
  }
  await sleep(650);
  if (!created || created > 20 || map.getZoom() !== 6 || find(".atlas-retry")) return;
  initial.off("tileloadstart", count);
  find("button[aria-expanded]").click();
  await sleep(50);
  find('[aria-label="Basemap"] button:nth-child(2)').click();
  await sleep(100);
  if (currentLayer() !== initial || mounts !== 1 || localStorage.getItem(preferenceKey) !== "osm") return;
  root.unmount();
  if (!errors) status.result = "passed";
}
void exercise();
