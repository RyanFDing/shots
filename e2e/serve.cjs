// A tiny static server for the built site, the way GitHub Pages serves it: dist/ under a base path,
// `<route>.html` or `<route>/index.html` for a deep link, and dist/404.html with HTTP 404 for anything else.
// Usage: node e2e/serve.cjs [port=4173] [base=/shots]. Exported for the walk, which starts it itself.
const http = require("http");
const fs = require("fs");
const path = require("path");

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".ttf": "font/ttf", ".woff2": "font/woff2", ".mp3": "audio/mpeg", ".wav": "audio/wav", ".txt": "text/plain" };

function serve({ port = 4173, base = "/shots", root = path.resolve("dist") /* run from the repo root */ } = {}) {
  const send = (res, file, status = 200) => {
    res.writeHead(status, { "content-type": TYPES[path.extname(file).toLowerCase()] || "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  };
  const isFile = (f) => f.startsWith(root) && fs.existsSync(f) && fs.statSync(f).isFile();
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent((req.url || "/").split("?")[0]);
    if (url === base) return res.writeHead(301, { location: base + "/" }).end();
    if (!url.startsWith(base + "/")) return send(res, path.join(root, "404.html"), 404);
    const rel = url.slice(base.length).replace(/\/+$/, "") || "/index";
    const f = path.join(root, rel);
    for (const c of [f, f + ".html", path.join(f, "index.html")]) if (isFile(c)) return send(res, c);
    send(res, path.join(root, "404.html"), 404);
  });
  return new Promise((resolve) => server.listen(port, () => resolve(server)));
}

if (require.main === module) {
  const [port, base] = process.argv.slice(2);
  serve({ port: Number(port) || 4173, base: base || "/shots" }).then(() => console.log(`serving dist on http://localhost:${port || 4173}${base || "/shots"}/`));
}
module.exports = { serve };
