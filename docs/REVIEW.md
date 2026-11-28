# Review of `finish` against `6239faf`

Reviewed 2026-11-28 (PST morning): `git diff 6239faf..HEAD -- src convex scripts public metro.config.js app.config.js app.json vercel.json package.json`, with HANDOFF.md hard rules, docs/SPEC.md and docs/PRO-BAR.md Part 1 for intent. docs/SECURITY.md findings are not repeated.

Result: no Critical findings. Two High findings, both **FIXED** with tests. `npm run typecheck`, `npx expo lint --max-warnings 0` and `npm test` (80 files, 656 tests) pass. Nothing committed.

## High

### H1. The retention sweep does every account's first delete in one transaction (FIXED)

`convex/retention.ts:56-59` (before the fix; the inline call was line 58). `sweep` looks at a page of 50 users and, for each abandoned one, ran `startDeleteEverything` inline. That first pass deletes up to 200 screenshots, each with its text row, file, reminders, album entries and to-dos.
**Failing scenario:** 30 days after launch, one page holds about 20 abandoned accounts that each brought in the 150 allowed on day one. That is about 3,000 screenshots, so well over 10,000 reads and writes plus 3,000 file deletes in one mutation, which is past Convex's per-mutation limits (documents read and written, and execution time). The mutation throws, so nothing is deleted. The next day the same first page fails again, and the pages after it are never looked at. Retention stops for good, and the only sign is a cron error in the logs. Storage keeps growing, and that is how the hackathon deployment hit its plan limit.
**Fix:** `sweep` now only schedules `retention.startErase` for each account. That new internal mutation checks the account again (it must still be deletable and untouched) and then runs the first pass in its own transaction.
**Test:** `convex/retention.test.ts`, "the sweep deletes nothing itself…". It also covers a person who comes back between the sweep and their delete: they are kept.

### H2. The web upload queue drops screenshots it fails to send, so "Try again" does nothing (FIXED)

`src/lib/sync.web.ts:42-68` (before the fix). `uploadQueued` takes the whole queue at the start and never puts anything back.
**Failing scenarios:**
- (a) One upload fails on a weak phone connection. The import screen says "1 couldn't be uploaded… Try again." Try again runs on an empty queue, and the screen then says "No screenshots were added. They may already be in Shots, or you've added all you can for today." The retry does nothing, and the explanation is untrue (rule 8).
- (b) If `unknownDeviceAssetIds` throws (offline), every screenshot the person picked is lost.
- (c) Someone taps "Skip to Today", chooses more screenshots and lands on /import while the first batch is still uploading. `runSync` returns the run already in progress, and that run took the queue before the new picks arrived. The new picks wait for some later foreground sync, and the import screen reports only the first batch.

**Fix:** the run loops until the queue is empty, so picks that arrive mid-run are sent by the same run. A failed upload goes back in the queue in a `finally`, and so does a whole pick when the "which are new" query fails.
**Test:** `src/lib/sync.web.test.ts` (new, 3 tests; all 3 fail on the old code).

## Medium (not fixed)

- **M1 (fixed after the review). Today can crash if someone skips to it before the web sign-in finishes.** `src/app/_layout.tsx:86`. While `signingInLate` is true, the layout renders children for every path, not just the no-account ones. On a slow connection (sign-in may take up to 12 s), someone who taps "Skip to Today" on /import opens Today with no session. Its live queries (`useSafeQuery(api.today…)`, and `useQuery(api.sync.progress)` in `src/components/today/WayBack.web.tsx:24`) reach `requireUserId`, which throws "Not signed in". `useQuery` rethrows that during render, so the route shows its error screen. **Fix:** before the final return, add `if (signingInLate && !failed && !NO_ACCOUNT_PATHS.has(pathname)) return <LoadingView label="Getting things ready…" />;`.
- **M2 (changed after the review: content only by default, `SHOTS_ANON_ERASE_ACCOUNT=1` for the whole account). Retention deletes the whole account, and a device that comes back is silently given a new empty one.** `convex/retention.ts` `eraseAccount`. PRO-BAR line 42 asks only that "the screenshots and readings" be deleted. The code also deletes the user row, the sessions and the auth account. A browser or iPhone that comes back after that loses its session. `AnonymousSession` sees `started === true` and quietly signs in again as a new empty user, with no message. On the iPhone build, `convex/auth.ts:9-14` makes the keychain session last 10 years so that the session *is* the account. There, one month without opening the app deletes the library, and the next automatic sync reads and pays for the newest 50 screenshots again. **Fix (Ryan's call, already in DECISIONS "For Ryan to review"):** keep the user row and sessions and delete only the content, as PRO-BAR words it, or leave out accounts that have a `pushToken`. At the least, tell a returning device that its library was cleared.

## Low (not fixed)

- **L1 (fixed after the review).** `src/lib/calendar-links.ts:11`. In JavaScript, `"\;"` is just `";"`, so semicolons in the `.ics` SUMMARY, LOCATION and DESCRIPTION are not escaped (RFC 5545 §3.3.11). Most calendar apps put up with it. **Fix:** `"\\;"`.
- **L2 (fixed after the review).** `src/lib/act/effects.ts:131`. On the web, `confirmNote` for a calendar step says "Your calendar opens with this event". What the web actually does is download an `.ics` file, and `realEffectEnd` then says "Calendar file ready". The promise before the tap is a little stronger than what happens (rule 8). **Fix:** "Shots makes a calendar file for this event. Nothing is saved until you add it."
- **L3.** `src/lib/auth-ready.ts`. It resolves once per page load. After the session changes in the same page (a recovery link opened over an existing library, or a lost session), uploads still waiting go ahead without a session and fail. Since H2 those are queued again instead of lost.
- **L4 (fixed after the review).** `convex/askData.ts:129-131`. `allowQuestion` counts the person's question before it checks the global cap. When the global cap refuses, the person has still used up one of their 50. **Fix:** check `ask:all` first, or read both counters before adding to either.
- **L5.** `Alert.alert` does nothing in react-native-web, so a long press on a Today row (`src/components/today/Row.tsx:38` `onLongPress={nativeMenu}` → `today.tsx` `menu`) does nothing on the web. The "⋯" button opens the web list instead, so no action is out of reach.
- **L6 (fixed after the review).** `public/sw.js`. `shots-static-v1` is never cleaned up, so the hashed chunks from every deploy pile up in the visitor's Cache Storage. **Fix:** on `activate`, delete cached URLs that are not in `precache.json`.
- **L7.** `convex/retention.ts` `eraseAccount`. A person who comes back while their delete is running keeps the account but finds it empty, because the screenshots went in earlier passes. That is acceptable after 30 untouched days, and it is noted here so nobody is surprised.

## Checked, no defect found

- **Fonts.** Nothing in `src/` or the app config names `Figtree_700Bold`. `fonts.uiBold` and `uiSemi` are `Figtree_600SemiBold`, which `usePsstFonts` loads on every platform. Every Psst font name in use (Fraunces 600, Figtree 500/600, Shantell Sans 500) is loaded. The Nunito and Patrick Hand fonts (`src/design/theme.ts`) are still loaded on native (`useStickerFonts(Platform.OS !== "web")`).
- **metro.config.js.** The stand-ins apply only when `platform === "web"`. iOS resolves the real `expo-symbols` and `expo-notifications`. The notifications stand-in exports every name the app calls (`src/lib/notifications.ts`, `lifecycle.tsx`, `remind/[id].tsx`).
- **Platform splits.** Every new `*.web.ts(x)` has a native sibling with the same exports (`download`, `kv`, `sample-mode`, `shared-files`, `sync`, `WayBack`, and the routes `bring`, `index`, `recover`, `remind/[id]`, `settings`, `welcome`, `(tabs)/_layout`). Native `convex.ts` still throws without a URL, because `SAMPLE_MODE` is `false` there.
- **AnonymousSession on native.** The sign-in waits only for `started` to load from the keychain. `deferred` and `waited` are web-only.
- **Schema.** Additive only: one optional user field, three new tables, a `by_user` index, and two search indexes. The Convex typecheck passes, and nothing imports a `"use node"` file.
- **Caps.** The global read cap is counted when a read starts, and the restart after midnight is booked once a day. Per-person windows (first 24 h, then daily) work as designed. Retries, album sorts and Ask have their own limits. `/upload` and `/siri/ask` are limited by size and rate before any work is done.
- **Retention cannot select an active account.** "Touched" is the latest of `lastOpenedAt` (`today.appOpened`, called by `AppLifecycle` on native and on the web at launch and on every return to the foreground), the newest screenshot, the newest question and the newest session. Paid accounts and accounts with an email or phone are never deleted. The check now runs again in `startErase`, and `eraseAccount` checks `lastOpenedAt` once more.
- **Honesty and privacy copy.** Sample flows say that nothing was sent, ordered or added. Real flows say "Draft…" and "Open … in Mail". The privacy lines are exactly the three rule 9 facts. No user-facing string makes a retention, provider or "securely" claim. Calendar titles drop amounts, and a chat becomes a generic title.
