// Usage: mkdir -p /tmp/pages && cp -R dist /tmp/pages/shots && mkdir -p /tmp/pages/shots/launch && cp -R launch/site/. /tmp/pages/shots/launch/
//        node launch/tools/serve.js /tmp/pages 8787     (then dryrun.js, recapture.js and film/film.js can use http://localhost:8787)
// Static server that mimics GitHub Pages for a project site at /shots: index.html for folders, /shots/404.html for misses.
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.argv[2], port = +process.argv[3] || 8787;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.ttf': 'font/ttf', '.webmanifest': 'application/manifest+json', '.m4a': 'audio/mp4' };
http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0].split('#')[0]);
  let f = path.join(root, p);
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { if (p.endsWith('/') === false && fs.existsSync(f + '.html')) f = f + '.html'; else { res.writeHead(404, { 'content-type': 'text/html' }); return res.end(fs.readFileSync(path.join(root, 'shots/404.html'))); } }
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
}).listen(port, () => console.log('serving', root, port));
