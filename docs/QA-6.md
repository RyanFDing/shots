# QA pass 6 (app session): offline, slow network and error states

Build under test: `http://localhost:4173/shots/` (backend `unreachable-test-123.convex.cloud`, so real mode can never reach the server).
Method: Playwright (Chromium) at 390x844, iPhone UA, DPR 2. Scripts and screenshots are in `/tmp/claude-0/qa5/`.
Slow 3G = CDP `Network.emulateNetworkConditions` latency 400 ms, 50 000 B/s down and up. No repo file was edited.
No uncaught page errors or unhandled rejections were seen in any run. The only console errors were failed WebSocket connections to the unreachable backend (real mode) and failed image loads while offline (see Minor 1).

## Major

### M1. Slow first load shows a completely blank screen, with no loading indicator, until the whole bundle arrives
- Steps: throttle to Slow 3G, open `/welcome`, `/today?sample=1` or `/ask?sample=1` with a cold cache.
- Happened: the page is the cream background only (`#root` is empty, `innerText` is empty) for about 63 s on all three routes. There is no splash, spinner, wordmark or "loading" text in the HTML. Frames at 2, 6, 12 and 20 s are all blank.
- Expected: some visible sign of life in the static HTML (wordmark or spinner) before JavaScript arrives, so a slow visitor doesn't think the page is broken and leave.
- Why: the entry chunk is 1.1 MB and `__common` is 1.9 MB (about 3.1 MB of JS with the rest). `localhost:4173` serves it uncompressed (no `content-encoding`). Gzipped, the JS is about 0.9 MB, so on the real host the blank period would be about 18 s. It is still blank for all of it.
- Screenshots: `/tmp/claude-0/qa5/s1-welcome-6s.png`, `s1-welcome-12s.png`, `s1-today-20s.png`, `s1-ask-20s.png`

### M2. Reloading or launching offline fails with the browser's error page, even after a visit with the service worker active
- Steps: open `/welcome` (service worker installs, all 48 chunks cached in `shots-static-v1`, page is controlled), reload once, then go offline and open `/welcome`, `/today?sample=1` or `/`.
- Happened: `net::ERR_INTERNET_DISCONNECTED`, the Chrome offline dinosaur page. The HTML is never cached; `public/sw.js` only caches `/_expo/static/` and `/assets/`, and its header says the page "always comes from the network".
- Expected (per the brief): the page loads from cache on the second visit. In-app navigation offline does work (see "checked and fine"), but a reload, a re-launch from the home screen, or opening the app in a tunnel does not. For an installed web app (manifest, `apple-mobile-web-app-capable`) that is a dead end.
- Suggestion: cache the route HTML with a network-first, cache-fallback strategy. That keeps the "new deploy is never hidden" goal.
- Screenshot: `/tmp/claude-0/qa5/s5-offline-_welcome.png`

## Minor

### m1. Sample mode offline: screenshots you haven't looked at yet are blank white boxes
- Steps: load `/today?sample=1`, wait for the service worker to cache, go offline, tap Ask, "What's due this week?".
- Happened: the Energy bill and Lantern Build source cards (and Unsorted or Recently filed thumbs not yet seen) show empty rounded boxes. Fetching the 26 demo PNGs offline: 24 failed and only the ones already viewed (01, 25, 27) succeeded. The demo images are not in `precache.json`; they are cached only after first view. The 4 console errors are these failed image loads.
- Expected: "sample mode needs no network" holds for text, but the images are the point of the product. Precache the roughly 3 MB of demo PNGs (or at least the thumbnails), or show a neutral placeholder.
- Screenshot: `/tmp/claude-0/qa5/s2d-ask.png`

### m2. "Try again" on the "Can't reach Shots." screen gives no feedback for about 12 s
- Steps: real mode, `/bring`, choose a PNG, "Read 1 screenshot", wait for the error (about 12 s), tap "Try again".
- Happened: the screen stays exactly the same (title, body, button). Polling every 50 ms for 20 s saw no change, no "Getting things ready…" and no button state. The WebSocket retry fires about 3 s later and the next failure is silent. A user will tap repeatedly and think the button is dead.
- Expected: show the loading view or a busy button label while retrying, and confirm that it failed again.
- Screenshots: `/tmp/claude-0/qa5/s3-read-12s.png`, `s3c-0.png`

### m3. A returning user on `/today` is told "Nothing you chose was sent."
- Steps: set `localStorage['psst.importStarted']='1'` (a browser that has used Shots before), open `/today` with the server unreachable.
- Happened: "Getting things ready…" for about 12 s, then "Can't reach Shots. Check your connection, then try again. Nothing you chose was sent." The user chose nothing in this session. The sentence is appended on every web failure (`src/app/_layout.tsx`). "Look around with sample screenshots" is also offered, and it is not obvious whether it hides the user's real library.
- Expected: only claim "nothing was sent" in the import flow. For a returning user say something like "Your screenshots are safe; we can't reach Shots right now."
- Screenshot: `/tmp/claude-0/qa5/s4-today-24.png` (the last file written in that run; the error state is the final frame)

### m4. Choosing files while offline or unreachable: "Reading your screenshots." appears for about 10 s before the failure
- Steps: `/bring` (offline or backend unreachable), choose 2 PNGs, "Read 2 screenshots".
- Happened: `/import` shows the heading "Reading your screenshots." with skeleton rows and "Keep this page open until they're all uploaded" for 8 to 12 s. Then it silently navigates to `/shots/` with the error screen. Nothing is uploading during that time, so the copy is a little dishonest. The chosen files are dropped; after the error the user must go back to `/bring` and pick again. The error screen is also visually off-brand (system font, blue button) next to the rest of the app.
- Honest parts: the final message ("Can't reach Shots. … Nothing you chose was sent.") is accurate. It offers "Try again" and "Look around with sample screenshots", and the sample link works (lands on `/today` in sample mode).
- Expected: when the browser reports offline (`navigator.onLine === false`), warn on `/bring` before the file picker, or fail fast.
- Screenshots: `/tmp/claude-0/qa5/s3-read-5s.png`, `s3-read-12s.png`, `s4-bring-offline.png`

### m5. Recovery link: "Opening…" for 20 s with no way to cancel except "Not now"
- Steps: `/recover#<32 chars>` with the backend unreachable, "Open my screenshots".
- Happened: the button reads "Opening…" for 20.2 s, then "Couldn't reach Shots. Check your connection and try again. If it keeps failing, make a new link." The message is honest and the button comes back. This is only a minor wait; `/recover#abc` is rejected as too short, and the button stays disabled with no message saying why.
- Screenshot: `/tmp/claude-0/qa5/s3f-recover-1.png`

## Checked and fine

First load on Slow 3G, cold cache (page is blank until these times; see M1):

| Route | First text in DOM | Main heading |
|---|---|---|
| `/welcome` | 63.4 s | 63.4 s ("Shots. You saved these for a reason.") |
| `/today?sample=1` | 62.7 s (62.8 s in a second run) | 68.5 s ("Tock filed a sign-up that closes Friday.") |
| `/ask?sample=1` | 62.5 s | 67.0 s ("Ask about your screenshots") |

No layout jump was seen on Today in sampled frames (`s1b-today-burst-0.png` and `-7.png` are identical), but screenshot capture lagged, so a brief shift could have been missed.

- Sample mode with the service worker active, then offline: Today, Rooms, a room (Deadlines), a shot (`/shot/demo-01`), Ask (an answer with source cards), Settings (`/settings`) all render with no error and no scary copy. Only the images in m1 are affected.
- Sample mode offline without the service worker (blocked, or first visit before the 48 chunks finish caching): tapping Rooms shows "Something went wrong. Try again", because the lazy route chunk can't load. The URL also falls back to `/shots/`. Edge case; going offline within about 2 s of the first load. Screenshot: `/tmp/claude-0/qa5/s2-nosw-rooms-error.png`.
- Real mode: `/welcome` to "Use my own screenshots" to `/bring` to file chooser works (the input is created on tap), with "2 screenshots chosen." and "Choose again". Failure ends with an honest message, a retry and a sample route (see m4).
- Real mode `/recover#<code>`: honest connection error and retry after 20 s. `/settings` renders without a server ("Choose some screenshots first, and your settings show up here.").
- Real mode `/today`, `/ask` and `/shot/abc` with no account redirect to `/welcome`. No dead ends.
- `/bring` offline then online before choosing: renders fine offline. Going back online does not break anything (the backend is still unreachable in this build, so full recovery couldn't be proven).
- Service worker: registers, precaches 48 chunks (all fetch with 200 from the server, including `[id]` and `+not-found` names), controls the page after one reload. The cache fills a second or two after first paint, so going offline immediately after the first load can race it.
- No unhandled promise rejections or page errors in any run.

## Status (16:06 PST, app session)

Major 1 fixed: a plain loading screen ("shots. / Opening Shots…", system fonts, dark-mode aware) is in every page's HTML and shows within the first seconds on Slow 3G; React replaces it. Major 2 fixed: the service worker keeps the last copy of each page (network first, so deploys show at once) and an offline reload opens the app. The returning-user message is fixed too ("Nothing you chose was sent" only on Bring and Import). Offline sample is now complete: once the sample is open and the service worker controls the page, it fetches the 24 sample screenshots in the background (only for people who chose the sample), and the fonts are in the precache list; an offline visit to any screen opens the app shell kept at install. Checked in a browser: an unviewed screenshot opens offline with its image and the app's fonts. Kept on purpose: the 12 s sign-in timeout (a slow phone connection needs it, and sign-in carries on by itself if it finishes late) and the 20 s recovery wait (the code works once, so failing early could waste it).
