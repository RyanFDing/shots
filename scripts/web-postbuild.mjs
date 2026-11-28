// Runs after `expo export -p web` (npm run build:web). Makes dist/ an installable static site under any base path:
// writes the web manifest with the right scope, adds the home-screen tags to index.html, and copies it to 404.html
// so GitHub Pages serves the app for deep links. EXPO_BASE_URL is the same variable app.config.js reads.
import fs from "node:fs";
import path from "node:path";

const dist = path.resolve("dist");
const raw = (process.env.EXPO_BASE_URL ?? "").trim().replace(/\/+$/, "");
const base = raw === "" || raw === "/" ? "" : raw.startsWith("/") ? raw : `/${raw}`;
const at = (p) => `${base}/${p}`;

const PAPER = "#FBFAF7";
const PAPER_DARK = "#17151D";

const manifest = {
  name: "Shots",
  short_name: "Shots",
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
  icons: [
    { src: at("icons/icon-192.png"), sizes: "192x192", type: "image/png", purpose: "any" },
    { src: at("icons/icon-512.png"), sizes: "512x512", type: "image/png", purpose: "any" },
    { src: at("icons/icon-512.png"), sizes: "512x512", type: "image/png", purpose: "maskable" },
  ],
};

const head = [
  `<link rel="manifest" href="${at("manifest.webmanifest")}">`,
  `<link rel="apple-touch-icon" href="${at("icons/apple-touch-icon.png")}">`,
  `<meta name="apple-mobile-web-app-capable" content="yes">`,
  `<meta name="mobile-web-app-capable" content="yes">`,
  `<meta name="apple-mobile-web-app-title" content="Shots">`,
  `<meta name="apple-mobile-web-app-status-bar-style" content="default">`,
  `<meta name="theme-color" content="${PAPER}" media="(prefers-color-scheme: light)">`,
  `<meta name="theme-color" content="${PAPER_DARK}" media="(prefers-color-scheme: dark)">`,
  `<meta name="description" content="${manifest.description}">`,
  `<meta property="og:title" content="Shots">`,
  `<meta property="og:description" content="${manifest.description}">`,
  `<meta property="og:image" content="${at("icons/icon-512.png")}">`,
  `<style>html,body{background:${PAPER}}@media (prefers-color-scheme: dark){html,body{background:${PAPER_DARK}}}</style>`,
].join("\n    ");

const indexPath = path.join(dist, "index.html");
let html = fs.readFileSync(indexPath, "utf8");
if (!html.includes('rel="manifest"')) html = html.replace("</head>", `    ${head}\n  </head>`);
// viewport-fit=cover lets the app use the full screen on an iPhone home-screen install; safe areas still apply.
html = html.replace(/<meta name="viewport" content="[^"]*"\s*\/?>/, '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />');
fs.writeFileSync(indexPath, html);
fs.writeFileSync(path.join(dist, "404.html"), html);
fs.writeFileSync(path.join(dist, "manifest.webmanifest"), JSON.stringify(manifest, null, 2));
fs.writeFileSync(path.join(dist, ".nojekyll"), "");
console.log(`web-postbuild: base "${base || "/"}", manifest and 404.html written`);
