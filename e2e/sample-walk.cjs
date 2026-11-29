// Headless walk of sample mode at iPhone size (390x844). For every screen below it lists every visible control
// (buttons, links, tabs, radios, switches), then for each one opens the screen fresh, taps it and checks that
// something happened: the address changed, the page changed (text, pressed/checked/expanded state, focus), or it
// handed off (a new window, a download, a dialog, the share sheet or clipboard, an sms:/mailto:/calendar link).
// It fails on any console error or page error, and on any control that does nothing ("dead button").
// Usage: npm run build:web, then  node e2e/sample-walk.cjs  (serves dist/ under /shots itself), or
//        node e2e/sample-walk.cjs http://localhost:4173/shots  against a server you started.
// Options: E2E_ONLY=/today,/ask to walk some screens; E2E_VERBOSE=1 to print every control; E2E_DEPTH=1 for the
// top level only (default 3: also every control a tap reveals, two levels down, on the same screen, such as a sheet or the next step).
// E2E_VIEWPORT=1280x800 and E2E_COLOR=dark walk another size or the dark theme (default 390x844, light, touch below 700 px).
// E2E_SELFTEST=1 adds a button that does nothing to every screen, and the walk must report it.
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
  "/bring?sample=1",
  "/recover",
  "/nonsense",
];
// Screens off the main paths, walked with E2E_EXTRA=1 (not every one is reachable in the web build).
// /keeper/<id> has no link on the web and no pre-rendered page, so it is served by 404.html (one expected 404 in the console).
const EXTRA = ["/import?sample=1", "/keepers?sample=1", "/you?sample=1", "/notes?sample=1", "/activity?sample=1", "/keeper/tock?sample=1", "/notifications?sample=1", "/upgrade?sample=1"];

// Errors that are not the app's fault: the real backend can't be reached from a test box, and the not-found page
// is served with HTTP 404 on purpose.
const IGNORED_CONSOLE = [/WebSocket/, /convex\.cloud/];
const AFTER_TAP_NEVER = [/isn't in these sample screenshots/, /Couldn't reach Shots/, /Something went wrong/i, /\bPay now\b/, /Reminder set/, /never leaves your phone/i];
const CONTROLS ='button, a[href], [role="button"], [role="link"], [role="tab"], [role="radio"], [role="switch"], [role="checkbox"], [role="menuitem"], input[type="checkbox"]';
const [vw, vh] = (process.env.E2E_VIEWPORT || "390x844").split("x").map(Number);
const VIEWPORT = { width: vw || 390, height: vh || 844 };
const COLOR = process.env.E2E_COLOR === "dark" ? "dark" : "light";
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
  // An animation inside the tapped control (Reanimated writes styles straight to the DOM on the web).
  new MutationObserver((ms) => {
    if (ms.some((m) => m.target instanceof Element && m.target.closest("[data-e2e-tapped]"))) window.__e2eAnimated = true;
  }).observe(document, { subtree: true, attributes: true, attributeFilter: ["style", "transform"] });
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
  // Focus landing on the control that was tapped is just the tap itself, not something happening.
  const tappedSelf = a && a.closest && a.closest("[data-e2e-tapped]");
  const focus = a && a !== document.body && !tappedSelf ? `${a.tagName}:${a.getAttribute("aria-label") || (a.textContent || "").slice(0, 30)}` : "";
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
    // The current tab, the link to this page and an already chosen radio do nothing when tapped, on purpose.
    const current = el.getAttribute("aria-selected") === "true" || (el.getAttribute("role") === "radio" && el.getAttribute("aria-checked") === "true") || el.getAttribute("aria-current") === "page" || (el.tagName === "A" && new URL(el.href, location.href).pathname === location.pathname);
    el.setAttribute("data-e2e", String(out.length));
    out.push({ label, disabled, current });
  }
  return out;
};

async function openScreen(browser, base, route, errors) {
  const ctx = await browser.newContext({ viewport: VIEWPORT, hasTouch: VIEWPORT.width < 700, colorScheme: COLOR, serviceWorkers: "block" });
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
  if (SELFTEST) await page.evaluate(() => document.querySelector("main, #root, body").appendChild(Object.assign(document.createElement("button"), { textContent: "e2e selftest: does nothing" })));
  return { ctx, page };
}

// Opens the screen fresh and taps the controls in `path` one after another ({ i, label } each, as listed after the
// tap before it). Checks the last tap did something. Returns the controls listed after it when the address didn't
// change (a sheet, a menu or the next step of a flow opened), so the walk can go one level deeper.
async function tapPath(browser, base, route, path, errors, failures, warnings) {
  const { ctx, page } = await openScreen(browser, base, route, errors);
  const name = path.map((p) => `"${p.label}"`).join(" > ");
  try {
    let listed = await page.evaluate(LIST, CONTROLS);
    for (let k = 0; k < path.length; k++) {
      const { i, label } = path[k];
      if (!listed[i] || listed[i].label !== label) {
        failures.push(`${route}: ${name}: "${label}" not there on a fresh open (screen differs between opens)`);
        return null;
      }
      const last = k === path.length - 1;
      const startPath = new URL(page.url()).pathname;
      const pages = ctx.pages().length;
      let download = false;
      page.on("download", () => (download = true));
      page.on("filechooser", () => (download = true)); // "Choose screenshots" opens the file picker: a hand-off too
      await page.evaluate((n) => {
        window.__e2e.length = 0;
        window.__e2eAnimated = false;
        document.querySelectorAll("[data-e2e-tapped]").forEach((e) => e.removeAttribute("data-e2e-tapped"));
        document.querySelector(`[data-e2e="${n}"]`)?.setAttribute("data-e2e-tapped", "");
      }, i).catch(() => {});
      const before = await page.evaluate(SIGNATURE);
      page.__e2eDialog = null;
      await page.locator(`[data-e2e="${i}"]`).click({ timeout: 4000 });
      await page.waitForTimeout(AFTER_CLICK_MS);
      const handoffs = await page.evaluate(() => window.__e2e || []).catch(() => ["navigated"]);
      const after = await page.evaluate(SIGNATURE).catch(() => "navigated");
      if (!last) {
        listed = await page.evaluate(LIST, CONTROLS);
        continue;
      }
      const alive = after !== before || handoffs.length > 0 || download || ctx.pages().length > pages || page.__e2eDialog;
      const animated = !alive && (await page.evaluate(() => window.__e2eAnimated).catch(() => false));
      if (animated) {
        // Not dead, but all it does is move: worth a look (a screen reader hears a button that does nothing it can hear).
        warnings.push(`${route}: ${name} only plays an animation`);
        return null;
      }
      if (process.env.E2E_VERBOSE) console.log(`  ${route} ${name} ${alive ? "ok" : "DEAD"} ${handoffs.join(", ")}${page.__e2eDialog ? " dialog: " + page.__e2eDialog : ""}`);
      if (!alive) failures.push(`${route}: dead control ${name} (tapping it changes nothing)`);
      // A tap in the sample must never end on an error or a sample question with no answer.
      const body = await page.locator("body").innerText().catch(() => "");
      for (const bad of AFTER_TAP_NEVER) if (bad.test(body)) failures.push(`${route}: tapping ${name} shows ${bad}`);
      const samePage = after !== "navigated" && new URL(page.url()).pathname === startPath && handoffs.length === 0;
      return samePage ? await page.evaluate(LIST, CONTROLS) : null;
    }
  } catch (e) {
    failures.push(`${route}: ${name} could not be tapped: ${String(e.message || e).split("\n")[0].slice(0, 160)}`);
    return null;
  } finally {
    await ctx.close();
  }
  return null;
}

const SELFTEST = !!process.env.E2E_SELFTEST;
const DEPTH = Number(process.env.E2E_DEPTH || 3);
const MAX_CHILDREN = 12;

async function walk(base) {
  const browser = await chromium.launch();
  const failures = [];
  const warnings = [];
  let tapped = 0;
  let screens = 0;
  const only = process.env.E2E_ONLY ? process.env.E2E_ONLY.split(",") : null;
  for (const route of (process.env.E2E_EXTRA ? EXTRA : SCREENS).filter((r) => !only || only.some((o) => r.startsWith(o)))) {
    const errors = [];
    screens++;
    const first = await openScreen(browser, base, route, errors);
    const controls = await first.page.evaluate(LIST, CONTROLS);
    await first.ctx.close();
    if (controls.length === 0 && route !== "/nonsense") failures.push(`${route}: no controls at all`);
    // Breadth first: every control on the screen, then the controls each tap revealed on the same screen.
    const queue = [{ path: [], shown: controls }];
    let count = 0;
    while (queue.length) {
      const { path, shown } = queue.shift();
      const parentLabels = new Set(path.length ? path.at(-1).parentLabels : []);
      const fresh = shown.map((c, i) => ({ ...c, i })).filter((c) => !c.disabled && !c.current && !parentLabels.has(c.label));
      for (const c of path.length ? fresh.slice(0, MAX_CHILDREN) : fresh) {
        const step = { i: c.i, label: c.label, parentLabels: shown.map((x) => x.label) };
        const next = await tapPath(browser, base, route, [...path, step], errors, failures, warnings);
        tapped++;
        count++;
        if (next && path.length + 1 < DEPTH) queue.push({ path: [...path, step], shown: next });
      }
    }
    for (const e of [...new Set(errors)]) failures.push(`${route}: ${e}`);
    console.log(`${route}: ${controls.length} controls, ${count} taps, ${new Set(errors).size} errors`);
  }
  await browser.close();
  return { failures, warnings, tapped, screens };
}

if (require.main === module) {
  (async () => {
    let server = null;
    let base = process.argv[2];
    if (!base) {
      server = await serve({ port: Number(process.env.E2E_PORT || 4173) });
      base = `http://localhost:${process.env.E2E_PORT || 4173}/shots`;
    }
    const { failures, warnings, tapped, screens } = await walk(base.replace(/\/+$/, ""));
    if (server) server.close();
    if (warnings.length) console.log(`\n${warnings.length} warning(s):\n` + warnings.join("\n"));
    if (SELFTEST) {
      const caught = failures.filter((f) => /dead control .*e2e selftest/.test(f)).length;
      const other = failures.filter((f) => !/e2e selftest/.test(f));
      console.log(`selftest: the planted dead button was reported ${caught} time(s); ${other.length} other problem(s)`);
      process.exit(caught > 0 ? 0 : 1);
    }
    if (failures.length) {
      console.error(`\n${failures.length} problem(s):\n` + failures.join("\n"));
      process.exit(1);
    }
    console.log(`\nsample walk ok: ${screens} screens, ${tapped} controls tapped, no dead controls, no console errors`);
  })();
}
module.exports = { walk, SCREENS };
