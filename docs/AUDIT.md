# Audit: Shots on branch `finish` (team `main` at `6239faf`)

Written 2026-11-28 03:50 PST by the app session, before any product code changed. Every claim names a file. Paths are from the repo root.

## Health checks (all run on this branch)

| Check | Result |
|---|---|
| `npm ci` | Installs cleanly (Node 22, npm 10). |
| `npm run typecheck` (`package.json` scripts) | Passes, app and `convex/`. |
| `npx expo lint --max-warnings 0` | Passes. |
| `npm test` (`vitest.config.mts`) | 63 files, 553 tests, all pass. |
| `npx expo export -p web` with `app.json` as is | Succeeds, but `web.output` is `"server"` (`app.json`, `expo.web.output`), so it writes `dist/client` + `dist/server` that need a Node server. GitHub Pages cannot serve that. |
| `npx expo export -p web` with `EXPO_PUBLIC_CONVEX_URL` empty | Build succeeds only in `single` mode; in `server` mode the server render crashes. Either way the page throws `EXPO_PUBLIC_CONVEX_URL is not set` at load (`src/lib/convex.ts:4`) and shows a blank white page. This is what the Pages workflow (`.github/workflows/web.yml`, `EXPO_PUBLIC_CONVEX_URL: ${{ vars.EXPO_PUBLIC_CONVEX_URL }}`, unset today) would publish. |
| Same build with `.env` URL, served under `/shots` | Loads, then stays on "Getting things ready…" forever: the anonymous sign-in in `src/app/_layout.tsx:25-58` waits for `frugal-grasshopper-744.convex.cloud` (from `.env`), the teammate's deployment that was disabled for plan limits. Non-demo builds then show "Can't reach Shots." after 12 s (`src/app/_layout.tsx:21`). |
| Same build with `EXPO_PUBLIC_DEV_TOOLS=1` (demo build) | After the 4 s sign-in timeout it flips to offline sample data (`src/lib/offline.ts`, `src/lib/useSafeQuery.ts`), and Today, Rooms, Ask, a room, Settings, Privacy and Welcome all render at 390×844 with no page errors. So the screens themselves mostly work on web; the shell around them does not. |

## What works today

- **Backend** (`convex/`): import with a daily cap (`convex/lib/importPlan.ts`, 150 per 24 h for free users), a fair reading queue capped at 10 concurrent reads deployment-wide (`convex/extract.ts`, `convex/lib/queue.ts`), readings stored with title, summary, category, dates, importance (`convex/schema.ts`), text kept in its own table (`convex/lib/shotText.ts`), Today's handful (`convex/today.ts`, `convex/lib/handful.ts`), Ask with sources (`convex/ask.ts`, `convex/askData.ts`), delete everything in passes of 200 (`convex/shots.ts:137`, `removeAll` at `:225`), per-user key for Siri with only a SHA-256 hash stored (`convex/siri.ts:14-38`), albums (`convex/albums.ts`), to-dos (`convex/todos.ts`). Every public function goes through `requireUserId` (`convex/lib/auth.ts`).
- **Sample data** already exists for demo builds: `src/lib/fixtures.ts` turns `demo-screenshots/manifest.json` (24 readings) into `DEMO_SHOTS`; `useSafeQuery` (`src/lib/useSafeQuery.ts:6`) returns the fixture instead of the live query while "offline"; `useSafeMutation` (`:18`) does nothing while offline.
- **Scripted act flows** for the pizza text and NW 88 / EU261 claim live in `src/lib/act/scenarios/pizza.ts`, `delay.ts`, `flightStatus.ts` with images from `demo-screenshots/png/25-*.png`..`27-*.png` (`demo-screenshots/act-manifest.json`).
- **Sends wait for a tap** already: `src/lib/act/effects.ts:26-78` only opens the SMS / mail / calendar composer after the person confirms in `src/app/act/[id].tsx`.
- **Known defect from HANDOFF** ("with two eligible screenshots, action detection stops after the first"): already fixed by the teammates. `detectFirst` in `src/lib/act/detect.ts:249-258` skips dismissed and completed IDs *before* counting toward `max`, and `useDetectedActs` (`src/lib/act/useDetectedActs.ts:73-75`) recomputes when `dismissed` / `completed` change. Covered by `src/lib/act/detect.test.ts`. No change needed; a regression test is still worth adding.

## What breaks on web, and why

| # | What | Where | Why |
|---|---|---|---|
| W1 | Blank page with no backend URL | `src/lib/convex.ts:3-4` | Throws at import time when `EXPO_PUBLIC_CONVEX_URL` is empty. |
| W2 | Not a static site | `app.json` `expo.web.output: "server"` | Needs `single` (or `static`) for Pages/Vercel static hosting. No API routes (`+api.ts`) exist in `src/app/`, so nothing server-side is lost. |
| W3 | No base path | no `app.config.js`; `app.json` has no `experiments.baseUrl` | Pages serves at `/shots/`; assets and router links would point at `/`. |
| W4 | Session lost on every reload | `src/lib/secure-storage.ts:16-44` | `expo-secure-store` has no web implementation (`node_modules/expo-secure-store/build/ExpoSecureStore.web.js` is `export default {}`), so `getItemAsync` throws and the code falls back to an in-memory `Map`. On web every reload creates a new anonymous user with an empty library. Same for preferences in `src/lib/auto-read.ts:19`, `src/lib/notes-prefs.ts:27`, `src/lib/sfx.ts:28`, `src/lib/sync.ts:1`, `src/components/today/focusMemory.ts:1`. |
| W5 | Entry routing assumes the Photos permission | `src/app/index.tsx:8-15`, `src/lib/photos.ts:1-40` | Sends people to `/welcome` → `/priming` → `/bring` built around the iOS Screenshots album (`expo-media-library`), which does not exist on the web. |
| W6 | Import pipeline is native-only | `src/lib/sync.ts:6,25-44`, `src/lib/photos.ts` | Uses `expo-media-library` assets, `expo-image-manipulator` and `expo-file-system` `File`. The web needs a file picker, in-browser resize and hash de-dup instead. |
| W7 | Tab bar renders at the top and overlaps screen titles | `src/app/(tabs)/_layout.tsx` (`NativeTabs` from `expo-router/native-tabs`, web view `node_modules/expo-router/build/native-tabs/NativeTabsView.web.js`) | On web `NativeTabs` draws a pill row at the top; on Rooms it covers the "Rooms" title (seen in a 390×844 screenshot). SF Symbol icons (`sf={...}`) are not drawn on web. |
| W8 | SF Symbols drawn as nothing | `expo-symbols` in 14 files, e.g. `src/components/BackButton.tsx:2`, `src/app/(tabs)/today.tsx:5`, `src/components/ask/Composer.tsx:2` | `expo-symbols` has no web renderer (`node_modules/expo-symbols/build/` has no `.web` file); icons are blank unless a fallback is given. |
| W9 | Glass effect | `expo-glass-effect` in `src/app/(tabs)/today.tsx:4`, `src/components/ask/Composer.tsx:1`, `src/components/rooms/UndoToast.tsx:1` | iOS-only (`GlassView.ios.js`); on web it is a plain `View`, so it needs a deliberate web style (translucent fill + `backdrop-filter`). |
| W10 | Haptics | `expo-haptics`, e.g. `src/design/psst/Keeper.tsx:1` | No-op on web. Harmless; nothing to replace. |
| W11 | Reminders are local notifications | `src/lib/notifications.ts:1`, `src/app/remind/[id].tsx:2`, `src/lib/lifecycle.tsx:2` | `expo-notifications` logs "not yet fully supported on web" at load. D7 replaces this on web with `.ics` / Google Calendar. |
| W12 | Acting uses native composers | `src/lib/act/effects.ts:26-78` (`expo-sms`, `expo-mail-composer`, `expo-calendar`) | Must become `sms:` / `mailto:` links and `.ics` downloads on web (D8). |
| W13 | Sample mode is tied to demo builds | `src/lib/offline.ts:8` (`SAMPLE_DATA_WHEN_OFFLINE = DEV_TOOLS`), `src/lib/fixtures.ts:6` (`FIXTURES = DEV_TOOLS`) | D3 needs sample mode in the normal web build, entered on purpose (no backend, or a "Try it with sample screenshots" tap), plainly labelled, and never mixed with real data. Today the only way in is a dev flag plus a failed sign-in. |
| W14 | Model endpoint is hard-coded | `convex/lib/openai.ts:22` (`https://api.openai.com/v1/responses`), default model `gpt-6.1-terra` at `:4` | D6 wants an optional `OPENAI_BASE_URL`. |
| W15 | Supermemory is required for Ask | `convex/lib/memoryClient.ts:6`, used by `convex/ask.ts` and `convex/memory.ts` | No key means every Ask and every stored reading calls Supermemory with an undefined key. D6 wants Convex search as the default. |
| W16 | No upload endpoint for the iPhone Shortcut, no recovery link, no global cap | `convex/http.ts` (routes: auth, `/whop`, `/whop/done`, `/siri/ask`) | D4, D5, D6. |
| W17 | No web manifest, icons, Apple meta tags, Add to Home Screen hint | no `public/` folder | D2. Expo uses `public/index.html` as the single-page template if present (`node_modules/expo/node_modules/@expo/cli/build/src/start/server/webTemplate.js:65-80`) and copies `public/` into the export. |

## Native modules each screen touches

Static imports, one or two levels deep (barrels counted). `@/design/psst` pulls in `expo-haptics`, `react-native-reanimated`, and through `src/lib/sfx.ts` `expo-audio` + `expo-secure-store` for nearly every screen (`src/design/psst/index.ts:3,5`, `src/design/psst/Keeper.tsx:1-5`).

| Route (`src/app/…`) | Native modules beyond the psst barrel | Gate |
|---|---|---|
| `_layout.tsx` | gesture-handler `:3`; notifications + media-library via `src/lib/lifecycle.tsx:2,3`; secure-store via `src/lib/secure-storage.ts:1`; symbols via `src/components/BackButton.tsx:2` | — |
| `(tabs)/today.tsx` | haptics `:1`, glass `:4`, symbols `:5`; secure-store + file-system via `src/lib/sync.ts:1,6`; notifications via `src/lib/reminders.ts:10` | — |
| `(tabs)/rooms.tsx` | image-manipulator + media-library via `src/lib/photos.ts:1,12`; secure-store + file-system via `src/lib/sync.ts` | — |
| `(tabs)/ask.tsx` | haptics `:2`; glass + symbols `src/components/ask/Composer.tsx:1,2` | — |
| `(tabs)/notes.tsx`, `(tabs)/you.tsx` | secure-store via `src/lib/notes-prefs.ts:1` (notes) | hidden tabs |
| `shot/[id].tsx` | gesture-handler + reanimated `src/components/tabs/ZoomViewer.tsx:3,4`; glass `src/components/rooms/UndoToast.tsx:1`; notifications via `src/lib/reminders.ts` | — |
| `room/[key].tsx`, `album/[id].tsx` | gesture-handler + reanimated `src/components/rooms/PhotoGrid.tsx:4,5`; `src/lib/sync.ts` (room) | — |
| `remind/[id].tsx` | haptics `:1`, notifications `:2` | — |
| `act/[id].tsx` | haptics `:1`; sms, mail-composer, linking, calendar by dynamic import in `src/lib/act/effects.ts:26,34,39,47` | — |
| `settings.tsx` | audio + secure-store (`src/lib/sfx.ts`), notifications, media-library, image-manipulator, file-system (via `src/lib/lifecycle.tsx`, `src/lib/photos.ts`, `src/lib/sync.ts`) | — |
| `privacy.tsx` | haptics `:1`, reanimated `:5`; secure-store + notifications via `src/lib/delete-everything.ts:4,5` | — |
| `index.tsx`, `welcome.tsx`, `priming.tsx`, `bring.tsx`, `import.tsx` | media-library + image-manipulator (`src/lib/photos.ts`), file-system (`src/lib/sync.ts`), haptics (`import.tsx:2`) | — |
| `siri.tsx` | haptics `:2` | — |
| `upgrade.tsx` | web-browser `:3` | — |
| `about.tsx`, `keepers-card.tsx` | symbols (`about.tsx:3`); reanimated | — |

`@expo/ui` is in `package.json` but imported nowhere in `src/`.

## What is dead or demo-only

- Behind `onlyWhen(FIXTURES)` (demo builds only; `src/components/dev/onlyWhen.tsx:5-7`): `src/app/act/flight-status.tsx:33`, `src/app/activity.tsx:53`, `src/app/keeper/[id].tsx:124`, `src/app/keepers-home.tsx:36`, `src/app/kit.tsx:85`, `src/app/notifications.tsx:102`. Nothing outside the dev panel links to `notifications`, `keeper/[id]`, `keepers-home`, `kit`.
- Behind `onlyWhen(DEV_BUILD)`: `src/app/design.tsx:224`, `src/app/dev.tsx:10`, `src/app/keepers.tsx:18`.
- `src/design/` (top level) is the older design system, still used by `src/app/upgrade.tsx` and `src/app/design.tsx` (`docs/DEVELOPING.md`, Layout).
- Stale comments: `src/lib/act/scenarios/calendar.ts:1`, `bill.ts:1`, `delay.ts:1` say `expo-calendar` / `expo-mail-composer` are "not installed yet"; both are in `package.json`.
- `.env` and `eas.json` point at `frugal-grasshopper-744.convex.cloud`, which is disabled.
- `demo-screenshots/png/28-*.png`..`32-*.png` are not in either manifest (`demo-screenshots/manifest.json`, `act-manifest.json`); kept for tests (`demo-screenshots/todo-expectations.json`).

## Performance and size (baseline, before changes)

- Web export (`single`, minified): main `entry` chunk 1.1 MB (`_expo/static/js/web/entry-*.js`), route chunks 0.5–49 KB. Fonts and 24 sample PNGs are separate assets.

## Performance (measured 2026-11-28, sample mode, `/shots/today`, headless Chromium at 390×844)

| | Before | After |
|---|---|---|
| Requests on first load | 31 | 25 |
| Bytes on first load, uncompressed | 6.0 MB | 4.2 MB |
| Bytes over the wire with gzip (as GitHub Pages and Vercel serve) | not measured | 1.5 MB |
| Today readable, desktop, no throttling | 0.7 s | 0.5 s |
| Today readable, "slow phone" (4× CPU slowdown, 1.6 Mbps, 150 ms RTT), gzip | not measured | 5.9 s |

After the PRO-BAR pass (05:35 PST, same method): 1.42 MB over the wire with gzip, Today readable in 0.6 s on desktop and 5.7 s on the throttled slow phone. The web also no longer loads `expo-notifications` (a stand-in, `metro.config.js`), and the service worker keeps the hashed chunks, so a second visit and offline sample mode skip the network for them.

Not measured: PRO-BAR's target of "under 30 seconds from picking to the first filed card". It needs the live backend and the model, and this sandbox can reach neither (`docs/DECISIONS.md`). On the device, time it from the tap on "Read N screenshots" to the first keeper row on the import screen.

What changed: on the web, `expo-symbols` resolves to a stand-in that draws each symbol's fallback (`metro.config.js`, `src/lib/expo-symbols-web.tsx`), because the real package downloads a 976 KB Material Symbols font the first time any `SymbolView` mounts; and the older design's fonts (Nunito ×4, Patrick Hand, 740 KB, `src/design/fonts.ts`) are not loaded on the web, which never shows the screens that use them.

After the font pass (06:45 PST): each font weight is imported by its own path, so the export ships the 9 TTFs the app loads instead of about 60 (the deployed files go from 8.0 MB to 4.3 MB gzipped; nothing extra was downloaded before either). Shantell Sans is subset to Latin and common symbols (`assets/fonts/README.md`): 175 KB → 94 KB gzipped on every first load. A first visit to Welcome is now 1.02 MB gzipped (was 1.10 MB). Lazy-loading the keeper art (254 KB raw) would not help: all four keepers are on the first screen.

End of the day (16:30 PST, same method, build at 82f32de with every app change of the day): Today readable in 1.0 s on desktop and 6.1 s on the throttled slow phone (was 5.7 s this morning; the extra is the day's features in the shared bundle). A first visit to Welcome is still 1.02 MB gzipped. What changed for a slow connection: the page HTML now carries a plain loading screen ("shots. / Opening Shots…", system fonts), so the wait shows something from the first seconds instead of a blank page (docs/QA-6.md), and a second visit, or any visit offline, opens from the service worker's copies of the page, the JavaScript and the fonts.

What is left: the JavaScript is 3.1 MB uncompressed (`__common` 2.0 MB, `entry` 1.1 MB; about 0.9 MB gzipped) and is most of the slow-phone time. Shantell Sans (398 KB, the keepers' lines) is the largest font. Sample screenshots load as each screen needs them (24 PNGs, 30–130 KB each). Next steps, in order of payoff: subset Shantell Sans to Latin, and look at what `__common` holds (react-native-web, Reanimated, the Convex client) for anything that can load per route.
