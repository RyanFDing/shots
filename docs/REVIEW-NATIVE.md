# Native iOS review of 8320280..HEAD

Scope: `git diff 8320280..HEAD -- src convex app.config.js metro.config.js` plus `assets/fonts`. Only the paths that run on the iPhone: `EXPO_OS !== "web"`, `Platform.OS !== "web"`, and shared code. Read-only review. Nothing was run on a device.

`npm run typecheck` passes and `npm test` passes (84 files, 710 tests).

## Findings

### M1. Today's "Reading" screen lost the iPhone's own wording
`src/components/today/States.tsx:42-45`

- **What happened:** the `WEB ? … : …` branch in `ReadingView` was replaced by a single string, and the web's wording won.
- **What an iPhone user sees:** while new screenshots are being read, Today says "Usually a few seconds. Screenshots go to our server and an AI model to be read." The iPhone lines are gone: "Shots reads new screenshots when you open it" and "You can turn this off in Settings." So the native app no longer says that automatic reading happens, or that it can be switched off. That is a privacy disclosure.
- **Fix:** keep the new "paused" branch and bring back the platform split:
  ```tsx
  : WEB
    ? "Usually a few seconds. Screenshots go to our server and an AI model to be read."
    : "Usually a few seconds. Shots reads new screenshots when you open it. Screenshots are sent to our server and an AI model to be read. You can turn this off in Settings."
  ```

### M2. The Back button sits too far in on the shot and room screens (needs a device check)
`src/app/_layout.tsx:111` and `src/components/BackButton.tsx:54`

- **What happened:** `backHeader.headerLeft` now wraps `BackButton` in `<View style={{ paddingLeft: 16 }}>`. The comment in BackButton says this was added to give the 16px from the edge of the web column.
- **Why it matters on iOS:** the native-stack header already insets `headerLeft` by the system margin (16–20 pt). The wrapper adds another 16 pt on top, and `marginLeft: -4` takes back only 4.
- **What an iPhone user sees:** on every screenshot page and room page, the "‹ Today" or "‹ Money" chevron sits about 28 pt from the screen edge, out of line with the content and the system's own back buttons. On iOS 26 the bar-button glass capsule also gets a blank 16 pt on its left.
- **Fix:** use the wrapper on the web only:
  ```tsx
  headerLeft: () => (Platform.OS === "web" ? <View style={{ paddingLeft: 16 }}><BackButton /></View> : <BackButton />)
  ```

### L1. The first "Ready for you" draft is now a plain row with a web-style menu
`src/components/act/ActCards.tsx:23-39, 80-90`

- **What happened:** the big `ActCard` for the first draft was replaced by `ActRow`, which uses `Row` with no `nativeMenu`.
- **What an iPhone user sees:**
  - Tapping "⋯" opens the inline text list ("Not now", "Open") under the row, not the action sheet that Today's other rows use.
  - When Shots moved a reminder on its own, the in-place "Undo" for the first draft is gone from Today. The `moved` list skips any act that is still listed, so Undo now lives only on the act screen.
- **Fix:** pass `nativeMenu={() => Alert.alert(scenario.noticed, undefined, [{ text: "Open", onPress: open }, { text: "Not now", onPress: () => dismissAct(scenario.id) }, { text: "Cancel", style: "cancel" }])}` to `Row`. If Undo should stay on Today, render the `didOnOwn` line with its Undo button under the first row.

### L2. The pizza demo says "Preview the order" and then "Order placed" (demo builds only)
`src/components/act/PizzaOrderFlow.tsx:72` and `src/lib/act/scenarios/pizza.ts:32` (the confirm page title is still "Place this order?")

- **What happened:** the button wording was changed for the web sample. On the iPhone, `SAMPLE_MODE` is always false, so the placed state keeps the real-order wording.
- **What an iPhone user sees** (FIXTURES and TestFlight demo builds): they tap "Preview the order · $41.75". They then get the success haptic and the "sent" sound, a headline that says "Order placed", "Arrives around …", and VoiceOver announces "Order placed".
- **Fix:** choose the wording by mode in both places: `SAMPLE_MODE ? "Preview the order · $41.75" : "Place order · $41.75"`. The alternative is to keep "Preview" and also change the non-sample placed copy, so the two agree.

### L3. The iPhone now ships the Latin-only Shantell Sans
`src/design/psst/fonts.ts:9` and `assets/fonts/ShantellSans_500Medium-latin.ttf`

- **What happened:** the subset drops from 1722 glyphs to 1080. Cyrillic, Greek and other scripts are gone.
- **Why it matters on iOS:** the iPhone gains nothing from the cut. The font is bundled in the binary, not downloaded on first load.
- **What an iPhone user sees:** a keeper line that quotes a title in Cyrillic or Greek shows those letters in SF, in the middle of the handwritten line.
- **Fix:** keep the subset on the web only:
  ```ts
  const ShantellSans_500Medium = process.env.EXPO_OS === "web" ? require("../../../assets/fonts/ShantellSans_500Medium-latin.ttf") : require("@expo-google-fonts/shantell-sans/500Medium/ShantellSans_500Medium.ttf");
  ```
  `EXPO_OS` is inlined at build time, so each platform bundles one file.
- **Side note on the README:** `assets/fonts/README.md` says the "bounce" comes from contextual alternates. The only `calt` in the original font is a Ukrainian ligature, and the alt1–alt3 glyphs sit behind ss01–ss04, which the app never turns on. So the subset loses nothing visible beyond the missing scripts. The README wording should be corrected.

## Checked and clean

- **Fonts resolve on native.** Every `fontFamily` still matches a `useFonts` key: `Fraunces_600SemiBold`, `Figtree_500Medium`, `Figtree_600SemiBold`, `ShantellSans_500Medium`, `Nunito_600/700/800/900`, `PatrickHand_400Regular`. The per-weight subpaths exist in `node_modules/@expo-google-fonts/*`, and `useFonts` now comes from `expo-font`. `app.json` embeds no font paths.
- **No web-only APIs on native.**
  - `window.confirm` is behind `WEB` in `src/app/(tabs)/today.tsx:165` and `src/app/shot/[id].tsx:325`.
  - `navigator.share` and the clipboard are behind `Platform.OS === "web"` in `src/lib/share.ts:15`.
  - `URL.createObjectURL` and `document` live in `src/lib/web-import.ts`, which only `.web` files import.
  - `whenLabel` (`src/lib/web-import-plan.ts`), now used by native screens, is pure Intl code.
- **The native Remind flow is intact.** `src/app/remind/[id].tsx` and `src/components/remind/*` are unchanged. `calendarLabel` and `calendarCaption` ("Calendar app alerts you…") are reached only behind `EXPO_OS === "web"`. The places checked:
  - `src/components/today/model.ts:206`
  - `src/components/today/HandfulRows.tsx:10-12`
  - `src/components/ask/AnswerBlock.tsx:142-145`
  - `src/app/shot/[id].tsx:376-410`
  - Today's Alert menu
  
  The iPhone keeps "Remind me …" and "We'll remind you once…".
- **The native Alert menu and delete still work.** In `src/app/(tabs)/today.tsx` the native branch is unchanged. `Row` uses `nativeMenu` on native, so the new web-only "Delete from Shots" inline item never shows on the iPhone.
- **Share is unchanged on native.** A real shot still shares its text, and a demo shot shares with a file.
- **Lifecycle.** On native, `appOpened` still runs on every move to active (`Platform.OS !== "web" ||` short-circuits). The hourly interval is web-only. Setting `hiddenAt` on native is harmless. Notification sync and the library listener are unchanged.
- **Sample mode stays off native.** `src/lib/sample-mode.ts` is a constant `false` and now exports `leaveSampleModeForRecovery` too. The sample wording in FlightStatusView, PizzaOrderFlow, `flightStatus.ts` and AnswerBlock never shows on the iPhone.
- **`.web` twins.** The native versions of WayBack, privacy, recover, welcome, bring, remind and settings are untouched and export the same names. The native tab bar (`(tabs)/_layout`) is untouched.
- **Hermes.**
  - The new lookbehind regex in `heroLine` (`model.ts:194`) compiled into the iOS Hermes bytecode, since the export succeeded.
  - `Object.hasOwn`, `Array.prototype.at` and `??=` are supported by Hermes.
- **Changes the iPhone also gets, by design (not regressions):**
  - The screenshot preview is 36% of the window height, cropped from the top.
  - The keeper line has moved up into the scroll view.
  - Unsorted reads "didn't fit a room" and gets a Move pill backed by the existing MoveSheet.
  - Filled keeper buttons have no border and use `pal.kl` text.
  - A shot or room opened cold (from a notification) now goes Back to Today or Rooms instead of a dead `router.back()`.

## Status (07:57 PST)

All five fixed: the iPhone reading line is back (without the Settings claim the psychologist flagged), the Back inset is web-only, the draft row's ⋯ opens the action sheet on iPhone, the iPhone demo pizza flow is labelled as a sample, and the iPhone ships the full Shantell Sans (the web keeps the Latin subset, via shantell.web.ts).

## Pass 2

Scope: `git diff 8090f6d..HEAD -- src` (33 commits, 52 files), native iOS only. Checks run: `npm run typecheck` (clean), `npm test` (85 files, 717 tests, pass), `npx expo export --platform ios` (bundles; Hermes bytecode builds).

### M1. A "Ready for you" draft disappears from Today when its screenshot is also on Today, and its slot stays empty
`src/components/act/ActCards.tsx:81` with `src/app/(tabs)/today.tsx:120`, `:240` and `:260`

- **What happened:** `ActCards` now drops any draft whose `source.shotId` is the hero or one of the rows (`hide`). The budget still counts it: `useActCount()` takes no `hide`, so `todayBudget` keeps a slot for it.
- **Why it hits the iPhone:** on a real library `useDetectedActs` returns one draft (`MAX_ACTS = 1`), taken from the 8 newest screenshots. Those are the same new screenshots that Today's hero and rows usually come from. Nothing else in the app links to `/act/<id>`. Only Today's draft row does.
- **What an iPhone user sees:**
  - The draft (the drafted reply, the bill email, the calendar add) is missing. They can't open it from anywhere.
  - Today shows one row fewer than it has room for.
  - The caption over-counts, for example "3 for today" above two items.
  - If the draft had moved a reminder, its "moved your reminder · Undo" line is gone too, because `moved` leaves out drafts that are still listed.
- **Fix:**
  - Apply the same filter before counting: pass the hero id and all the handful ids to `useActCount(hide)` and `useHasActs(hide)`, and filter inside `useActLists`, so the budget, the caption and `ActCards` agree.
  - Better: don't hide the draft. Make the duplicate row's chip open `/act/<id>`, so the work stays one tap away.

### L1. Blank lines on the shot page under "Filed in" and under "Share this screenshot"
`src/app/shot/[id].tsx:357-359` and `:411-413`

- **What happened:** the two caption `Text`s are now always mounted with `""` so that the web live region works. Fabric on iOS measures an empty `Text` with a placeholder glyph and zeroes only the width (`TextLayoutManager.mm:63`), so each one keeps a full caption line of height. react-native-web gives the same empty node 0 height, so only the iPhone sees the space.
- **What an iPhone user sees:**
  - An empty line between the "Filed in" row and the keeper line.
  - An empty line plus a 4pt gap between "Share this screenshot" and "Mark as done".
  - VoiceOver may also stop on an empty element.
- **Fix:** keep them always mounted on the web only, for example `{WEB || moveNote ? <Text …>{moveNote ?? ""}</Text> : null}`, and the same for `shareNote`. The iPhone doesn't use live regions anyway.

### L2. VoiceOver reads each Move-sheet room as both "selected" and "checked" or "unchecked"
`src/components/rooms/MoveSheet.tsx:45-47`

- **What happened:** `checked: on` was added next to `selected: on`, and so was `aria-checked`. In RN iOS, `selected` becomes a trait and `checked` adds "checked" or "unchecked" to the value (`RCTViewComponentView.mm:1604-1610`).
- **What an iPhone user hears:** on the current room, "Selected, Money, … radio button, checked". Every other room now also ends with "unchecked".
- **Fix:** use one state. On native, `accessibilityState={{ checked: on }}` and drop `selected`. Keep `aria-checked` for the web.

### L3. After reading, the button says "See what's due" and goes to Today, which can say "Nothing needs you today"; the keepers card can't be reached on iPhone
`src/app/import.tsx:240-241`

- **What happened:** this was intended for both platforms (PSYCH-AUDIT-FINAL m6). But on the iPhone, `/keepers-card` is now reachable only through the FIXTURES `?demo=1` preview, so the screen is dead code in real builds.
- **What an iPhone user sees:** they tap "See what's due". If nothing has a date, Today says "Nothing needs you today."
- **Fix:** if Today has nothing due, use the label "See Today". Either delete `keepers-card.tsx` or link it from Rooms.

### L4. The not-found copy on the iPhone mentions a "browser"
`src/app/shot/[id].tsx:176`

- **What an iPhone user sees:** a shot opened from an old notification, or one that was deleted, now says "It may be in Shots on another device or browser, or it was deleted." The "Paste my link" button that explains this is web-only.
- **Fix:** `WEB ? "It may be in Shots on another device or browser, or it was deleted." : "It may have been deleted."`

### L5. An Ask answer with more than one source loses "Remind me …" and "Ask next" (intended, noting it)
`src/components/ask/AnswerBlock.tsx:138` and `:155`

- **What an iPhone user sees:** this is right for "What's due this week?", which is now the first starter once 2 or more screenshots are read. But when the model cites a second screenshot for a single-date question, the iPhone loses the "Remind me …" button that it showed before.
- **Fix (optional):** keep the actions when every source after the first has no date of its own. Otherwise accept it as it is.

### Checked and clean (pass 2)

- **No DOM on native:**
  - `refocus.ts` returns on `EXPO_OS !== "web"` before it touches `document`.
  - The `document` listeners in `Row.tsx` sit behind `WEB`.
  - `useEscapeClose` returns before `document` when not on the web.
  - `route-focus.ts` (native) is a no-op, and `route-focus.web.ts` is web-only.
  - MoveSheet's `tabIndex` and `onKeyDown`, and Row's `dataSet` and `aria-expanded`, are spread only on the web.
  - In the iOS bundle, `data-card-row`, `querySelectorAll`, `pointerdown`, `isTypingTarget` and `cardRow` are absent. The `MutationObserver`, `tabIndex` and `aria-expanded` strings that remain belong to RN itself.
- **Hooks:**
  - `useIsFocused` (via `useEscapeClose`) is called only by route screens inside the root Stack: about, act, act/flight-status, and the `.web` screens.
  - In `act/[id]` and `shot/[id]` the new hooks run before any early return.
- **No new RN warnings:**
  - `blurOnSubmit={false}` is ignored because `submitBehavior="submit"` takes precedence (`TextInput.js:450`), so the iPhone keyboard behaves as before.
  - `aria-hidden`, `aria-modal`, `aria-label` and `role={undefined}` are valid RN props.
- **The short-window footer never triggers on the iPhone.** `app.json` locks portrait and sets `supportsTablet: false`, so the smallest window is 568pt (SE with Display Zoom). That is above 560, so the sticky footer and its "Remind me …" copy are unchanged.
- **Native behaviour kept:**
  - Today's Alert menu ("Remind me" / "Not now" / "Delete from Shots") and the native delete Alert.
  - `nativeMenu` on HandfulRows and ActRow.
  - The `/remind/<id>` sheet from the shot footer and from Ask.
  - The `Remind me …` labels (3 strings in the bundle), and "Quiet from here until something needs you."
  - `WayBack` is still `null` on native, so moving it changes nothing.
  - Redirects in `import` and `upgrade` are behind `SAMPLE_MODE`, which is `false` on iOS. `room/[key]` redirects only keys outside `CATEGORIES`, which includes `unsorted`, and every in-app link uses a valid key.
- **Changes the iPhone also gets, by design (not regressions):**
  - "Not today" now reads "Not now".
  - The "Nothing needs you today." headline.
  - The zoom's × is now top right.
  - The Move pill is no longer nested inside the grid card's button.
  - Ask answers are announced with `announceForAccessibility`.
  - "What's due this week?" is the first Ask starter.
  - The Move sheet's 560pt max width has no effect at iPhone widths.

### Pass 2 status (09:48 PST)

Fixed: M1 (hidden drafts aren't counted), L1 (the shot page's live-region lines mount on iPhone only when they have text), L2 (Move rooms read as checked, not also selected), L3 (the iPhone keeps its keepers card after reading, with its own button label), L4 (the not-found line mentions a browser only on the web). L5 is intended. iOS bundle exports.
