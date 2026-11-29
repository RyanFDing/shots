// Renders the storyboard film to an H.264 video (launch/site/film/media/shots-storyboard-film.mp4), in real time,
// from Chrome's screencast of the page in its clean ?video=1 layout at 1920x1080. Needs Playwright and ffmpeg.
//   serve launch/site/ (python3 -m http.server 8790 -d launch/site), then
//   node launch/site/film/render.cjs [http://localhost:8790/film/] [out.mp4] [light|dark]
const { chromium } = require('playwright');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const URL_ = process.argv[2] || 'http://localhost:8790/film/';
const OUT = process.argv[3] || 'launch/site/film/media/shots-storyboard-film.mp4';
const SCHEME = process.argv[4] || 'light';
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'film-'));
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1920, height: 1080 }, colorScheme: SCHEME })).newPage();
  await p.goto(URL_ + '?video=1&autoplay=0'); await p.waitForLoadState('networkidle'); await p.waitForTimeout(1500);
  const cdp = await p.context().newCDPSession(p);
  const frames = [];
  cdp.on('Page.screencastFrame', async (f) => {
    const file = path.join(dir, String(frames.length).padStart(5, '0') + '.jpg');
    fs.writeFileSync(file, Buffer.from(f.data, 'base64'));
    frames.push({ file, ts: f.metadata.timestamp });
    cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
  await p.waitForTimeout(500);
  await p.keyboard.press('k'); // play
  const t0 = Date.now();
  await p.waitForFunction(() => document.getElementById('time').textContent.startsWith('1:30'), null, { timeout: 120000, polling: 250 });
  await p.waitForTimeout(1500); // hold the end card
  const stopTs = Date.now() / 1000; // screencast frame timestamps are seconds since the epoch
  await cdp.send('Page.stopScreencast');
  await b.close();
  console.log('frames', frames.length, 'seconds', (Date.now() - t0) / 1000);
  // concat list with each frame's real duration, so the video keeps the film's timing
  let list = '';
  for (let i = 0; i < frames.length; i++) {
    const d = (i + 1 < frames.length ? frames[i + 1].ts : stopTs) - frames[i].ts; // static stretches send no frames, so the last one lasts until the stop
    list += `file '${frames[i].file}'\nduration ${Math.max(0.001, d).toFixed(4)}\n`;
  }
  list += `file '${frames[frames.length - 1].file}'\n`;
  fs.writeFileSync(path.join(dir, 'list.txt'), list);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'),
    '-vf', 'fps=30,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '26', '-tune', 'stillimage', '-movflags', '+faststart', OUT], { stdio: 'inherit' });
  fs.rmSync(dir, { recursive: true, force: true });
  console.log('wrote', OUT);
})();
