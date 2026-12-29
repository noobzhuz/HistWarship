import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { test } from "node:test";
import { promisify } from "node:util";
import { crc32, deflateSync } from "node:zlib";
import { build } from "esbuild";

function png(width) {
  const integer = value => {
    const bytes = Buffer.alloc(4);
    bytes.writeUInt32BE(value);
    return bytes;
  };
  const chunk = (name, bytes) => {
    const data = Buffer.concat([Buffer.from(name), bytes]);
    return Buffer.concat([integer(bytes.length), data, integer(crc32(data))]);
  };
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", Buffer.concat([integer(width), integer(width), Buffer.from([8, 2, 0, 0, 0])])),
    chunk("IDAT", deflateSync(Buffer.alloc(width * (1 + width * 3)))),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

async function listen(server) {
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  return "http://127.0.0.1:" + server.address().port;
}

test("basemap status, cooldown, manual choice and grid reuse in Chromium", async t => {
  const chrome = process.env.CHROME_PATH || [
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome", "/usr/bin/chromium",
  ].find(existsSync);
  assert.ok(chrome, "Set CHROME_PATH to a local Chrome or Chromium executable");
  const images = { osm: png(256), arcgis: png(512) };
  const hits = new Map();
  const requests = [];
  const tiles = createServer((req, res) => {
    const [, scenario, provider] = req.url.split("/");
    if (!Object.hasOwn(images, provider)) return res.writeHead(404).end();
    const key = scenario + "/" + provider;
    const n = (hits.get(key) ?? 0) + 1;
    hits.set(key, n);
    requests.push({ method: req.method, referer: req.headers.referer, cookie: !!req.headers.cookie,
      bypass: req.headers["cache-control"] === "no-cache" || !!req.headers.pragma });
    const failure = provider === "osm" ? scenario : "good";
    const status = ({ blocked: 403, manual: 403, choice: 403, rate: 429, server: 500 })[failure] ?? 200;
    if (failure !== "cors") res.setHeader("Access-Control-Allow-Origin", "*");
    if (status === 429) {
      res.setHeader("Retry-After", "2");
      res.setHeader("Access-Control-Expose-Headers", "Retry-After");
    }
    res.writeHead(status, { "Content-Type": "image/png", "Cache-Control": "public, max-age=3600" });
    const invalid = scenario === "both" || failure === "invalid" || (failure === "edge" && n === 12);
    res.end(invalid ? Buffer.from("broken") : images[provider]);
  });
  const origin = await listen(tiles);
  t.after(() => tiles.close());
  const bundle = await build({
    entryPoints: ["tests/basemap/fixture.jsx"], bundle: true, write: false, jsx: "automatic",
    define: { "process.env.NODE_ENV": '"production"', "process.env.NEXT_PUBLIC_ARCGIS_API_KEY": '"fixture"' },
    plugins: [{
      name: "loopback-tiles",
      setup(builder) {
        builder.onResolve({ filter: /^next\/navigation$/ }, ({ path }) => ({ path, namespace: "test" }));
        builder.onLoad({ filter: /.*/, namespace: "test" }, () => ({
          contents: "export const useSearchParams=()=>new URLSearchParams(location.search)",
        }));
        builder.onLoad({ filter: /basemap-layer\.ts$/ }, ({ path }) => {
          // Only the test bundle substitutes the two service origins.
          const contents = readFileSync(path, "utf8")
            .replace('"https://tile.openstreetmap.org/', 'window.tileRoot + "/osm/')
            .replace(/const service = "[^"]+";/, 'const service = window.tileRoot + "/arcgis";');
          assert.ok(!contents.includes("tile.openstreetmap.org") && !contents.includes("static-map-tiles-api.arcgis.com"));
          return { contents, loader: "ts" };
        });
      },
    }],
  });
  const css = readFileSync("node_modules/leaflet/dist/leaflet.css", "utf8");
  const server = createServer((req, res) => {
    if (req.url === "/fixture.js") return res.writeHead(200, { "Content-Type": "text/javascript" }).end(bundle.outputFiles[0].contents);
    res.setHeader("Content-Security-Policy",
      `default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; img-src ${origin} blob: data:; connect-src ${origin}`);
    res.end(`<!doctype html><style>${css}.leaflet-container{width:760px;height:510px}</style><main data-origin="${origin}"></main><script src="/fixture.js"></script>`);
  });
  const home = await listen(server);
  t.after(() => server.close());
  const { stdout } = await promisify(execFile)(chrome, [
    "--headless", "--no-first-run", "--disable-background-networking", "--disable-sync",
    "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1", "--dump-dom",
    "--virtual-time-budget=30000", home + "/map",
  ], { timeout: 90000, windowsHide: true });
  const status = stdout.match(/data-result="([^"]+)"/)?.[1];
  assert.equal(status, "passed", "Basemap regression: " + status);
  assert.ok(requests.length && requests.every(r => r.method === "GET" && !r.cookie && !r.bypass && r.referer === home + "/"));
  assert.ok(hits.get("blocked/osm") <= 6);
  assert.equal(hits.get("manual/arcgis"), undefined);
  assert.equal(hits.get("edge/arcgis"), undefined);
  assert.ok(hits.get("good/osm") < 40, "continuous zoom should not request intermediate grids");
});
