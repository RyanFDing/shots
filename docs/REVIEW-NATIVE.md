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
