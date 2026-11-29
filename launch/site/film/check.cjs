// Smoke check for the storyboard film. Serve launch/site/ (python3 -m http.server 8790 -d launch/site), then:
//   node launch/site/film/check.cjs [http://localhost:8790/film/]
// At 390x844 and 1920x1080, light and dark: every frame image loads, every tapped frame has a tap spot in taps.json,
// and stepping through the film every 0.5 s shows exactly one thing on stage, a caption, no horizontal scroll and no errors.
// Exits 1 on any problem. Run it after re-capturing frames or editing BEATS.
const { chromium } = require('playwright');
const URL_ = process.argv[2] || 'http://localhost:8790/film/';
let problems = 0;
const bad = (m) => { problems++; console.log('PROBLEM', m); };
(async () => {
  const b = await chromium.launch();
  for (const [w, h] of [[390, 844], [1920, 1080]]) for (const scheme of ['light', 'dark']) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: scheme });
    const p = await ctx.newPage();
    const tag = `${w}x${h} ${scheme}`;
    p.on('pageerror', (e) => bad(`${tag} page error: ${e}`));
    p.on('console', (m) => { if (m.type() === 'error') bad(`${tag} console: ${m.text()}`); });
    p.on('response', (r) => { if (r.status() >= 400) bad(`${tag} ${r.status()} ${r.url()}`); });
    await p.goto(URL_ + '?autoplay=0'); await p.waitForLoadState('networkidle'); await p.waitForTimeout(500);
    const imgs = await p.evaluate(() => [...document.images].map((i) => ({ src: i.currentSrc || i.src, ok: i.complete && i.naturalWidth > 0 })));
    for (const i of imgs) if (!i.ok) bad(`${tag} image did not load: ${i.src}`);
    if (scheme === 'light' && w === 390) {
      const missing = await p.evaluate(async () => {
        const taps = await (await fetch('media/taps.json')).json();
        return window.__film.BEATS.flatMap((b) => (b.frames || []).filter((f) => f[2] && !(taps[f[1]] && taps[f[1]].tap)).map((f) => f[1]));
      });
      for (const m of missing) bad(`taps.json has no tap for ${m}`);
    }
    const end = await p.evaluate(() => window.__film.END);
    for (let t = 0; t <= end; t += 0.5) {
      const s = await p.evaluate((t) => {
        const r = document.getElementById('seek'); r.value = t; r.dispatchEvent(new Event('input', { bubbles: true }));
        const on = document.querySelectorAll('.frame.on, .grid.on, .card.on').length;
        return { on, hs: document.documentElement.scrollWidth > innerWidth };
      }, t);
      if (s.on !== 1) bad(`${tag} t=${t}: ${s.on} things on stage`);
      if (s.hs) bad(`${tag} t=${t}: horizontal scroll`);
    }
    await p.waitForTimeout(400);
    if (!(await p.locator('#caption').textContent()).trim()) bad(`${tag}: empty caption at the end`);
    await ctx.close();
  }
  await b.close();
  console.log(problems ? `${problems} problem(s)` : 'film ok');
  process.exit(problems ? 1 : 0);
})();
