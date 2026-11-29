// Records the sample-mode beats of launch/DEMO.md from the real web app, silently, with captions under the app
// (launch/site/walkthrough/media/sample-run.mp4). The app runs in an iframe inside wrap.html, which must be served from the
// same origin as the app (copy wrap.html and Figtree_600SemiBold.woff2, renamed fig600.woff2, next to the build's /shots folder).
//   node launch/tools/film/film.js <outdir>        # expects the build at http://localhost:8787/shots/
//   ffmpeg -ss 2.8 -i <outdir>/*.webm -an -c:v libx264 -preset slow -crf 30 -pix_fmt yuv420p -movflags +faststart sample-run.mp4
// wrap.html zooms 2x for a sharp 780x1928 video; Playwright's mouse clicks miss under CSS zoom, so clicks are element.click().
const { chromium } = require('playwright');
(async () => {
  const out = process.argv[2];
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 780, height: 1928 }, deviceScaleFactor: 1, recordVideo: { dir: out, size: { width: 780, height: 1928 } } });
  const p = await ctx.newPage();
  await p.goto('http://localhost:8787/wrap.html');
  const f = p.frameLocator('#app');
  const cap = (t) => p.evaluate((t) => { document.getElementById('cap').textContent = t; }, t);
  const W = (ms) => p.waitForTimeout(ms);
  await W(3500);
  await cap('Sample mode: 24 made-up screenshots. No sign-up.'); await W(1500);
  await f.getByText('See it work').first().evaluate((e) => e.click()); await W(3500);
  await cap('Today puts what matters first, with its next step.'); await W(3000);
  await f.getByText('Ask', { exact: true }).last().evaluate((e) => e.click()); await W(2000);
  await cap('Ask. Get the answer and the screenshot it came from.');
  await f.getByText('When does the pottery sign-up close?').first().evaluate((e) => e.click()); await W(4500);
  await f.getByText('Rooms', { exact: true }).last().evaluate((e) => e.click()); await W(1500);
  await cap('Four rooms. Four keepers.'); await W(2500);
  await f.getByText('Chats', { exact: true }).first().evaluate((e) => e.click()); await W(4500);
  await cap('Scripted sample from here. Nothing is sent, ordered or paid.');
  await p.evaluate(() => { document.getElementById('app').src = '/shots/today'; }); await W(4500);
  await f.getByText('See reply').first().evaluate((e) => e.click()); await W(2500);
  await f.getByText('Review text to Mom').last().evaluate((e) => e.click()); await W(2500);
  await f.getByRole('button', { name: 'Show the sample reply', exact: true }).last().evaluate((e) => e.click()); await W(5000);
  await f.getByText('Preview the order').last().evaluate((e) => e.click()); await W(6000);
  await cap('rding.dev/shots'); await W(2500);
  const v = p.video(); await ctx.close(); console.log(await v.path()); await b.close();
})();
