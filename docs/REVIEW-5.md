# REVIEW-5: correctness review of 041f287..HEAD (src, convex, scripts, public)

Scope: `git diff 041f287..HEAD -- src convex scripts public`. This review was read-only. `npm run typecheck` is clean and
`npm test` passes (86 files, 731 tests). This file lists real bugs only.

Checked and found fine:
- **sw.js install:** both `.catch(() => undefined)` steps swallow a failed `addAll` or `cache.add(BASE + "/")` (offline, or a 404 on a host without the base), so install never fails and `skipWaiting` still runs.
- **sw.js navigation:** while online, a page always comes from the network (the HTTP cache aside, as before). A cached page is served only when `fetch` rejects. Non-2xx responses (the 404.html route) are returned and not cached. A navigation's opaque redirect (`/shots` to `/shots/`) passes through.
- **sw.js scope:** only `mode === "navigate"` requests can get cached HTML, so no script, font or image request can. When nothing is cached, `Response.error()` gives the browser's own offline page, the same as having no worker.
- **sw.js activate:** the cleanup is unchanged and still drops old `/_expo/static/js/` entries.
- **web-postbuild:** in `output: "single"`, React mounts with createRoot, so the loading screen in `#root` is replaced and causes no hydration mismatch. Precache: 57 URLs, 9 of them `.ttf`. They are base-prefixed and match the font URLs in the bundle exactly.
- **SampleBanner:** the hook is called before the early return, so hook order is stable. The effect returns at once outside sample mode and on iOS, where `SAMPLE_MODE` is the constant `false`. The `cancelled` flag guards both timers and the `once` listener. It is mounted once, in the root layout. Images are hashed `/assets/` URLs, so the worker keeps them.
- **endOtherSessions:** it keeps the current session (`getAuthSessionId`). The second delete of `recoveryCodes` in `startDeleteEverything` is a harmless no-op. A throw rolls back both parts.
- **Signup cap:** `upsertUserAndAccount` (@convex-dev/auth) inserts the user, runs `afterUserCreatedOrUpdated` and inserts the account in one `store` mutation. The session is created in a later call. A refusal therefore leaves no user, account or session. Recovery sign-in never calls the callback. The client reads `e.data` and shows "Shots is busy right now."
- **Sweep:** no window is longer than a day (ask, retry and album-sort are 24h; the others are a minute or an hour), so the 2-day cutoff never deletes a row that is still limiting. The self-rescheduling batch ends.
- **Refused questions:** the only consumers of `questionId` are `ask.tsx` (typed `string | null`; `synced` compares it with `_id`, and null never matches, so the refusal stays as the pending answer) and Siri, which reads only `answer`.
- **Caps:** the todos cap counts inside the mutation's read set, so concurrent adds conflict and retry. A refused global album sort rolls back the person's own hourly count.
- **act/[id].tsx:** the new `useRef` and `useEffect` come before the moved `useState`s and are unconditional, so hook order is stable. `focusScreenHeading` is a no-op on iOS. The first-step guard skips mount, where `useRouteFocus` already handles focus.
- **Copy:** no Pay, Send or Book button ("Reply to Mom" replaces "Draft reply"). No new privacy claims.

---

## High

### H1. The Android share target is broken: the new navigation branch takes the share POST
**Where:** `public/sw.js:49` (navigation branch) runs before `public/sw.js:78` (share-target handler).

**Failure:** Android's "Share → Shots" opens the app by navigating to `/shots/share-target` with a multipart POST. That request has `mode === "navigate"`, and the new branch does not check the method, so it catches the request first. It then `fetch`es the POST to the static host, which replies 405 or 404 (not `ok`). That error page goes to the screen, and the shared images are never put in `shots-share`.

Offline, the `fetch` rejects instead, so the app shell is served at `/share-target`, which shows the not-found screen. In both cases the share handler never runs.

**Fix:** add `event.request.method === "GET"` to the navigation condition, or move the share-target block above it. Add a smoke or unit check that a POST to `/share-target` gets the 303 redirect to `/bring?shared=1`.

## Med

### M1. Offline pages can point at JS chunks the worker deleted, or never cached
**Where:**
- `public/sw.js:60`: the offline fallback prefers `cache.match(url.pathname)`.
- `public/sw.js:22`: the shell is fetched with the default HTTP cache mode.
- `public/sw.js:34`: activate deletes chunks.
- `PAGE_CACHE` is never pruned or versioned.

**Failure:** `sw.js` is copied verbatim and carries no build id, so install (the precache) and activate (the cleanup) run only when the worker's source changes, not on every deploy. Two paths break offline screens:
1. **Uncached chunks.** After a deploy that leaves `sw.js` alone, a page visited online is re-cached as the new shell. The new lazy route chunks are not precached, so offline screens that were not opened under the new build fail to load.
2. **Deleted chunks.** When `sw.js` does change, activate deletes the old build's chunks. The old per-path shells stay in `PAGE_CACHE`, and the fallback prefers them, so an offline open of such a page loads deleted chunks and sticks on "Opening Shots…".

There is also a smaller race. `cache.add(BASE + "/")` can store an HTTP-cached index.html (GitHub Pages max-age=600) from the previous build, while precache.json is from the new one.

**Fix:**
- Have web-postbuild stamp a build hash into `dist/sw.js`, for example a `const BUILD = "<hash>"` line. Every deploy then reinstalls and re-precaches.
- Fetch the shell with `new Request(BASE + "/", { cache: "reload" })`.
- In activate, clear `PAGE_CACHE` except the fresh shell. Or keep a single shell key, written on every successful navigation and always served offline. Every page is the same shell, so per-path copies add nothing.

## Low

### L1. A `real:` act in sample mode says "Messages says it was sent"
**Where:** `src/app/act/[id].tsx:144` and `:105`.

**Failure:** in sample mode every confirm now yields `"done"`. For a detected act (id `real:…`), `fixture` is false, so `DonePage` shows `realEffectEnd(step, "done")`. That reads "Opened in Messages. Messages says it was sent." or, on the web, "Calendar file ready. Open it…". Nothing was opened, sent or made. `FIXTURES` builds these acts from the demo screenshots (`getDetectedAct`), and they can be opened at `/act/real:chat:25-mom-pizza-text`. Today never links to them, so this is reachable only from a typed URL. The "sent" sound also plays for every sample confirm.

**Fix:** use `SAMPLE_MODE ? (fixture ? "done" : "fallback")`, and skip `playSfx("sent")` in `SAMPLE_MODE`.

### L2. Re-running web-postbuild fails with the wrong message
**Where:** `scripts/web-postbuild.mjs:115`, which runs before the "already processed" check at `:126`.

**Failure:** on a dist that was already processed, `#root` is no longer empty, so the script throws "no empty #root to put the loading screen in". It is still safe, because nothing is written. But it hides the real cause: run `expo export` first.

**Fix:** move the `rel="manifest"` check above the `#root` check.

### L3. A spoofed x-forwarded-for still gets around the per-IP limit
**Where:** `convex/lib/http.ts:11`.

**Failure:** the new check bounds the key's size but still trusts the first XFF entry, which the client controls if the edge appends the real address. A caller can rotate valid-looking values ("1.2.3.N") to get around `upload:ip` and `siri:ip`. Each value writes a new `rateLimits` row (the sweep clears them after 2 days). The per-key limits still hold.

**Fix:** use the entry the platform adds, usually the last hop, or a platform-provided client-IP header. Confirm which one Convex sets.

### L4. Copy implies a confirm sends, and "cleared from this screen" may not hold
**Where:**
- `src/components/ask/fixtureAsk.ts:58`: "Nothing is sent until you confirm." Confirming never sends: the sample sends nothing, and a demo build opens Messages.
- `src/components/PrivacyLines.tsx:28`: "It's cleared from this screen now." Only the first pass (a few hundred rows) runs before this line shows. A large library's Rooms can still show items.

**Fix:** "A reply is drafted. Nothing is sent." and "Deleting everything. Our server is deleting it in the background."

### L5. Two smaller gaps
- **Delete everything can exceed transaction limits.** `endOtherSessions` (`convex/recovery.ts:70-80`, now called at `convex/shots.ts:236`) collects every refresh token of every other session in the same transaction as the first delete pass. Convex Auth never deletes used refresh tokens; it creates about one an hour per active device. On a long-lived account, the mutation could hit Convex's per-transaction limits, and then the delete fails as a whole.
  - Fix: delete the sessions here and their tokens in a scheduled follow-up pass.
- **The sample does not fully work offline.** The prefetch (`src/components/SampleBanner.tsx:18`) covers only `DEMO_ROWS`. The scripted flows' images (Mom's text, the NW 88 pass, the bill, the concert) and the keeper art are not fetched, so those still show blank offline.
  - Fix: add their asset URIs to the prefetch list.

## Status (16:37 PST)

H1 fixed (the navigation branch is GET only; checked: a POST share lands on /bring?shared=1). M1 fixed (web-postbuild stamps a build id into sw.js, so each deploy reinstalls the worker; pages are kept per build and older builds' pages are dropped; the shell is fetched with cache: reload). Low copy fixed ("Nothing is sent from Shots", "Shots never sends it for you", the delete line). Other Lows left as described.

## Main session follow-up (17:28 PST)

Low fixed: a detected act opened by URL in the sample ends with "Shots can't send this yet", never "Messages says it was sent". The IP-header and refresh-token Lows are lane S1's (convex/); the flow-image prefetch is fixed too (the two act-flow images, Mom's text and the late flight, are now fetched with the sample screenshots).
