// Dry run of launch/DEMO.md's sample-mode beats against the web app: every on-screen string the scripts quote,
// in the order the scripts use them. Needs Playwright (preinstalled in Claude Code cloud sessions; else npx playwright install chromium).
//   node launch/tools/dryrun.js                         # the live site, https://www.rding.dev
//   node launch/tools/dryrun.js http://localhost:8787   # a local build served at /shots
// Prints ok/MISS per string, the HTTP status of each deep link, and any sms:/mailto:/tel: request (there must be none).
// Exits 1 if anything is missing, so "all ok" means the scripts can be performed as written.
const { chromium } = require('playwright');
const BASE = (process.argv[2] || 'https://www.rding.dev').replace(/\/$/, '');
let missing = 0;
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
  const reqs = []; p.on('request', r => { const u = r.url(); if (/^(sms|mailto|tel):/.test(u)) reqs.push(u); });
  const body = async () => (await p.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ');
  // a click that can't find its target is a miss, not a crash, so the run always ends with the full list
  const act = async (fn) => { try { await fn(); } catch (e) { missing++; console.log('MISS', 'step |', String(e.message).split('\n')[0]); } };
  const check = async (beat, strings) => { const t = await body(); for (const s of strings) { const hit = t.includes(s) || (await p.locator('textarea, input').evaluateAll((els, s) => els.some(e => e.value.includes(s)), s)); if (!hit) missing++; console.log(hit ? 'ok  ' : 'MISS', beat, '|', s); } };
  // deep links (the gate in DEMO.md): each must return 200
  for (const path of ['/shots/', '/shots/today', '/shots/ask', '/shots/rooms', '/shots/welcome', '/shots/launch/', '/shots/launch/deck/']) {
    const r = await p.request.get(BASE + path); if (r.status() !== 200) missing++; console.log(r.status() === 200 ? 'ok  ' : 'MISS', 'link', '|', path, r.status());
  }
  // 0:45 second device: root -> welcome -> See it work -> Today
  await p.goto(BASE + '/shots/welcome'); await p.waitForTimeout(3000);
  await check('0:45 welcome', ['See it work']);
  await act(async () => { await p.getByText('See it work').first().click(); await p.waitForTimeout(2500); });
  await check('0:45 lands on Today', ['Sample screenshots', '3 for today']);
  // 0:27 Today
  await check('0:27 Today', ['Pottery night', 'Add to Calendar', 'The event goes on the real date. Calendar app alerts you Thu 9:00 AM, the day before it closes.', 'I already signed up', 'Ready for you']);
  // calendar sheet in sample
  await act(async () => { await p.getByRole('button', { name: /^Add to Calendar/ }).first().click(); await p.waitForTimeout(1200); });
  await check('calendar sheet', ['Where should it go?', 'Calendar app', 'Google Calendar']);
  await act(async () => { await p.getByText('Calendar app', { exact: true }).first().click(); await p.waitForTimeout(1200); });
  await check('calendar sample', ['This is a sample, so nothing was added.']);
  // 0:03 Ask
  await p.goto(BASE + '/shots/ask'); await p.waitForTimeout(2500);
  await act(async () => { await p.getByText('When does the pottery sign-up close?').first().click(); await p.waitForTimeout(2500); });
  await check('0:03 Ask', ['Pottery class sign-up closes Fri, Nov 20.', 'Pottery night', 'Add to Calendar']);
  // 0:16 Rooms
  await p.goto(BASE + '/shots/rooms'); await p.waitForTimeout(2500);
  await check('0:16 Rooms', ['Deadlines', 'Tock', 'Chats', 'Murmur', 'Money', 'Penny Pocket', 'Ideas', 'Mote']);
  await act(async () => { await p.getByText('Chats', { exact: true }).first().click(); await p.waitForTimeout(2000); });
  await check('0:16 Chats room', ['Murmur']);
  // 1:05 pizza
  await p.goto(BASE + '/shots/today'); await p.waitForTimeout(2500);
  await act(async () => { await p.getByText('See reply').first().click(); await p.waitForTimeout(2000); });
  await check('1:05 draft', ['Review text to Mom', 'Which pizza do you want? Pepperoni again?']);
  await act(async () => { await p.getByText('Review text to Mom').last().click(); await p.waitForTimeout(2000); });
  await check('1:05 confirm', ['Reply to Mom?', 'Show the sample reply']);
  await act(async () => { await p.getByRole('button', { name: 'Show the sample reply', exact: true }).last().click(); await p.waitForTimeout(800); });
  await check('1:05 sent note', ['Sample: Messages would open with this reply for Mom. Nothing was sent.']);
  await p.waitForTimeout(3500);
  await check('1:05 order', ['Sample reply: a large pepperoni.', 'Pepperoni, large', "Tony's Pizza Napoletana", 'Preview the order · $24.75']);
  await act(async () => { await p.getByText('Preview the order').last().click(); await p.waitForTimeout(5500); });
  await check('1:05 placed', ['Sample order. Nothing was ordered or paid.']);
  if (reqs.length) missing++;
  console.log('sms/mailto/tel requests:', reqs.length ? reqs : 'none');
  console.log(missing ? missing + ' problem(s): do not perform the scripts as written' : 'all ok');
  await b.close(); process.exit(missing ? 1 : 0);
})();
