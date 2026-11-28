// Web smoke test for the sample mode: opens every main screen of a built site at phone size and fails on a page
// error, a console error, a missing key line, or wording the app must never show (docs/QA-2.md, HANDOFF rules 8-9).
// Usage: build (npm run build:web), serve dist under /shots (any static server), then
//   node scripts/smoke-web.cjs http://localhost:4173/shots
// Needs Playwright with Chromium installed (npx playwright install chromium); it is not a project dependency.
const { chromium } = require("playwright");

const base = (process.argv[2] || "http://localhost:4173/shots").replace(/\/+$/, "");
// [route, text that must show]
const PAGES = [
  ["/today?sample=1", "Add to Calendar"],
  ["/rooms?sample=1", "Deadlines"],
  ["/room/money?sample=1", "Due soon"],
  ["/room/unsorted?sample=1", "You decide where"],
  ["/shot/demo-15?sample=1", "Filed in"],
  ["/remind/demo-01?sample=1", "Where should it go?"],
  ["/act/mom-pizza?sample=1", "Mom"],
  ["/ask?sample=1", "Ask about your screenshots"],
  ["/settings?sample=1", "Delete everything anytime."],
  ["/privacy?sample=1", "We don't sell your data."],
  ["/welcome", "See it work"],
  ["/nonsense", "Go to Shots"],
];
// Never on any screen: verbs Shots can't do, and privacy claims outside the three allowed lines.
const NEVER = [/\bPay now\b/, /^Send\b/m, /^Book\b/m, /never leaves your phone/i, /Reminder set/];

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const failures = [];
  for (const [route, must] of PAGES) {
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e).slice(0, 160)));
    // The not-found route is served with HTTP 404 by GitHub Pages (and any honest static server); that one isn't an error.
    const expected404 = route === "/nonsense" ? /status of 404/ : /$^/;
    page.on("console", (m) => m.type() === "error" && !/WebSocket|convex\.cloud/.test(m.text()) && !expected404.test(m.text()) && errors.push(m.text().slice(0, 160)));
    await page.goto(base + route, { waitUntil: "load" });
    await page.waitForTimeout(3500);
    const body = await page.locator("body").innerText();
    if (!body.includes(must)) failures.push(`${route}: missing "${must}"`);
    for (const bad of NEVER) if (bad.test(body)) failures.push(`${route}: shows ${bad}`);
    for (const e of errors) failures.push(`${route}: ${e}`);
    await page.close();
  }
  // Every sample Ask suggestion gets an answer, not "isn't in these sample screenshots".
  const ask = await ctx.newPage();
  await ask.goto(`${base}/ask?sample=1`);
  await ask.waitForTimeout(3500);
  const chips = (await ask.locator('[role="button"]').allInnerTexts()).filter((t) => t.trim().endsWith("?")).slice(0, 3);
  if (chips.length === 0) failures.push("ask: no suggestions shown");
  for (const q of chips) {
    await ask.goto(`${base}/ask?sample=1`);
    await ask.waitForTimeout(2500);
    await ask.getByText(q.trim(), { exact: true }).first().click();
    await ask.waitForTimeout(1500);
    if ((await ask.locator("body").innerText()).includes("isn't in these sample")) failures.push(`ask: "${q.trim()}" has no answer`);
  }
  await browser.close();
  if (failures.length) {
    console.error(failures.join("\n"));
    process.exit(1);
  }
  console.log(`smoke ok: ${PAGES.length} screens and the Ask suggestions`);
})();
