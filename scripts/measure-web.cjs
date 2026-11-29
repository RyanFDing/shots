// First-load measurement for the built web app (docs/lanes/S4.md). Serves dist/ with gzip, as GitHub Pages does,
// opens each page at 390x844 in Chromium and records what the browser fetched before the screen settled, and how long
// the first screen took on an unthrottled and on a "slow 4G" phone (1.6 Mbps down, 150 ms round trip, 4x slower CPU;
// the Lighthouse mobile profile).
// Usage: npm run build:web && node scripts/measure-web.cjs [dist] [--json out.json]
// Needs Playwright with Chromium (preinstalled in cloud sessions; not a project dependency).
const http = require("http");
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const { chromium } = require("playwright");

const args = process.argv.slice(2);
const jsonAt = args.indexOf("--json");
const jsonOut = jsonAt >= 0 ? args.splice(jsonAt, 2)[1] : null;
const dist = path.resolve(args[0] || "dist");

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".ttf": "font/ttf", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".webmanifest": "application/manifest+json" };
const COMPRESS = new Set([".html", ".js", ".json", ".css", ".ttf", ".svg", ".webmanifest", ".ico"]);

function serve() {
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    let file = path.join(dist, p);
    if (!file.startsWith(dist)) return res.writeHead(403).end();
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
    if (!fs.existsSync(file) && fs.existsSync(`${file}.html`)) file = `${file}.html`;
    let status = 200;
    if (!fs.existsSync(file)) [file, status] = [path.join(dist, "404.html"), 404];
    const ext = path.extname(file);
    let body = fs.readFileSync(file);
    const headers = { "content-type": TYPES[ext] || "application/octet-stream", "cache-control": "no-store" };
    if (COMPRESS.has(ext) && /gzip/.test(req.headers["accept-encoding"] || "")) {
      body = zlib.gzipSync(body, { level: 9 });
      headers["content-encoding"] = "gzip";
    }
    res.writeHead(status, headers).end(body);
  });
  return new Promise((r) => server.listen(0, () => r(server)));
}

// [label, path, text the settled screen shows]
const PAGES = [
  ["welcome (first visit)", "/", "See it work"],
  ["today (sample)", "/today?sample=1", "Add to Calendar"],
  ["ask (sample)", "/ask?sample=1", "Ask about your screenshots"],
  ["screenshot page (sample)", "/shot/demo-15?sample=1", "Filed in"],
];

async function measure(browser, origin, [label, route, must], slow) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  if (slow) {
    await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  }
  const urls = new Map();
  cdp.on("Network.responseReceived", (e) => urls.set(e.requestId, { url: e.response.url, type: e.type }));
  const bytes = new Map();
  cdp.on("Network.loadingFinished", (e) => bytes.set(e.requestId, e.encodedDataLength));
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 160)));
  const unusedPreloads = [];
  page.on("console", (m) => /preloaded using link preload but not used/.test(m.text()) && unusedPreloads.push(m.text().slice(0, 200)));
  const t0 = Date.now();
  await page.goto(origin + route, { waitUntil: "commit" });
  let shown = null;
  try {
    await page.getByText(must, { exact: false }).first().waitFor({ state: "visible", timeout: slow ? 120000 : 30000 });
    shown = Date.now() - t0;
  } catch {
    errors.push(`never showed "${must}"`);
  }
  await page.waitForLoadState("networkidle").catch(() => undefined);
  await page.waitForTimeout(500);
  const rows = [];
  for (const [id, { url, type }] of urls) {
    const u = new URL(url);
    if (u.origin !== origin) continue;
    rows.push({ path: u.pathname, type, bytes: bytes.get(id) || 0 });
  }
  // Every chunk the page preloads (scripts/web-postbuild.mjs) must be one it then uses: a wrong one is wasted bytes.
  // Chrome warns about a preload not used within a few seconds of load, so wait that long and watch for it.
  await page.waitForTimeout(3500);
  for (const w of unusedPreloads) errors.push(w);
  await ctx.close();
  const sum = (f) => rows.filter(f).reduce((a, r) => a + r.bytes, 0);
  return {
    label,
    route,
    slow,
    shownMs: shown,
    requests: rows.length,
    totalKB: +(sum(() => true) / 1024).toFixed(1),
    jsKB: +(sum((r) => r.path.endsWith(".js")) / 1024).toFixed(1),
    fontKB: +(sum((r) => /\.(ttf|woff2?|otf)$/.test(r.path)) / 1024).toFixed(1),
    imageKB: +(sum((r) => /\.(png|jpe?g|webp|gif|ico)$/.test(r.path)) / 1024).toFixed(1),
    files: rows.sort((a, b) => b.bytes - a.bytes).map((r) => `${(r.bytes / 1024).toFixed(1)} KB ${r.path}`),
    errors,
  };
}

(async () => {
  const server = await serve();
  const origin = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch();
  const results = [];
  for (const p of PAGES) for (const slow of [false, true]) results.push(await measure(browser, origin, p, slow));
  await browser.close();
  server.close();
  for (const r of results) {
    console.log(`${r.label}${r.slow ? " [slow 4G, 4x CPU]" : ""}: shown in ${r.shownMs ?? "—"} ms; ${r.requests} requests, ${r.totalKB} KB over the wire (JS ${r.jsKB}, fonts ${r.fontKB}, images ${r.imageKB})`);
    if (!r.slow) for (const f of r.files.slice(0, 12)) console.log(`    ${f}`);
    for (const e of r.errors) console.log(`    ERROR ${e}`);
  }
  if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(results, null, 2));
  if (results.some((r) => r.errors.length)) process.exit(1);
})();
