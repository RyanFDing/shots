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

## Pass 3

Scope: `git diff b547745..HEAD -- src` (16 commits that touch `src`, 27 files), native iOS only, plus the `convex` changes those commits rely on (sign-up cap, refused questions, Delete everything). Read-only review. Nothing was run on a device. Checks run:
- `npm run typecheck`: clean.
- `npm test`: 86 files, 731 tests, all pass.
- `npx expo export --platform ios --output-dir /tmp/ios-r3`: bundles, and the Hermes bytecode builds.

No High or Medium findings. Everything below is Low.

### L1. After Delete everything, the iPhone toast says "cleared from this screen" and is gone before it can be read
`src/app/privacy.tsx:43` with `src/components/privacy/Toast.tsx:12`

- **What happened:** the toast changed from "Everything was deleted." (4 words) to "Deleting everything. It's cleared from this screen now; our server is deleting the rest in the background." (18 words). The toast still hides after 2.8 s. The sentence was written for the web's PrivacyLines, which sits on pages that list the library.
- **What an iPhone user sees:**
  - On the privacy explainer, a dark pill at the bottom talks about "this screen", but nothing on the screen was cleared. The screen is prose.
  - The pill fades out at about the halfway point of reading it. At larger Dynamic Type (`maxFontSizeMultiplier={2}`) it wraps to 4–5 lines and is gone even sooner, relative to its length.
- **Fix:**
  - Give native its own shorter line: `WEB ? "…" : "Deleting everything from Shots. The photos stay on your phone."`.
  - Or scale the timeout with length: `Math.max(2800, message.length * 45)`.

### L2. "Couldn't save this" still says "Everything was deleted"
`src/lib/delete-everything.ts:12`, shown from `src/app/privacy.tsx:42` and `src/app/settings.tsx:112`

- **What happened:** the success copy now says the delete has started, not that it is finished (1100-review #6). `AUTO_READ_NOT_SAVED` was not updated, and only the iPhone shows it.
- **What an iPhone user sees:** when the auto-read setting fails to save, the Alert says "Everything was deleted, but Shots couldn't save…". That is the claim the other copy was changed to avoid.
- **Fix:** start the sentence with "Shots is deleting everything, but it couldn't save that automatic reading is off. …".

### L3. Demo builds: any Ask question with "mom", "pizza" or a late-flight word gets the scripted answer
`src/components/ask/sampleSearch.ts:71-83`, reached first through `src/components/ask/fixtureAsk.ts:55-74` and `src/app/(tabs)/ask.tsx:94`

- **Where it applies:** DEV_TOOLS and TestFlight demo builds only, because `fixtureFor` returns `null` when `!FIXTURES`. Production iPhones are unaffected.
- **What happened:** `instant` answers from fixtures before it asks the server.
- **What the user sees:** a tester with a real library asks "When is Mom's birthday?" or "Is my train running late? Flight after?". The answer is "Mom asked which pizza you want tonight…" or "NW 88 to San Francisco is running late…", and their own screenshots are never searched.
- **Fix:** match these two questions only when `SAMPLE_MODE` is on, or only when the library is empty or offline. Doing either keeps them out of the `instant` path on native.

### Checked and clean (pass 3)

- **Type scale (`src/design/psst/fonts.ts:28-31, 62`).**
  - `SCALE` is `1` on iOS: `EXPO_OS === "web"` is inlined, so `getComputedStyle` and `document` never run.
  - `getComputedStyle` is absent from the iOS bundle. The two `documentElement` strings there belong to RN and React.
  - With `SCALE === 1`, `scaled` returns each style object unchanged, so every native `fontSize` and `lineHeight` is exactly as before. `text.tab` is skipped either way.
  - `Object.fromEntries` is supported on Hermes. The `typeof BASE` cast keeps the key set.
- **Back pill (`src/components/BackButton.tsx:61-64`).**
  - On native: `marginLeft: -4`, `paddingLeft: 0` (the default) and `backgroundColor: undefined`, the same as before.
  - The new `borderRadius: 22` has no fill on iOS, so nothing shows. The iOS 26 bar-button capsule is unchanged.
  - `_layout.tsx` still passes the bare `<BackButton />` on iOS.
- **Can't-reach screen (`src/app/_layout.tsx:104-116`).**
  - The iPhone keeps "Can't reach Shots." and "Check your connection, then try again." "Nothing you chose was sent" sits behind `Platform.OS === "web"` and is absent from the iOS bundle. So is "Look around with sample screenshots".
  - The new "Shots is busy right now." / "Try again in a few minutes." (the server's SIGNUPS_BUSY cap) is correct on the iPhone too. "Try again" clears it.
- **Remind, notifications, menus and labels are unchanged on native.**
  - `remind/[id].tsx` and `components/remind/*` are untouched. Only `remind/[id].web.tsx` changed.
  - In AnswerBlock, `fresh` is `planned` whenever `EXPO_OS !== "web"`, so the iPhone keeps "Remind me …" and `reminderNote`. `askNext` gets the same date it got before.
  - The native verb in HandfulRows is still "Remind me" / "Remind".
  - Today's Alert menu and `nativeMenu` are untouched.
  - The bundle still has 3 "Remind me " strings. `window.confirm` is absent, and on the shot page it stays inside the `WEB ?` block (`shot/[id].tsx:422-436`).
- **isBillWhat on native, by design.** `actionsFor` (`model.ts:204-227`) and the shot page's `isBill` (`shot/[id].tsx:203`) now treat a Money boarding pass, delivery or receipt as a date, not a bill. The iPhone then shows "Already done" and "You can turn the reminder off anytime." instead of "I already paid" and "Shots never pays or moves money". Rent, autopay and payment dates gain the bill keeper line. This is correct on iPhone too.
- **Act screen.**
  - `SAMPLE_MODE` is the constant `false` in `src/lib/sample-mode.ts`, so `live` and `result` reduce to the old expressions.
  - Moving the `ordering` state above the effect keeps the hook order stable.
  - `focusScreenHeading` is the native no-op in `route-focus.ts`, both in the effect deps and in PizzaOrderFlow's `setTimeout`.
  - The EU 261 claim is hidden from Today in FIXTURES builds only. It is still reached from FlightStatusView's "Start an EU 261 claim", which has no platform guard.
  - "Reply to Mom" is shown only in fixture builds, and the Messages composer it opens still needs Send.
- **Albums.** `errorText` shows the server's ConvexError sentences: TOO_MANY_SORTS and SORTS_PAUSED. Both are platform-neutral.
- **Ask with a null `questionId`.** A refused question (the cap) is not saved, so the answer stays as the pending row until the next question. Nothing dereferences the id on native.
- **Delete everything.** `endOtherSessions` leaves the current device signed in, so an iPhone that deletes does not fall into a new anonymous account.
- **Sample takenAt.** `preview.ts` and `fixtureAsk.ts` now read `demoById(...).takenAt`. `rooms/demo` pulls in only `expo-asset`, `expo-router` and app modules, with no web APIs. They are used in FIXTURES only.

### Pass 3 status (16:21 PST)

L1 and L2 fixed (a short iPhone toast; the auto-read alert says the delete is under way). L3 left: it affects demo/TestFlight fixture builds only, never the public site or a real iPhone library.
