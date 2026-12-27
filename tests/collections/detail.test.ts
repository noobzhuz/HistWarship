import assert from "node:assert/strict";
import test from "node:test";
import { detailReturn } from "../../lib/detail-return";

test("detail destinations are limited to a single local ship or museum slug", () => {
  for (const path of ["/sites/battleship-cove", "/ships/uss-massachusetts"]) {
    assert.equal(detailReturn(path), path);
  }
  for (const path of ["/", "/auth/login", "//example.com", "https://example.com", "/sites/..",
    "/ships/x/../../", "/sites/%2fexample", "/ships/a?next=evil", "/ships/a#x", null, ["/ships/x"]]) {
    assert.equal(detailReturn(path), "");
  }
});

test("map sign-in preserves only a local museum, validated viewport and supported filter", () => {
  assert.equal(detailReturn("/map?basemap=arcgis&site=cove&token=ignored"), "/map?basemap=arcgis&site=cove");
  assert.equal(detailReturn("/map?basemap=osm&site=cove"), "/map?basemap=osm&site=cove");
  assert.equal(detailReturn("/map?basemap=other&site=cove"), "/map?site=cove");
  assert.equal(detailReturn("/?basemap=arcgis&site=cove"), "/?site=cove");
  assert.equal(detailReturn("/u/harbor?tab=map&basemap=arcgis&site=cove"), "/u/harbor?tab=map&site=cove");
  assert.equal(detailReturn("/?site=cove"), "/?site=cove");
  assert.equal(detailReturn("/map?site=cove&lat=41&lng=-71&zoom=8&filter=visited&next=//other"),
    "/map?lat=41.00000&lng=-71.00000&zoom=8.00&filter=visited&site=cove");
  assert.equal(detailReturn("/?site=cove&lat=41&lng=-71&zoom=8&filter=marked"),
    "/?lat=41.00000&lng=-71.00000&zoom=8.00&site=cove");
  assert.equal(detailReturn("/map?site=cove&lat=900&lng=3&zoom=5"), "/map?site=cove");
  for (const path of ["/map?", "/map?site=%2Fevil", "/map?site=..", "//other/?site=cove",
    "/map/../?site=cove", "/map?site=%0Aother", "/map?next=/sites/cove"]) {
    assert.equal(detailReturn(path), "");
  }
});

test("profile map sign-in keeps a validated personal map destination", () => {
  assert.equal(detailReturn("/u/harbor?tab=map&full=1&site=cove&lat=1&lng=2&zoom=5&filter=want&next=//bad"),
    "/u/harbor?tab=map&full=1&lat=1.00000&lng=2.00000&zoom=5.00&filter=want&site=cove");
  assert.equal(detailReturn("/u/harbor?tab=map&preview=public&site=cove"), "/u/harbor?tab=map&preview=public&site=cove");
  for (const path of ["/u/harbor?tab=posts&site=cove", "/u/../map?tab=map&site=cove", "/u/%2F?tab=map&site=cove"]) {
    assert.equal(detailReturn(path), "");
  }
});
