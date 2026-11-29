// Runs after `expo export -p web` (npm run build:web). Makes dist/ an installable static site under any base path:
// writes the web manifest with the right scope, adds the home-screen tags to index.html, and copies it to 404.html
// so GitHub Pages serves the app for unknown paths, and writes a copy of index.html per known route (with its own title) so
// those deep links return 200 (an app shell per route, not server-rendered content; Expo's static output fails for this app).
// Usage: node scripts/web-postbuild.mjs [dir]   (default "dist"). EXPO_BASE_URL is the same variable app.config.js reads.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const dist = path.resolve(process.argv[2] ?? "dist");
const raw = (process.env.EXPO_BASE_URL ?? "").trim().replace(/\/+$/, "");
const base = raw === "" || raw === "/" ? "" : raw.startsWith("/") ? raw : `/${raw}`;
const at = (p) => `${base}/${p}`;

const PAPER = "#FBFAF7";
const PAPER_DARK = "#17151D";

const manifest = {
  name: "Shots",
  short_name: "Shots",
  lang: "en",
  dir: "ltr",
  description: "Shots reads your screenshots and brings back the few that matter today.",
  id: at(""),
  start_url: at(""),
  scope: at(""),
  display: "standalone",
  background_color: PAPER,
  theme_color: PAPER,
  // Android: "Share → Shots" from the gallery. public/sw.js receives the POST (a static host cannot).
  share_target: {
    action: at("share-target"),
    method: "POST",
    enctype: "multipart/form-data",
    params: { files: [{ name: "shots", accept: ["image/*"] }] },
  },
  // Install dialog pictures on Android and desktop Chrome (lane S3). The sample, labelled as such on screen.
  screenshots: [
    { src: at("screens/today-phone.webp"), sizes: "390x844", type: "image/webp", form_factor: "narrow", label: "Today: the few sample screenshots that matter today" },
    { src: at("screens/rooms-phone.webp"), sizes: "390x844", type: "image/webp", form_factor: "narrow", label: "Rooms: sample screenshots filed by four keepers" },
    { src: at("screens/ask-phone.webp"), sizes: "390x844", type: "image/webp", form_factor: "narrow", label: "Ask: an answer with the sample screenshot it came from" },
    { src: at("screens/today-desktop.webp"), sizes: "1280x800", type: "image/webp", form_factor: "wide", label: "Today on a laptop: the few sample screenshots that matter today" },
  ],
  icons: [
    { src: at("icons/icon-192.png"), sizes: "192x192", type: "image/png", purpose: "any" },
    { src: at("icons/icon-512.png"), sizes: "512x512", type: "image/png", purpose: "any" },
    { src: at("icons/icon-maskable-192.png"), sizes: "192x192", type: "image/png", purpose: "maskable" },
    { src: at("icons/icon-maskable-512.png"), sizes: "512x512", type: "image/png", purpose: "maskable" },
  ],
};

// Absolute origin for link previews (chat apps ignore relative og:image).
const origin = (
  process.env.SHOTS_SITE_ORIGIN?.trim() ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "https://www.rding.dev")
).replace(/\/+$/, "");
const OG_ALT = "Shots. You saved these for a reason. It brings back what's due in your screenshots: deadlines, bills, replies you owe. Four cartoon keepers.";
const esc = (t) => t.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

const head = (title, route) =>
  [
    `<link rel="manifest" href="${at("manifest.webmanifest")}">`,
    `<link rel="apple-touch-icon" href="${at("icons/apple-touch-icon.png")}">`,
    `<meta name="apple-mobile-web-app-capable" content="yes">`,
    `<meta name="mobile-web-app-capable" content="yes">`,
    `<meta name="apple-mobile-web-app-title" content="Shots">`,
    `<meta name="apple-mobile-web-app-status-bar-style" content="default">`,
    `<meta name="theme-color" content="${PAPER}" media="(prefers-color-scheme: light)">`,
    `<meta name="theme-color" content="${PAPER_DARK}" media="(prefers-color-scheme: dark)">`,
    `<meta name="description" content="${manifest.description}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="Shots">`,
    // The root's tab title is just "Shots"; a chat preview needs to say what it is (PSYCH-AUDIT-FINAL m9).
    `<meta property="og:title" content="${esc(route === "" ? "Shots: what's due in your screenshots" : title)}">`,
    `<meta property="og:description" content="${manifest.description}">`,
    `<meta property="og:url" content="${origin}${at(route)}">`,
    `<meta property="og:image" content="${origin}${at("og.png")}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    // What og.png says, for people who can't see the preview card (lane S3).
    `<meta property="og:image:alt" content="${esc(OG_ALT)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${esc(route === "" ? "Shots: what's due in your screenshots" : title)}">`,
    `<meta name="twitter:description" content="${manifest.description}">`,
    `<meta name="twitter:image" content="${origin}${at("og.png")}">`,
    `<meta name="twitter:image:alt" content="${esc(OG_ALT)}">`,
    // A visible keyboard focus ring everywhere (docs/A11Y-2.md: the default was 1px and clipped in lists).
    // In Windows High Contrast (forced colours) filled buttons lose their background, so they get a system-colour outline (lane S3).
    // Not on a screen heading that route focus moved to (a ring around the Welcome headline on first open looked broken).
    ...preloadLinks(route),
    `<style>html,body{background:${PAPER}}@media (prefers-color-scheme: dark){html,body{background:${PAPER_DARK}}}:focus-visible{outline:3px solid #2B6CB0;outline-offset:2px}[role=tab]:focus-visible{outline-offset:-3px}@media (forced-colors: active){[role=button]:not(:focus-visible),[role=radio]:not(:focus-visible){outline:1px solid ButtonText;outline-offset:-1px}}@media (hover:hover){[role=link]:hover,[role=tab]:hover,[role=radio]:hover,[role=button]:not([data-psst]):hover{filter:brightness(.96)}}@media (hover:hover) and (prefers-color-scheme: dark){[role=link]:hover,[role=tab]:hover,[role=radio]:hover,[role=button]:not([data-psst]):hover{filter:brightness(1.12)}}.boot{min-height:100vh;width:100%;flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;font-family:-apple-system,system-ui,sans-serif;color:#211D2B}.boot p{margin:0}.boot-mark{font:600 32px/1.1 Georgia,serif;letter-spacing:-0.5px}.boot-line{font-size:15px;color:#5C5868}.boot-slow{visibility:hidden;animation:boot-slow 0s 8s forwards}@keyframes boot-slow{to{visibility:visible}}@media (prefers-color-scheme: dark){.boot{color:#F4F2EE}.boot-line{color:#B5B2BD}}h1[tabindex=\"-1\"]:focus,[role=heading][tabindex=\"-1\"]:focus{outline:none}</style>`,
  ].join("\n    ");

// ---- routes: the fixed ones come from src/app, the sample-mode dynamic ones are listed here ----
const TITLES = { "": "Shots", today: "Today", rooms: "Rooms", ask: "Ask", notes: "Notes", you: "You", keepers: "Keepers", "keepers-card": "Keepers card", siri: "Siri", import: "Import", recover: "Recover", priming: "Notifications" };
const titleCase = (r) => TITLES[r] ?? r.replace(/(^|-)(\w)/g, (_, d, c) => (d ? " " : "") + c.toUpperCase());
const SKIP = new Set(["design", "dev", "kit", "index"]); // internal screens: no pre-rendered copy
const fixed = [];
const walk = (dir, prefix) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) {
      if (/^\[.*\]$/.test(e.name)) continue; // dynamic segment
      walk(path.join(dir, e.name), /^\(.*\)$/.test(e.name) ? prefix : `${prefix}${e.name}/`);
    } else if (/\.tsx?$/.test(e.name) && !/^(_|\+)/.test(e.name)) {
      const name = e.name.replace(/\.(web|ios|android|native)(?=\.tsx?$)/, "").replace(/\.tsx?$/, "");
      const r = `${prefix}${name}`;
      if (!SKIP.has(r) && !fixed.includes(r)) fixed.push(r);
    }
  }
};
walk(path.resolve("src/app"), "");

const demos = JSON.parse(fs.readFileSync(path.resolve("demo-screenshots/manifest.json"), "utf8"));
const num = (i) => `demo-${String(i + 1).padStart(2, "0")}`;
const ROOMS = { deadlines: "Deadlines", chats: "Chats", money: "Money", ideas: "Ideas", unsorted: "Unsorted", all: "All rooms" };
const pages = [{ route: "", title: "Shots" }];
for (const r of fixed) pages.push({ route: r, title: titleCase(r.split("/").pop()) });
for (const [k, t] of Object.entries(ROOMS)) pages.push({ route: `room/${k}`, title: t });
demos.forEach((d, i) => {
  pages.push({ route: `shot/${num(i)}`, title: d.title });
  pages.push({ route: `remind/${num(i)}`, title: `Remind me: ${d.title}` });
});
for (const id of ["mom-pizza", "flight-status", "flight-eu261", "bill-willow-grid", "concert-calendar"]) pages.push({ route: `act/${id}`, title: titleCase(id) });

// ---- preload: each page names its own screen's and layouts' JavaScript chunks (docs/lanes/S4.md) ----
// expo-router fetches a screen's chunk only after the main bundle has run, then its layouts' chunks, one round trip each.
// A <link rel="preload"> per chunk lets the browser fetch them alongside the main bundle instead. The route -> chunk map
// is read from the built entry bundle; if its shape ever changes, pages simply get no preload links (and a warning).
const APP = path.resolve("src/app");
const pick = (rel) => [".web.tsx", ".tsx", ".web.ts", ".ts"].map((x) => rel + x).find((f) => fs.existsSync(path.join(APP, f))) ?? null;
const isDir = (rel) => fs.existsSync(path.join(APP, rel)) && fs.statSync(path.join(APP, rel)).isDirectory();
// The file expo-router renders for a route: groups like (tabs) are see-through, and a fixed name wins over [param].
const findFile = (segs, dir = "") => {
  if (segs.length === 0) return pick(path.posix.join(dir, "index"));
  const [first, ...rest] = segs;
  const entries = fs.readdirSync(path.join(APP, dir), { withFileTypes: true });
  if (rest.length === 0 && pick(path.posix.join(dir, first))) return pick(path.posix.join(dir, first));
  if (isDir(path.posix.join(dir, first))) {
    const f = findFile(rest, path.posix.join(dir, first));
    if (f) return f;
  }
  for (const e of entries) {
    if (!e.isDirectory() || !/^\(.*\)$/.test(e.name)) continue;
    const f = findFile(segs, path.posix.join(dir, e.name));
    if (f) return f;
  }
  for (const e of entries) {
    const param = e.name.match(/^(\[[^\]]+\])(\.web)?\.tsx?$/);
    if (rest.length === 0 && e.isFile() && param) return pick(path.posix.join(dir, param[1]));
    if (e.isDirectory() && /^\[[^\]]+\]$/.test(e.name)) {
      const f = findFile(rest, path.posix.join(dir, e.name));
      if (f) return f;
    }
  }
  return null;
};
const chunkOfFile = (() => {
  const dir = path.join(dist, "_expo", "static", "js", "web");
  const entry = fs.existsSync(dir) ? fs.readdirSync(dir).find((f) => /^entry-.*\.js$/.test(f)) : null;
  const src = entry ? fs.readFileSync(path.join(dir, entry), "utf8") : "";
  const deps = src.match(/\{((?:"\d+":\d+,)+)"paths":\{([^}]*)\}/);
  const files = [...src.matchAll(/"\.\/([^"]+\.tsx?)":\{enumerable:!0,get:\(\)=>[\w$]+\([\w$]+\[\d+\]\)\([\w$]+\[(\d+)\],[\w$]+\.paths\)\}/g)];
  if (!deps || files.length === 0) {
    console.warn("web-postbuild: couldn't read the route chunk map from the entry bundle; pages get no preload links");
    return () => null;
  }
  const idOf = Object.fromEntries([...deps[1].matchAll(/"(\d+)":(\d+)/g)].map((m) => [m[1], m[2]]));
  const pathOf = Object.fromEntries([...deps[2].matchAll(/"(\d+)":"([^"]+)"/g)].map((m) => [m[1], m[2]]));
  const byFile = Object.fromEntries(files.map((m) => [m[1], pathOf[idOf[m[2]]]]));
  return (file) => byFile[file] ?? null;
})();
// The root also preloads Welcome: a first visit (the link a friend sends) goes there.
const ALSO = { "": ["welcome"] };
const preloadLinks = (route) => {
  const urls = [];
  for (const r of [route, ...(ALSO[route] ?? [])]) {
    const file = findFile(r === "" ? [] : r.split("/"));
    if (!file) continue;
    const dirs = path.posix.dirname(file).split("/").filter((d) => d !== ".");
    const layouts = dirs.map((_, i) => pick(path.posix.join(...dirs.slice(0, i + 1), "_layout")));
    for (const f of [pick("_layout"), ...layouts, file]) {
      const url = f && chunkOfFile(f);
      if (url && !urls.includes(url)) urls.push(url);
    }
  }
  // The map's paths already start with the base path the bundle was built for.
  return urls.map((u) => `<link rel="preload" href="${u}" as="script">`);
};

const indexPath = path.join(dist, "index.html");
let html = fs.readFileSync(indexPath, "utf8");
// viewport-fit=cover lets the app use the full screen on an iPhone home-screen install; safe areas still apply.
html = html.replace(/<meta name="viewport" content="[^"]*"\s*\/?>/, '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />');
// Something on screen while the JavaScript loads (docs/QA-5.md: about a minute of blank page on a slow phone
// connection). Plain HTML and system fonts; React replaces it when the app starts.
if (!html.includes('<div id="root"></div>')) throw new Error("web-postbuild: no empty #root to put the loading screen in");
html = html.replace(
  '<div id="root"></div>',
  '<div id="root"><div class="boot" role="status"><p class="boot-mark">shots.</p><p class="boot-line">Opening Shots…</p><p class="boot-line boot-slow">Still opening. A slow connection can take a minute.</p></div></div>',
);
// Start from the page without our tags so re-running the script on the same dir is safe.
const render = (title, route) => {
  const full = title === "Shots" ? "Shots" : `${title} · Shots`;
  let out = html.replace(/<title>[\s\S]*?<\/title>/, "");
  return out.replace("</head>", `    <title>${esc(full)}</title>\n    ${head(full, route)}\n  </head>`);
};
if (html.includes('rel="manifest"')) throw new Error("web-postbuild: dist/index.html already processed; run expo export first");
fs.writeFileSync(path.join(dist, "404.html"), render("Shots", ""));
for (const { route, title } of pages) {
  const out = render(title, route);
  if (route === "") {
    fs.writeFileSync(indexPath, out);
    continue;
  }
  // GitHub Pages serves /shots/today from today.html; today/index.html is the fallback form.
  fs.mkdirSync(path.join(dist, route), { recursive: true });
  fs.writeFileSync(path.join(dist, `${route}.html`), out);
  fs.writeFileSync(path.join(dist, route, "index.html"), out);
}
fs.writeFileSync(path.join(dist, "manifest.webmanifest"), JSON.stringify(manifest, null, 2));
fs.writeFileSync(path.join(dist, ".nojekyll"), "");

// The JavaScript chunks the service worker keeps for offline use (public/sw.js). Their names carry a content hash,
// so a cached copy is never stale; a new deploy has new names.
const jsDir = path.join(dist, "_expo", "static", "js", "web");
const chunks = fs.existsSync(jsDir) ? fs.readdirSync(jsDir).filter((f) => f.endsWith(".js")).map((f) => at(`_expo/static/js/web/${f}`)) : [];
// The fonts too (small files, hashed names; WOFF2 on the web, see metro.config.js): they load before the worker controls the first page, so without this an
// offline visit falls back to system fonts (docs/QA-6.md).
const fonts = [];
const walkFonts = (dir, rel) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) walkFonts(path.join(dir, e.name), `${rel}${e.name}/`);
    // Not the iPhone-only sticker fonts (Nunito, Patrick Hand): the web exports them but never loads them (src/app/_layout.tsx),
    // and precaching them cost every visitor about 400 KB in the background.
    else if (/\.(ttf|woff2)$/.test(e.name) && !/^(Nunito|PatrickHand)_/.test(e.name)) fonts.push(at(`assets/${rel}${e.name}`));
  }
};
if (fs.existsSync(path.join(dist, "assets"))) walkFonts(path.join(dist, "assets"), "");
fs.writeFileSync(path.join(dist, "precache.json"), JSON.stringify([...chunks, ...fonts]));
// Stamp the build into the service worker (public/sw.js BUILD): its bytes change with every deploy, so browsers install it
// again and it refreshes its caches. The stamp is a hash of the hashed file names, so an unchanged build keeps its worker.
const swPath = path.join(dist, "sw.js");
if (fs.existsSync(swPath)) {
  const stamp = crypto.createHash("sha256").update(JSON.stringify([...chunks, ...fonts])).digest("hex").slice(0, 12);
  const sw = fs.readFileSync(swPath, "utf8");
  if (!sw.includes("__SHOTS_BUILD__")) throw new Error("web-postbuild: dist/sw.js has no build placeholder (already stamped?); run expo export first");
  fs.writeFileSync(swPath, sw.replace("__SHOTS_BUILD__", stamp));
}
console.log(`web-postbuild: base "${base || "/"}", origin ${origin}, manifest, 404.html and ${pages.length} route pages written`);
