// Headless walk of sample mode at iPhone size (390x844). For every screen below it lists every visible control
// (buttons, links, tabs, radios, switches), then for each one opens the screen fresh, taps it and checks that
// something happened: the address changed, the page changed (text, pressed/checked/expanded state, focus), or it
// handed off (a new window, a download, a dialog, the share sheet or clipboard, an sms:/mailto:/calendar link).
// It fails on any console error or page error, and on any control that does nothing ("dead button").
// Usage: npm run build:web, then  node e2e/sample-walk.cjs  (serves dist/ under /shots itself), or
//        node e2e/sample-walk.cjs http://localhost:4173/shots  against a server you started.
// Options: E2E_ONLY=/today,/ask to walk some screens; E2E_VERBOSE=1 to print every control.
// Needs Playwright with Chromium (preinstalled in the cloud sandbox; locally `npx playwright install chromium`).
const { chromium } = require("playwright");
const { serve } = require("./serve.cjs");

const SCREENS = [
  "/today?sample=1",
  "/rooms?sample=1",
  "/room/deadlines?sample=1",
  "/room/chats?sample=1",
  "/room/money?sample=1",
  "/room/ideas?sample=1",
  "/room/unsorted?sample=1",
  "/room/all?sample=1",
  "/shot/demo-01?sample=1",
  "/shot/demo-07?sample=1",
  "/shot/demo-15?sample=1",
  "/shot/demo-22?sample=1",
  "/remind/demo-01?sample=1",
  "/act/mom-pizza?sample=1",
  "/act/flight-status?sample=1",
  "/act/flight-eu261?sample=1",
  "/act/bill-willow-grid?sample=1",
  "/act/concert-calendar?sample=1",
  "/ask?sample=1",
  "/settings?sample=1",
  "/privacy?sample=1",
  "/about?sample=1",
  "/welcome",
  "/nonsense",
];

// Errors that are not the app's fault: the real backend can't be reached from a test box, and the not-found page
// is served with HTTP 404 on purpose.
const IGNORED_CONSOLE = [/WebSocket/, /convex\.cloud/];
const AFTER_TAP_NEVER = [/isn't in these sample screenshots/, /Couldn't reach Shots/, /Something went wrong/i, /\bPay now\b/, /Reminder set/, /never leaves your phone/i];
const CONTROLS ='button, a[href], [role="button"], [role="link"], [role="tab"], [role="radio"], [role="switch"], [role="checkbox"], [role="menuitem"], input[type="checkbox"]';
const SETTLE_MS = Number(process.env.E2E_SETTLE_MS || 1800);
const AFTER_CLICK_MS = Number(process.env.E2E_AFTER_MS || 900);

// Records hand-offs the page makes so a tap that leaves the app still counts as working, and stops it from really
// leaving (an external link or a new window would end the walk).
const INSTRUMENT = () => {
  const ev = (window.__e2e = []);
  const note = (what) => ev.push(what);
  window.open = (url) => (note(`open ${url}`), null);
  try {
    if (navigator.clipboard) navigator.clipboard.writeText = async (t) => note(`clipboard ${String(t).slice(0, 30)}`);
  } catch {}
  try {
    Object.defineProperty(navigator, "share", { configurable: true, value: async (d) => note(`share ${JSON.stringify(d).slice(0, 40)}`) });
    Object.defineProperty(navigator, "canShare", { configurable: true, value: () => true });
  } catch {}
  const createObjectURL = URL.createObjectURL.bind(URL);
  URL.createObjectURL = (b) => (note("blob"), createObjectURL(b));
  document.addEventListener(
    "click",
    (e) => {
      const a = e.target instanceof Element ? e.target.closest("a[href]") : null;
      if (!a) return;
      const href = a.getAttribute("href") || "";
      if (a.hasAttribute("download") || /^(sms|mailto|tel|blob|data):/i.test(href) || (/^https?:/i.test(href) && new URL(href, location.href).origin !== location.origin)) {
        note(`link ${href.slice(0, 40)}`);
        if (!/^blob:|^data:/i.test(href) && !a.hasAttribute("download")) e.preventDefault();
      }
    },
    true,
  );
};

// What a person would notice changed: address, visible text, control states, where focus is, open dialogs.
const SIGNATURE = () => {
  const states = [...document.querySelectorAll("[aria-pressed],[aria-checked],[aria-expanded],[aria-selected]")]
    .map((e) => ["aria-pressed", "aria-checked", "aria-expanded", "aria-selected"].map((a) => e.getAttribute(a)).join(""))
    .join("|");
  const a = document.activeElement;
  const focus = a && a !== document.body ? `${a.tagName}:${a.getAttribute("aria-label") || (a.textContent || "").slice(0, 30)}` : "";
  const inputs = [...document.querySelectorAll("input,textarea")].map((i) => i.value).join("|");
  return [location.href, document.body.innerText, states, focus, inputs, document.querySelectorAll('[role="dialog"]').length].join("\u0001");
};

// Lists the visible, enabled controls outside inert or hidden screens and tags each with data-e2e="<index>".
const LIST = (sel) => {
  const out = [];
  for (const el of document.querySelectorAll(sel)) {
    if (el.closest('[inert], [aria-hidden="true"]')) continue;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    if (r.width < 2 || r.height < 2 || cs.visibility === "hidden" || cs.display === "none" || Number(cs.opacity) === 0) continue;
    const disabled = el.disabled || el.getAttribute("aria-disabled") === "true";
    const label = (el.getAttribute("aria-label") || el.innerText || el.getAttribute("title") || "").replace(/\s+/g, " ").trim().slice(0, 50);
    const current = el.getAttribute("aria-selected") === "true" || el.getAttribute("aria-current") === "page" || (el.tagName === "A" && new URL(el.href, location.href).pathname === location.pathname);
    el.setAttribute("data-e2e", String(out.length));
    out.push({ label, disabled, current });
  }
  return out;
};

async function openScreen(browser, base, route, errors) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: "block" });
  const page = await ctx.newPage();
  await page.addInitScript(INSTRUMENT);
  const expected404 = route === "/nonsense" ? /status of 404/ : /$^/;
  page.on("pageerror", (e) => errors.push(`page error: ${String(e).slice(0, 200)}`));
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const t = m.text();
    if (IGNORED_CONSOLE.some((r) => r.test(t)) || expected404.test(t)) return;
    errors.push(`console error: ${t.slice(0, 200)}`);
  });
  page.on("dialog", (d) => {
    page.__e2eDialog = d.message().slice(0, 60);
    d.dismiss().catch(() => {});
  });
  await page.goto(base + route, { waitUntil: "load" });
  await page.waitForTimeout(SETTLE_MS);
  return { ctx, page };
}

async function walk(base) {
  const browser = await chromium.launch();
  const failures = [];
  let tapped = 0;
  const only = process.env.E2E_ONLY ? process.env.E2E_ONLY.split(",") : null;
  for (const route of SCREENS.filter((r) => !only || only.some((o) => r.startsWith(o)))) {
    const errors = [];
    const first = await openScreen(browser, base, route, errors);
    const controls = await first.page.evaluate(LIST, CONTROLS);
    await first.ctx.close();
    if (controls.length === 0 && route !== "/nonsense") failures.push(`${route}: no controls at all`);
    for (let i = 0; i < controls.length; i++) {
      const c = controls[i];
      if (c.disabled || c.current) {
        if (process.env.E2E_VERBOSE) console.log(`  ${route} #${i} "${c.label}" skipped (${c.disabled ? "disabled" : "current"})`);
        continue;
      }
      const { ctx, page } = await openScreen(browser, base, route, errors);
      try {
        const now = await page.evaluate(LIST, CONTROLS);
        if (!now[i] || now[i].label !== c.label) {
          failures.push(`${route}: control #${i} "${c.label}" not there on a fresh open (screen differs between opens)`);
          continue;
        }
        const before = await page.evaluate(SIGNATURE);
        const pages = ctx.pages().length;
        let download = false;
        page.on("download", () => (download = true));
        await page.locator(`[data-e2e="${i}"]`).click({ timeout: 4000 });
        await page.waitForTimeout(AFTER_CLICK_MS);
        tapped++;
        const handoffs = await page.evaluate(() => window.__e2e || []).catch(() => ["navigated"]);
        const after = await page.evaluate(SIGNATURE).catch(() => "navigated");
        const alive = after !== before || handoffs.length > 0 || download || ctx.pages().length > pages || page.__e2eDialog;
        if (process.env.E2E_VERBOSE) console.log(`  ${route} #${i} "${c.label}" ${alive ? "ok" : "DEAD"} ${handoffs.join(", ")}${page.__e2eDialog ? " dialog: " + page.__e2eDialog : ""}`);
        if (!alive) failures.push(`${route}: dead control #${i} "${c.label}" (tapping it changes nothing)`);
        // A tap in the sample must never end on an error or a sample question with no answer.
        const body = await page.locator("body").innerText().catch(() => "");
        for (const bad of AFTER_TAP_NEVER) if (bad.test(body)) failures.push(`${route}: tapping #${i} "${c.label}" shows ${bad}`);
      } catch (e) {
        failures.push(`${route}: control #${i} "${c.label}" could not be tapped: ${String(e.message || e).split("\n")[0].slice(0, 160)}`);
      } finally {
        await ctx.close();
      }
    }
    for (const e of [...new Set(errors)]) failures.push(`${route}: ${e}`);
    console.log(`${route}: ${controls.length} controls, ${new Set(errors).size} errors`);
  }
  await browser.close();
  return { failures, tapped };
}

if (require.main === module) {
  (async () => {
    let server = null;
    let base = process.argv[2];
    if (!base) {
      server = await serve({ port: Number(process.env.E2E_PORT || 4173) });
      base = `http://localhost:${process.env.E2E_PORT || 4173}/shots`;
    }
    const { failures, tapped } = await walk(base.replace(/\/+$/, ""));
    if (server) server.close();
    if (failures.length) {
      console.error(`\n${failures.length} problem(s):\n` + failures.join("\n"));
      process.exit(1);
    }
    console.log(`\nsample walk ok: ${SCREENS.length} screens, ${tapped} controls tapped, no dead controls, no console errors`);
  })();
}
module.exports = { walk, SCREENS };
