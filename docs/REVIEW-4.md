# REVIEW-4: correctness review of 350edf2..HEAD (src, convex, scripts)

Scope: `git diff 350edf2..HEAD -- src convex scripts`. This review was read-only. `npm run typecheck` is clean and
`npm test` passes (84 files, 711 tests). This file lists real bugs only.

Checked and found fine:
- Hook order: `short`, `shareNote` and `SavedLine` on the screenshot page; the `Redirect` wrappers on /upgrade and /import; `useRouteFocus` in the root layout.
- Web-only DOM code: `window.confirm` sits behind `WEB`; `document` is used only in web files or behind `EXPO_OS` checks.
- Sample-mode redirects: /upgrade and /import go to /today, and /room/<unknown> goes to /rooms. None of them loops (`unsorted` is in `CATEGORIES`).
- Listener cleanup: the Row menu store, the `lifecycle.tsx` interval and AppState, and `useEscapeClose` all clean up.
- The font split, `eventAt` and the ICS/Google all-day output, `peekRateLimit` with `allowQuestion`, `roomDate`, and `screenshots.add`.
- New copy: no Pay, Send or Book button. The composer's "Send" is now "Ask this question". The privacy lines are unchanged. Calendar titles still go through `safeEventTitle`.

---

## High

### H1. Escape closes two layers on stacked web sheets
**Where:** each of these registers its own `document` keydown listener, and none checks whether its screen is on top:
- `src/app/settings.web.tsx:167-178`
- `src/app/privacy.web.tsx:11-22`
- `src/app/about.tsx:15` (`useEscapeClose`)
- `src/app/act/flight-status.tsx:17-25`
- `src/app/act/[id].tsx:25-33`
- `src/app/remind/[id].web.tsx:25-33`
- `src/app/bring.web.tsx:47`
- `src/app/recover.web.tsx:19`
- `src/lib/useEscapeClose.ts:5-13`

**Failure:** stack screens underneath stay mounted, so every listener fires on one Escape.
- Settings → About or Privacy (`settings.web.tsx:209,227`): both handlers call `router.back()`, and the person lands on Today with Settings closed too.
- Flight status → "Review claim" (`FlightStatusView.tsx:114` pushes `/act/eu261…`): both sheets close.
- Bring → "Already started in Safari? Paste your link" (`bring.web.tsx:180`): recover calls `replace("/")` and bring calls `back()`.
- Act → sample thumbnail → `/shot/demo-NN` → Add to Calendar → `/remind`: Escape pops both remind and the screenshot page.
- An open modal on a sheet: with the `SourceThumb` zoom open on the act page, or with ZoomViewer or MoveSheet open on a screenshot page that sits over an act, the act's keydown closes the sheet. The RN-web Modal closes only on keyup.

**Fix:** one `useEscapeClose` for every sheet. Replace the six hand-written copies with it.
- In the handler, return when `!navigation.isFocused()` (`useNavigation()` from expo-router).
- Also return when `e.defaultPrevented` is set, or when an `[aria-modal="true"]` dialog is open.
- Keep the latest `close` in a ref, so the effect is not re-added on every render.

## Medium

### M1. Web /import says "No screenshots were added" when the person was only watching progress
**Where:** `src/app/import.tsx:85,88,149`, reached from Today's "Reading…" (`src/app/(tabs)/today.tsx:231`) or by reloading /import.

**Failure:** `syncNow()` runs `uploadQueued()` on an empty queue (`sync.web.ts:52-56`) and resolves `{uploaded: 0, failed: 0, skipped: 0}`.
- That makes `noneAdded` true. Once `pending` reaches 0, the screen shows "No screenshots were added. Nothing new to add…" instead of "N in. Meet your keepers.", even though everything was read.
- The headline falsely says nothing happened.

**Fix:** count `noneAdded` only when this run had picks. Either use `uploaded === 0 && skipped + (capped ?? 0) + (unopenable ?? 0) > 0`, or record `queuedCount() > 0` on mount and require it.

### M2. Refocus moves focus to a hidden Today row while another screen is open
**Where:** `src/components/today/Row.tsx:85,100,111` and `src/components/today/refocus.ts:5-30`.

**Failure:** `rememberCard()` is armed for every chip and menu press, including ones that navigate away ("See", "Open", "See reply").
1. A keyboard user opens a Just in row.
2. `/shot/<id>` calls `markOpened`.
3. `convex/today.ts:35` drops the item from Just in, so the row unmounts within 3 s.
4. The observer focuses `titles[index]` on Today, which sits behind the screenshot page.

This undoes `useRouteFocus`, which had moved focus to the new screen's h1. The keyboard user is now on a covered element.

**Fix:** arm `rememberCard` only for actions that remove the card (Not now, done, Delete), not for chip or menu presses that navigate. In the observer, also bail when the pathname changed or the target is not inside the focused screen.

## Low

### L1. A recovery link in a no-backend build reloads forever
**Where:** `src/app/recover.web.tsx:27-30` and `src/lib/sample-mode.web.ts:22,50-58`.

**Failure:** `leaveSampleModeForRecovery` clears only the localStorage key. When `NO_BACKEND` is true, `SAMPLE_MODE` is still true after the reload, so `/recover#code` calls `location.replace` again and again.

**Fix:** only leave sample mode when `!NO_BACKEND`. Otherwise show "This copy of Shots can't open links."

### L2. The pending-pick flag is cleared after the first upload, so a lost pick goes unreported
**Where:** `src/lib/sync.web.ts:82-83`.

**Failure:** the comment says "the pick no longer depends on this tab staying open", but the rest of the queue still does. Pick 5, one uploads, the tab closes: 4 are lost, and Bring's "didn't finish uploading" line never shows.

**Fix:** clear the flag only in the `finally` block, once the queue is empty and nothing failed.

### L3. Cancelling the web share sheet says sharing isn't available
**Where:** `src/app/shot/[id].tsx:397`.

**Failure:** `navigator.share` rejects with `AbortError` when the person cancels, and the code then shows "Sharing isn't available in this browser."

**Fix:** ignore `AbortError`. Show the note only for `NotAllowedError` or a missing API.

### L4. The hidden Ask live region does nothing on iOS and adds an invisible VoiceOver stop
**Where:** `src/app/(tabs)/ask.tsx:171`.

**Failure:** `accessibilityLiveRegion` works only on Android and the web. On iPhone the 1×1 `opacity: 0` Text is an extra swipe stop that repeats the answer.

**Fix:** render it only on the web, and call `AccessibilityInfo.announceForAccessibility` on iOS.

### L5. Route focus can take focus from a field the person just clicked
**Where:** `src/lib/route-focus.web.ts:14-20`.

**Failure:** the timer moves focus to the heading 350 ms after a pathname change. Click into the Ask composer right after switching tabs, and focus jumps to the h1 mid-typing.

**Fix:** skip the move when `document.activeElement` is an input, a textarea or contenteditable, or when focus is already inside the new screen.

## Status (09:22 PST)

All fixed: H1 (8138d1f), M1, M2, L1–L5 (next commit). Checked in a browser; smoke test passes; iOS bundle exports.
