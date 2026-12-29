import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { promisify } from "node:util";
import { test } from "node:test";
import { build } from "esbuild";

// Run in a real browser so React reconciles DOM nodes owned by Leaflet portals.
test("translated map portals and interactive text survive reconciliation", async () => {
  const chrome = process.env.CHROME_PATH || [
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome", "/usr/bin/chromium",
  ].find(existsSync);
  assert.ok(chrome, "Set CHROME_PATH to a local Chrome or Chromium executable");
  const bundle = await build({
    entryPoints: ["tests/translation/fixture.jsx"], bundle: true, write: false,
    jsx: "automatic", loader: { ".css": "empty" }, define: {
      "process.env.NODE_ENV": '"production"', "process.env.NEXT_PUBLIC_ARCGIS_API_KEY": '""',
    },
    plugins: [{
      name: "local-navigation",
      setup(builder) {
        // The read-only comments fixture has no backend actions or authenticated viewer.
        builder.onResolve({ filter: /^@\/(app\/community\/(posts|moderation-actions)|lib\/community-data)/ },
          ({ path }) => ({ path, namespace: "read-only" }));
        builder.onLoad({ filter: /.*/, namespace: "read-only" }, () => ({
          contents: "export const CommentForm = () => null, CommentManagementControls = () => null, " +
            "CommentTargetHighlighter = () => null, moderateContent = async () => null, buildCreateDiscussionHref = () => '/';",
        }));
        builder.onResolve({ filter: /^next\/(navigation|image|link)$/ }, ({ path }) => ({ path, namespace: "fixture" }));
        builder.onLoad({ filter: /.*/, namespace: "fixture" }, () => ({
          contents: 'export default "a"; const router = {}; export const useRouter = () => router, useSearchParams = () => new URLSearchParams(), useLinkStatus = () => ({pending:false});',
        }));
      },
    }],
  });
  const css = readFileSync("node_modules/leaflet/dist/leaflet.css", "utf8");
  let visits = 2;
  const server = createServer((req, res) => {
    if (req.url === "/api/account/collection") {
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ status: "state", state: { visits } }));
      visits = 0;
      return;
    }
    if (req.url === "/fixture.js") {
      res.setHeader("Content-Type", "text/javascript");
      return res.end(bundle.outputFiles[0].contents);
    }
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Content-Security-Policy", "default-src 'none'; script-src 'self'; connect-src 'self'; style-src 'unsafe-inline'");
    res.end('<!doctype html><style>' + css + '.leaflet-container{height:500px}</style><main></main><script src="/fixture.js"></script>');
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  try {
    const { stdout } = await promisify(execFile)(chrome, [
      "--headless", "--no-first-run", "--disable-background-networking", "--disable-sync",
      "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1",
      "--dump-dom", "--virtual-time-budget=12000", "http://127.0.0.1:" + server.address().port,
    ], { timeout: 45000, windowsHide: true });
    const status = stdout.match(/data-result="([^"]+)"/)?.[1];
    assert.equal(status, "passed", "Translation regression: " + (status || "fixture did not finish"));
  } finally {
    server.close();
  }
});
