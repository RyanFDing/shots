// Captures the frames of the storyboard film (launch/site/film/) from the real Shots web app in sample mode.
// Every frame is a screenshot of the app; nothing is drawn over it except the film's own tap marker.
//   EXPO_BASE_URL=/shots npm run build:web
//   serve the repo's dist/ at http://localhost:8787/shots/ (e.g. a folder with a `shots` link to dist, then python3 -m http.server 8787)
//   node launch/site/film/capture.cjs [http://localhost:8787] [out-dir]
//   then: for f in out/*.png; do convert "$f" -quality 74 -define webp:method=6 "launch/site/film/media/$(basename "${f%.png}").webp"; done; cp out/taps.json launch/site/film/media/
//   then check (check.cjs) and re-render the video (render.cjs).
// Writes <name>-light.png and <name>-dark.png per frame (390x844 at device scale 2) and taps.json:
// for each frame, where the next tap lands and the box the film zooms into, as fractions of the screen.
// Run from the repo root. Needs Playwright (preinstalled in Claude Code cloud sessions).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const BASE = (process.argv[2] || 'http://localhost:8787').replace(/\/$/, '') + '/shots';
const OUT = process.argv[3] || 'film-frames';
const W = 390, H = 844;
fs.mkdirSync(OUT, { recursive: true });
const taps = {};
const frac = (b) => b && { x: +((b.x + b.width / 2) / W).toFixed(3), y: +((b.y + b.height / 2) / H).toFixed(3) };
const box = (b) => b && { x: +(b.x / W).toFixed(3), y: +(b.y / H).toFixed(3), w: +(b.width / W).toFixed(3), h: +(b.height / H).toFixed(3) };

async function run(scheme) {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, colorScheme: scheme, reducedMotion: 'reduce' });
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(String(e)));
  const wait = (ms) => p.waitForTimeout(ms);
  const shot = async (name, tapOn, zoomOn) => {
    await wait(500);
    await p.screenshot({ path: path.join(OUT, `${name}-${scheme}.png`) });
    if (scheme === 'light') {
      const t = {};
      if (tapOn) t.tap = frac(await tapOn.boundingBox());
      if (zoomOn) t.zoom = box(await zoomOn.boundingBox());
      taps[name] = t;
    }
    console.log(scheme, name);
  };
  const click = async (loc) => { await loc.click(); };

  // Welcome, first visit (the second-device beat)
  await p.goto(BASE + '/welcome'); await wait(3500);
  const see = p.getByText('See it work').first();
  await shot('welcome', see);
  await click(see); await wait(3000);
  await shot('today', null);

  // Ask: the pottery starter question, then its answer with the source screenshot
  await p.goto(BASE + '/ask'); await wait(3000);
  const q = p.getByText('When does the pottery sign-up close?').first();
  await shot('ask', q);
  await click(q); await wait(3000);
  const ans = p.getByText('Pottery class sign-up closes Fri, Nov 20.').first();
  await ans.scrollIntoViewIfNeeded();
  // zoom box: from the answer line down to the Add to Calendar button under the source card
  const a = await ans.boundingBox();
  const cal = await p.getByRole('button', { name: /^Add to Calendar/ }).first().boundingBox().catch(() => null);
  await wait(300);
  await shot('ask-answer', null, null);
  if (scheme === 'light' && a) {
    const bottom = cal ? cal.y + cal.height : a.y + 360;
    taps['ask-answer'].zoom = box({ x: 0, y: Math.max(0, a.y - 12), width: W, height: Math.min(H, bottom + 12) - Math.max(0, a.y - 12) });
  }

  // Rooms, then Murmur's room (Chats)
  await p.goto(BASE + '/rooms'); await wait(3000);
  const chats = p.getByText('Chats', { exact: true }).first();
  await p.mouse.move(195, 500); await p.mouse.wheel(0, 520); await wait(900);
  await shot('rooms-more', null);
  await p.mouse.wheel(0, -2000); await wait(900);
  await shot('rooms', chats);
  await click(chats); await wait(2500);
  await shot('room-chats', null);
  await p.mouse.move(195, 500); await p.mouse.wheel(0, 420); await wait(900);
  await shot('room-chats-more', null);

  // Today with Tock's card, then the calendar sheet and the sample note
  await p.goto(BASE + '/today'); await wait(3000);
  const addCal = p.getByRole('button', { name: /^Add to Calendar/ }).first();
  await shot('today-top', addCal);
  await click(addCal); await wait(1500);
  const calApp = p.getByText('Calendar app', { exact: true }).first();
  await shot('calendar-sheet', calApp);
  await click(calApp); await wait(1500);
  await shot('calendar-sample', null);

  // Choose screenshots page (real mode's front door; shown as a page only, nothing is uploaded)
  // Shown from the sample session's own route; the page itself says what happens to the screenshots.
  await p.goto(BASE + '/bring'); await wait(3000);
  await shot('bring', null);

  // The scripted pizza sample
  await p.goto(BASE + '/today'); await wait(3000);
  const seeReply = p.getByText('See reply').first();
  await seeReply.scrollIntoViewIfNeeded(); await wait(400);
  await shot('today-mom', seeReply);
  await click(seeReply); await wait(2500);
  const review = p.getByText('Review text to Mom').last();
  await shot('pizza-draft', review);
  await click(review); await wait(2500);
  const confirm = p.getByRole('button', { name: /^(Reply to Mom|Show the sample reply)$/ }).last();
  await shot('pizza-confirm', confirm);
  await click(confirm); await wait(900);
  await shot('pizza-sent', null);
  await wait(3500);
  const preview = p.getByText('Preview the order').last();
  await preview.scrollIntoViewIfNeeded().catch(() => {}); await wait(400);
  await shot('pizza-order', preview);
  await click(preview); await wait(5500);
  await shot('pizza-placed', null);

  if (errors.length) console.log(scheme, 'page errors:', errors);
  await b.close();
}

(async () => {
  await run('light');
  await run('dark');
  fs.writeFileSync(path.join(OUT, 'taps.json'), JSON.stringify(taps, null, 1) + '\n');
  console.log('done', OUT);
})();
