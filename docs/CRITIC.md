# CRITIC: screen-by-screen score against D9 and PRO-BAR

2026-11-28, from the 90 PNGs in `docs/screens/` against HANDOFF D9 and PRO-BAR.

**Overall: 5.5/10.** The token system mostly holds. It reads unfinished because of a few plain bugs (an unreadable dark-mode button, a squashed row, text cut off under a sticky bar, a Back pill flush with the edge) and big empty areas on half the screens.

**Fix the evidence first.** The captures come from four builds. `room-*.png` (no suffix) is still the 45f80cc baseline. `ask-notfound` dark, desktop light and desktop dark predate the 26f952f fix. `shot*`, `settings`, `room-chats` and `room-unsorted` are from fa364c4. Recapture from HEAD in one pass.

## Screens

**welcome: 6.** (1) Two filled ink buttons do the same thing: "See it work" in the card (y≈560) and "Try it with sample screenshots" (y≈722). Keep the card as the sample entry point; the bottom pair becomes the outlined "Use my own screenshots" only. (2) There is a ~95px empty band between the card and the buttons (phone y 600–698, desktop 580–654), against the 32px maximum block gap. Stack the buttons under the card in `src/app/welcome.web.tsx`. (3) On desktop the card is 480px wide and the buttons 400px, so the edges don't line up. Use one width.

**welcome-sample-only: 6.5.** Same gap (y 645–758).

**today: 5.** (1) **Dark mode "Add to Calendar" is cream text on amber at 1.6:1** (y≈522). It fails WCAG and the "text on main is always ink" rule. `src/components/today/Buttons.tsx:21` uses `p.ink`; it should use `p.kl`. (2) The Also-today row is broken (`today-full`, y 1070–1150): "NW 88 to / San …", "Tock is / watching the …", "Review live flight sta…". The chip (`maxWidth 160`) squeezes the title column to about 90px. Shorten the label ("Flight status", `src/lib/act/scenarios/flightStatus.ts:35`) or move the chip under the subtitle below 400px (`src/components/today/Row.tsx`). (3) There is redundancy. "Just in" appears in the subtitle and in the pill, the keeper line repeats the headline ("closes Friday" ×2), and the "Ready for you" card is a second hero, not one of two rows. Also, the hero says "Just in · 9:12 AM" while Rooms and Ask say "today, 5:12 PM" for the same screenshot (`src/lib/fixtures.ts:123` against the filed data).

**rooms: 7.** (1) The headline sits about 16px under the banner and there's no `shots.` header or settings button, so it looks like a different app shell from Today. (2) The time is wrong in "Pottery night … today, 5:12 PM" (see Today).

**room (stale baseline): n/a.** It shows the retired layout: date headers styled as titles, one 240px-tall thumbnail per date, and the #EFECE5 backdrop. Delete or recapture.

**room-deadlines: 6.5. room-chats: 6.5.** (1) The Back pill sits at x=0 with no 16px gutter, and on desktop it hangs over the column's left edge. Add `headerLeftContainerStyle: { paddingLeft: 16 }` to `backHeader` in `src/app/_layout.tsx:108`. PRO-BAR wants a chevron plus "Rooms" here, not a pill with retired radius 22 (`src/components/BackButton.tsx`). (2) The cards are about 230px tall, so only 4 fit per phone screen and 2 per desktop viewport, and the bottom titles are cut off at the fold. Use 3:4 thumbnails of about 150px on phone and 3 columns on the 560px desktop column.

**room-money: 5.5.** (1) "Due soon" holds a coffee receipt and a refund dated today, shown in green as if they were due dates. `src/components/rooms/roomGroups.ts:11` counts past and undated items as "soon". (2) The header's Shantell "line" is "6 screenshots.", a count and not a keeper line (D9). (3) The headline wraps to 3 lines and eats 160px.

**room-unsorted: 5.5.** "You decide where each one goes", but the card shows no Move control. Add a "Move" chip per card.

**shot: 5.** (1) **The summary is cut mid-glyph** under the fixed footer ("by Friday, November 20" at y≈690). The footer has no background, hairline or fade (`src/app/shot/[id].tsx` around line 254). Give it a `paper` background, a `hair` top border, and cap the image at about 45vh so the title, summary and "Filed in · Move" show above the fold. (2) The light-mode button has a 1.5px ink border, while the dark one and Today's have none. Two button implementations (`PsstButton` keyed, `design/psst/components.tsx:35`, and `today/Buttons.tsx`) are drifting apart; merge them. (3) The fact rows and provenance PRO-BAR asks for are below the fold on every capture, including desktop at 800px.

**shot-15: 4.5.** Same clipping. The keeper line is generic ("I keep prices and receipts. Unclear amounts stay blank.") instead of being about this bill. The "Open the bill" secondary required by B1 is missing.

**act: 6.** (1) "Review text to Mom" on Today leads to a screen whose button is "Review text to Mom" again, which feels like a loop. Rename this one "Open in Messages". (2) Dismiss controls differ: underlined "Close" here, × on Settings, "Done" on Privacy and Remind, a pill on rooms. Pick the 40px × circle for sheets.

**remind: 3.** This is the weakest screen. There's no headline (D9), a single grey line at the top, a ~550px void, then two buttons and an underlined "Done". Add a `headline` ("Add it to your calendar"), the thumbnail and title, and the keeper line, and put the buttons under them (`src/app/remind/[id].web.tsx:70`; paddingTop 28 is off-grid).

**ask: 6.** (1) The content is bottom-anchored, leaving a 350px empty band at the top on phone and 210px on desktop. Top-align it under the headline. (2) The placeholder "Ask Murmur anything…" is in Shantell, but D9 keeps Shantell for keepers' lines.

**ask-starter: 6.5.** The answer is a raw OCR quote ("It says: 'Rae. Wi-Fi here…'") and the password isn't pulled out. Lead with `maple-sun-84` plus Copy.

**ask-answer: 6.5.** The answer sentence is repeated word for word as the card subtitle. "Wrong date?" is a full 48px outlined button competing with the primary; make it a text button.

**ask-notfound: 4 as captured.** In 3 of 4 captures (old build) "Try one of these:" is followed by 300px of nothing. Current phone-light shows the list, so recapture. The chips cut off at the right edge have no fade mask.

**settings: 7.** (1) Group labels are inset 20px while the cards are at 16. Align them. (2) With `NO_BACKEND` the sample group has no action, so it's a dead end.

**about: 5.** (1) There's no Back or close on the web, only a Figtree "About" title (`headerLargeTitle`, `src/app/about.tsx:15`), so it's a dead end. (2) The ✦ sparkle card (the SF Symbol fallback, `about.tsx:54`) is the most "AI-generated" thing in the app, and the names appear twice: in the card and under MADE BY. Drop the card. (3) "Version 1.0.0" and "Tap a keeper to say hello." are in `ink3`, at 2.6:1 in light mode; use `ink2`.

**privacy: 4.** The three lines from Settings again, then a 550px void and an outlined "Done". Fold it into Settings or add real content (what the model sees, how long things are kept).

**import: 5.** (1) The grey sleeping keepers read as disabled, broken assets, especially in dark mode. Use them in colour, or as one keeper. (2) There's a 330px void, then privacy and the button at the bottom; move them under the copy. The required hint "In the picker: Albums → Screenshots." is missing. (3) "Pick 5" next to "You can bring in 150" is a mixed message.

**recover: 5.5.** The label is left-aligned but the helper is centred. There's a 400px void.

**Contrast and motion summary.** Only one pair fails outright: the dark Today primary at 1.6:1. `ink3` body text is 2.6:1 light and 3.7:1 dark. `ink2` on tints passes (5.3 or more). There are no blank SF Symbol squares. Reduce Motion can't be judged from stills.

## Ten fixes, ranked by impact on first impression

1. Dark-mode primary label: `today/Buttons.tsx:21` should use `p.kl`. Merge it with `PsstButton` so there's one button: 48px, radius 10, no border.
2. Today row: short chip labels or the chip under the subtitle (`Row.tsx`, `flightStatus.ts:35`). Never truncate the title to one word.
3. Shot page footer: `paper` background, hairline, image capped at about 45vh, facts above the fold (`shot/[id].tsx`).
4. Rebuild Remind as a real screen with a headline, thumbnail and buttons under the content (`remind/[id].web.tsx`).
5. Kill the empty bands. Top-align Ask's empty state, stack the welcome, import, recover and privacy CTAs under their content, with at most 32px gaps.
6. Back control: a 16px gutter now, then chevron plus "Rooms" (`_layout.tsx:108`, `BackButton.tsx`). Use one dismiss pattern for sheets (×).
7. Welcome: one sample CTA (the card), outlined "Use my own" below it, matching widths.
8. Money "Due soon" only for real future due dates (`roomGroups.ts`). Give the Money header a real keeper line. One clock for the hero and the rooms.
9. Sample banner: on `fill` with `ink` caption 13/18 instead of an inverted slab that glares white in dark mode, and column-width on desktop (`SampleBanner.tsx`).
10. About and Privacy: add a close control, drop the sparkle card and the duplicate credits, use `ink2` instead of `ink3`, and fold Privacy into Settings or give it content. Then recapture all 90 screens from HEAD.

## Second pass (after fixes)

2026-11-28, from the 80 recaptured PNGs (one build, fe76b2c) against D9 and PRO-BAR.

**Overall: 6.5/10 (was 5.5).** The bugs that read as broken are mostly gone. The things holding it back now are wrong facts in the sample data, one action shown three different ways, and a Money room that still files a coffee receipt as "Due soon".

**Evidence gaps.** The recapture dropped `today-full` and `room-unsorted`, so fix 2 and the Unsorted Move chip can't be seen. Import was captured with a non-iPhone user agent, so the phone capture shows the desktop line ("drop screenshots on this page") and never the picker hint (`bring.web.tsx:167-168`). Recapture those with an iPhone UA.

### Scores (was → now)

welcome 6 → **7.5** · welcome-sample-only 6.5 → **7.5** · today 5 → **6.5** · rooms 7 → **7.5** · room-deadlines 6.5 → **6.5** · room-chats 6.5 → **6** · room-money 5.5 → **5** · shot 5 → **6.5** · shot-bill 4.5 → **5.5** · act 6 → **6** · remind 3 → **6** · ask 6 → **7** · ask-answer 6.5 → **6.5** · ask-notfound 4 → **6.5** · settings 7 → **7** · about 5 → **6.5** · privacy 4 → **4.5** · import 5 → **6** · recover 5.5 → **7** · not-found (new) **3**

### Did the ten fixes land?

1. **Yes.** The dark-mode label is ink on amber, there's one `PsstButton`, 48px with no border.
2. **Partly, unverified.** `Row.tsx` now has `minWidth: 140` and the chip is capped at 104, but no capture shows the rows. The chip now just says "Add" (`HandfulRows.tsx:12`), so add what?
3. **Partly.** Paper footer, hairline and a 45vh image all landed, and the summary reads. "Filed in · Move" and the provenance are still below the fold on all 8 captures. The footer (two-line keeper line, button, caption) is about 150px, 18% of the phone screen.
4. **Mostly.** There's a headline, a thumbnail and the buttons under them. The primary crams "Add to Calendar\nThu 9:00 AM" into a 48px button with no vertical padding. It's ink, while Today's button for the same action is amber, and the 64×88 thumbnail shows only a sliver.
5. **Yes.** Everything is top-aligned. Privacy is top-aligned too, but it's still three lines over 650px of nothing.
6. **Partly.** The gutter is fixed. The bordered "Back" pill (radius 22) is still there, not a chevron plus "Rooms". Dismiss is now × on Settings, Remind, Privacy and About, but Act still shows underlined "Close" (`act/[id].tsx:144`, `act/flight-status.tsx:25`) and Recover shows "Not now".
7. **Yes.** One sample entry, an outlined "Use my own", and 400px widths that match.
8. **Partly.** The clock now agrees (9:12 AM everywhere). Money still lists **Coffee receipt and Refund complete under "Due soon" in green, "Sun, Nov 15"**: dated today counts as soon. The header line is still "6 screenshots." and the headline still wraps to 3 lines.
9. **Partly.** It's on `fill` with an ink 13/18 label, but still full-bleed across 1280px instead of the column width.
10. **Partly.** About has the ×, the sparkle card is gone and the credits appear once. Privacy has no new content and wasn't folded into Settings. The centred "BUILT WITH Expo / Expo Router / React Native…" list reads as a hackathon slide.

### New or newly visible problems

- **The not-found page is unreachable.** `_layout.tsx:85` sends every path that isn't in `NO_ACCOUNT_PATHS` to `/welcome` for a visitor with no account. So `not-found-*.png` shows the Welcome page, with no hint that the link was bad.
- **The sample weekdays are wrong.** Nov 21, 2026 is a Saturday. The app says "Sat, Nov 21" right beside images and summaries that say "Friday, Nov 21": Lantern Build (room-deadlines), Friday dinner (room-chats), and the Energy bill, whose summary reads "due Friday, November 21, 2026" above the fact row "Sat, Nov 21". A judge reading one card sees the app disagree with itself.
- **One action, three renderings.** Today shows amber "Add to Calendar" with the reminder note two blocks below, under "Already signed up". Remind shows an ink button with a two-line label. Ask shows amber "Add to Calendar · Thu 9:00 AM" with a different caption.
- On desktop Welcome, the column hairlines frame a phone-shaped box around a marketing page.

### Next 8 fixes, ranked

1. **Fix the sample weekdays.** In `demo-screenshots/manifest.json` (entries 06, 07, 15), change "Friday, November 21" and "Friday, Nov 21" to "Saturday" in both `summary` and `text`. Make the same edit in `demo-screenshots/src/06-hackathon-post.html`, `07-dinner-chat.html` and `15-utility-bill.html`, and check `32-trial-ending.html`. Regenerate the three PNGs. Add a test that parses every "Weekday, Mon D" in the manifest and checks it against `dates[].when`.
2. **Don't call a receipt "due".** In `src/components/rooms/roomGroups.ts`, add `what` to `Item`. In the "due" grouping, send any item whose `what` doesn't match `/\b(due|clos|deadline|expir|ends?|renew)/i` to `Earlier` when `d <= 0` (and to `Later`, not "Due soon", otherwise). Use the same predicate for `upcoming` in `roomLine` (`rooms/format.ts:104`), so Money reads "6 screenshots. The next one is due Sat, Nov 21." The receipt, the refund and the lamp delivery leave "Due soon".
3. **Make not-found reachable.** In `src/app/_layout.tsx:85`, redirect only known app routes: `const APP_ROUTE = /^\/(today|rooms|ask|room\/|shot\/|act\/|remind\/|keeper)/;` then `if (deferred && !offline && APP_ROUTE.test(pathname)) return <Redirect href="/welcome" />;`. Then recapture `not-found-*`.
4. **Show the calendar action one way.** The button reads "Add to Calendar" with the keeper colour, and directly under it comes the caption "Reminder Thu 9:00 AM, the day before it closes. Your calendar does the reminding." In `remind/[id].web.tsx:98`, change `label={\`Add to Calendar\n${when}\`}` to `label="Add to Calendar" keeper={keeper}` and move `when` into the caption on line 100. In `ask/AnswerBlock.tsx`, drop "· {time}" from the label and use the same caption. In `today/FocusCard.tsx`, put the note directly under the primary button, above "Already signed up".
5. **Fix the shot page order.** In `src/app/shot/[id].tsx`, move the keeper line out of the sticky footer to just above the fact rows, so the footer is the button plus its caption (about 90px). Put "Filed in {room} · Move" directly under the summary. For money, add `<PsstButton kind="text" label="Open the bill" …/>` under the primary (B1). Give the generic `lines.json:137` ("I keep prices and receipts…") a bill-specific line.
6. **One back control and one close control.** Rewrite `src/components/BackButton.tsx` as a chevron plus the previous screen's name ("Rooms", or the room name) with no border, a 44px hit area and `body-strong`. Pull the 40px × circle out of `remind/[id].web.tsx:76` into a `CloseButton`, and use it in place of the text "Close" at `act/[id].tsx:144` and `act/flight-status.tsx:25`.
7. **Clean up the Today hero.** `today/model.ts:176` should return just `count` ("3 for today"), because the pill already says "Just in · 9:12 AM". Rename the row chip in `HandfulRows.tsx:12` from "Add" to "Add date". The keeper line shouldn't repeat the headline. Cut "Pottery night closes Friday." and keep "I already started worrying for you."
8. **Calm the Ask answer.** In `ask/AnswerBlock.tsx:137`, make "Wrong date?" `kind="text"`. Hide the source card's subtitle when it matches the answer sentence. Separately, remove `marginLeft: space.xs` from `SectionLabel` (`settings/rows.tsx:10`) so the Settings group labels line up with the cards.

After that, recapture from one build with an iPhone UA, adding `today-full` and `room-unsorted` back.

## Third pass

2026-11-28, from the 86 PNGs in `docs/screens/` (one build, f4854e9; phone captures use an iPhone UA) against D9 and PRO-BAR.

**Overall: 7/10 (was 6.5).** Nothing reads as broken any more. What's left is mostly content logic: Money still files a flight and a lamp delivery as "Due soon", room headers run on the real clock, and Today has two heroes.

### Scores (was → now)

welcome 7.5 → **7.5** · welcome-sample-only 7.5 → **7.5** · today 6.5 → **7** · rooms 7.5 → **7.5** · room-deadlines 6.5 → **7** · room-chats 6 → **7** · room-money 5 → **5.5** · room-unsorted (first capture since pass 1) **5.5** · shot 6.5 → **7** · shot-bill 5.5 → **6.5** · act 6 → **6** · remind 6 → **7** · ask 7 → **7** · ask-answer 6.5 → **7.5** · ask-notfound 6.5 → **6.5** · settings 7 → **7.5** · about 6.5 → **6.5** · privacy 4.5 → **4.5** · import 6 → **6.5** · recover 7 → **7** · not-found 3 → **7**

### Did the eight land?

1. **Yes.**
2. **Partly.** The coffee receipt and the refund have left "Due soon". The Skyloom boarding pass ("Sun, Nov 22, 6:55 PM") and the Lamp order (delivery Wed, Nov 25) are still in it, in green. The `RECORD` blacklist (`roomGroups.ts:7`) can't catch "boarding" or "delivery", so it needs a whitelist. The header still says "6 screenshots." (new problem 1).
3. **Yes.**
4. **Yes.** Same amber button and caption on Today, Remind and Ask.
5. **Mostly.** "Filed in · Move" and "Open the bill" are above the fold. The fact rows still sit below the keeper line, so the first fact is cut by the footer in all 8 shot captures. The bill's keeper line ("Energy bill is due Sat, Nov 21.") repeats the summary and the fact row; Pottery says Friday three times.
6. **Partly.** There's a chevron with no border, and a × on Act. But every capture says "Back": each was a cold load, which is how a calendar-event link arrives, and then `router.back()` has no history inside Shots.
7. **Yes.**
8. **Yes.**

### New problems

1. **Room header lines use the wall clock.** `room/[key].tsx:116` calls `roomLine(category, rows)` without the sample `now` that line 130 passes to the grid. Every Money date is before Nov 28, so it shows only the count.
2. **Today has two heroes.** "Ready for you" is a 330px card-in-card with "5:02 PM" twice and a second full-width primary.
3. **Act still loops.** Today says "Review text to Mom" and the Act button says "Review text to Mom" again. B1 wants "Draft reply to {name}", which `lib/act/detect.ts:91` already uses.
4. **Unsorted promises a choice it doesn't offer.** It says "You decide where each one goes", but the card has no Move control. Open since pass 1.
5. Ask shows suggestions three ways: a white grouped card (empty state), bare rows (not-found) and pills ("Ask next"). The line "Showing sample screenshots." repeats the banner.
6. Still open from pass 1: Privacy is three lines over about 600px of nothing, About ends in a six-item BUILT WITH list, "Pick 5" sits next to "You can bring in 150", and the desktop banner is still full-bleed.

### Next 6 fixes, ranked

1. **"Due soon" only for things that are due.** In `src/components/rooms/roomGroups.ts`, add `const DUE = /\b(due|closes?|deadline|expir\w*|ends?|renew\w*|registration|sign-?up|appointment)\b/i;`. In the due branch, send future items whose `dateWhat` fails `DUE` to a new bucket `{ key: "upcoming", label: "Coming up" }` placed after "Due soon". Test: only the Energy bill stays in Money's "Due soon".
2. **Room headers on the sample clock.** In `src/app/room/[key].tsx`, compute `const now = demo ? previewToday("td-2", new Date().getTimezoneOffset()).now : Date.now();` once. Pass it to `PhotoGrid` and to `roomLine(category, rows, new Date(now))`. Add `dateWhat` to `rows` and apply `DUE` to `upcoming` in `rooms/format.ts:93`. Money then reads "6 screenshots. The next one is due Sat, Nov 21."
3. **One hero on Today.** In `src/components/act/ActCards.tsx:80`, render `first` as `<ActRow>` like `rest`, so the pizza draft becomes a row with a chip. In `src/lib/act/scenarios/pizza.ts`, set `cta: "Draft reply to Mom"` (B1, which also ends the loop) and `why: "A text from Mom about dinner tonight."`.
4. **Shot page: facts before the keeper line.** In `src/app/shot/[id].tsx`, move the `dates.map(… <Row …/>)` block to directly after the title and summary, above "Filed in". On line 179, stop restating the date for bills: `isBill ? "I'll keep this here until you mark it done."`.
5. **Back from a cold link.** In `src/components/BackButton.tsx`, when there is no `before`, name the target from `route.name` (`room/*` → "Rooms", `shot/*` → "Rooms"). Set `onPress` to `router.canGoBack() ? router.back() : router.replace("/rooms")`.
6. **Move on Unsorted.** In `src/components/rooms/PhotoGrid.tsx`, add an optional `onMove?: (id: string) => void`. When it's set, render a 32px `fill` pill labelled "Move" under the title. `room/[key].tsx` passes it when `!isRoom` and opens the existing `MoveSheet`.

### Is more polish worth it?

After these six (half a day at most), no. That would put the app at about 7.5, and each later point costs more than it buys. Problem 6 is cosmetic and can wait for spare time. What matters more is unverified: picker-to-first-card time on a real iPhone (`AUDIT.md:97` is still unmeasured), 200s and an absolute `og:image` on the deployed URLs, the B2 Home Screen card and the stale-account deletion job, and one real 10-screenshot run through the model. A judge who uploads their own screenshot will judge the reading, not the radii.

## Fourth pass

2026-11-28, from `docs/screens/` at 15bb981 against PRO-BAR Part 1. I read every phone-light and desktop-dark capture.

**Overall: 7.5/10 (was 7).** The content logic is right now: one hero on Today, only the bill under "Due soon", and room headers on the sample clock. What's left is presentation.

**Evidence.** 34 captures are older than the last UI commits: every `ask*`, `settings`, `welcome*`, `recover`, `not-found` and `today-full` capture. `today-full` still shows the retired "Ready for you" card. Their scores carry over. The subset font postdates every capture, but its cmap covers every non-ASCII character in `src/`.

### Scores (was → now)

welcome 7.5 → **7.5** · welcome-sample-only 7.5 → **7.5** · today 7 → **8** · rooms 7.5 → **7.5** · room-deadlines 7 → **7.5** · room-chats 7 → **7** · room-money 5.5 → **7.5** · room-unsorted 5.5 → **7** · shot 7 → **7.5** · shot-bill 6.5 → **7.5** · act 6 → **7** · remind 7 → **7.5** · ask 7 → **7** · ask-answer 7.5 → **7.5** · ask-notfound 6.5 → **6.5** · settings 7.5 → **7.5** · about 6.5 → **7** · privacy 4.5 → **5** · import 6.5 → **7** · recover 7 → **7** · not-found 7 → **7**

### What landed

All six landed. "Coming up" holds the boarding pass and the lamp. Money reads "…next one is due Sat, Nov 21". The pizza draft is a row, so Today no longer loops. Facts come before "Filed in". Back says "Rooms" or "Today" on a cold load. Unsorted has a Move pill. The extras landed too: the remind copy, About without "Built with" (a three-font TYPE list remains), the allowance shown only when low, Privacy's link, and the banner inside the column.

### New problems

1. **The screenshot is an icon.** The cap at `shot/[id].tsx:57` (36% of the height or 280px, shown whole) leaves it about 140px wide and unreadable, so the proof has become decoration. PRO-BAR's provenance line is still missing.
2. **Import has no way back.** There's no close and no "Not now", so after the banner's "Use your own" or a Home Screen launch the sample is unreachable.
3. **The draft row contradicts itself.** "I wrote a reply." sits next to the chip "Draft".
4. **The desktop room grid** fits one row of 256×341px cards above the fold, and Deadlines' third card sits alone. Open since pass 1.
5. **Unsorted with one item** says "where each one goes", and Mote, the Ideas keeper, illustrates "too bare for the keepers".
6. **Privacy.** "Ask a question" is inset 16px (`privacy.web.tsx:21`). Nothing on the web links to `/privacy`, so it isn't worth more time.

### Top 5 fixes, ranked

1. **A readable screenshot.** `src/app/shot/[id].tsx:59`: `const w = colW || h * ratio;`, and line 67: add `contentPosition="top"`. The image is full width, top-cropped and the same height, so the facts stay above the fold. After line 204 add a caption: `` `Saved ${filedWhen(shot.takenAt, clock?.getTime() ?? Date.now(), new Date().getTimezoneOffset())} · Tap to see it all` `` (`filedWhen` from `@/components/rooms/filed`).
2. **Three columns on desktop.** `src/components/rooms/PhotoGrid.tsx:19`: `return width >= 640 ? 3 : 2;` gives 168×224 cells and two rows above the fold. The phone is unchanged.
3. **A way out of Import.** After `src/app/bring.web.tsx:158`: `<PsstButton kind="text" label="Not now" onPress={() => (router.canGoBack() ? router.back() : router.replace("/welcome"))} />`, as on Recover.
4. **The draft chip.** `src/components/act/ActCards.tsx:32`: `label: scenario.steps[0]?.kind === "draft-message" ? "See reply" : chipWord(scenario.cta)`.
5. **Unsorted.** `src/components/rooms/format.ts:118`: `` `…You decide where ${n === 1 ? "it goes" : "each one goes"}.` ``. Then `src/app/room/[key].tsx:130`: `muted={!isRoom}` on `Keeper`.

Then recapture all 86 from one build.

### Worth doing before a public demo?

Yes for 1 to 3: about an hour, and each one shows in the first minute. Fixes 4 and 5 take minutes each. Then stop polishing. At about 8, further points cost more than a visitor will notice. The real risks are still unverified: 200s and an absolute `og:image` on the deployed site (`DECISIONS.md:34`), picker-to-first-card time on an iPhone (`AUDIT.md:97`), and one real 10-screenshot run through the model. A friend who uploads a bill judges the reading, not the grid.

## Desktop pass

2026-11-29, from the `*-desktop-*` captures and the live build at 1280×800 and 1440×900 (Playwright, sample mode), against PRO-BAR Part 1 (M4: a centred column only).

**Desktop: 6.5/10.** The column holds: nothing stretches and the grid uses three columns. But on a laptop the app behaves like a phone: the margins ignore the scroll wheel, nothing reacts to the mouse, and the first page is a phone outline in an empty browser window.

### Measured

- At 1280 wide, 720px (56%) of the window is margin, and at 1440 it's 880px (61%). A wheel scroll there does nothing: Today stayed at `scrollTop 0` until the cursor was inside the column.
- No control has a hover state. There's no `hovered` or `onHoverIn` anywhere in `src/`, and on Welcome, Rooms and Ask a hovered card, row, button or tab changed no style.
- Welcome at 1440×900 ends at y≈640, leaving 260px of nothing below it. Its 400px block also sits 80px inside the 560px hairline frame.
- The tab bar uses 11px labels under the icons across 186px-wide tabs, as on a phone.
- On the shot page, the 280px desktop crop of a 526px-wide capture shows the iOS status bar and the "Photos" nav bar. The flyer itself starts at the bottom edge.

### Top 5 fixes, ranked

1. **Wheel scrolling in the margins.** `src/components/WebFrame.tsx`, after line 10: when wide, add a passive `wheel` listener on `window`. If the target is outside `[role=main]`, take `elementFromPoint` at the column's centre, walk up to the first ancestor with `overflowY: auto|scroll` that can scroll, and call `scrollBy({ top: e.deltaY })`. I checked this injected into Today and it scrolls from the margin.
2. **Hover feedback.** `src/design/psst/components.tsx:30`: read `(state as { hovered?: boolean }).hovered`. On hover, the outline button gets `pal.fill` and the ink button gets `mix(pal.ink, pal.paper, 0.9)`. Pressed keeps today's deeper colour. For cards, rows and tabs, extend the global style at `scripts/web-postbuild.mjs:76` with `@media (hover:hover){[role=button]:hover,[role=link]:hover,[role=tab]:hover{filter:brightness(.96)}}`, and use `1.12` under dark.
3. **Welcome as a page, not a phone.** `WebFrame.tsx:21`: drop the two hairlines when `usePathname() === "/welcome"`. `src/components/onboarding/page.tsx:17`: add `justifyContent: width > 600 ? "center" : "flex-start"` (from `useWindowDimensions`), so the block sits in the middle of the viewport.
4. **A desktop tab bar.** `src/app/(tabs)/_layout.web.tsx:55`: `tabBarLabelPosition: width > 600 ? "beside-icon" : "below-icon"`. On line 63, use `fontSize: 15, lineHeight: 20, marginTop: 0, marginLeft: 8` when wide. The phone layout is unchanged.
5. **Crop below the status bar.** `src/app/shot/[id].tsx:73`: `contentPosition={{ top: "9%" }}`. In object-position terms that skips about 75px of the overflow, which is the status bar, so the 280px window opens on the screenshot's own content. Facts stay above the fold.

Not raised, because each is a product or layout call: the "shots." header missing on Rooms and Ask, Ask's empty middle above a pinned composer, and side margins in a different colour. Then recapture the desktop set at 1440×900 as well as 1280×800.

### Desktop pass status (16:52 PST)

All five applied and checked in a browser at 1280x800: a mouse wheel in the margins scrolls the column; buttons, rows, tabs and radios have hover states; Welcome sits centred with no column edges; the tab bar puts the label beside the icon at 15px when wide; the screenshot crop opens below the status bar (6%; 9% cut the app's title).

## Desktop pass 2

2026-11-29, live build at 1280×800 and 1440×900, light and dark (Playwright, sample mode), across every tab, a room, a screenshot, Settings and three act flows.

**Desktop: 7.5/10 (was 6.5).** All five fixes hold, and Esc and Enter work. What's left is consistency between screens.

### Measured

- The tab headlines sit at three different heights: Today y=110, Rooms y=46, Ask y=58. The "shots." wordmark and Settings exist only on Today, so they vanish when you click Rooms.
- On empty Ask, 330px (at 1280×800) to 430px (at 1440×900) of blank space separates the suggestions from the composer.
- The screenshot crop opens on the source app's nav bar, so "‹ Photos" sits under Shots' own "‹ Deadlines". At 16%, all ten samples I tried opened on their own headline.
- Under a mouse, the shot caption says "Tap to see it all" while the viewer says "Double-click". The pizza flow says "until you tap".

### Top 4 fixes

1. **One header on every tab.** Move `Header` (`src/app/(tabs)/today.tsx:44-90`) to `src/components/today/AppHeader.tsx`. On the web, render it above the h1 at `rooms.tsx:49`, inside a `gap: space.l` View, and above the ScrollView at `ask.tsx:160`, where `paddingTop` at line 164 becomes 0.
2. **Composer under the suggestions.** `ask.tsx:163`: `style={wideEmpty ? { flexGrow: 0 } : { flex: 1 }}`, where `wideEmpty = WEB && empty && width > 600`. Lines 168 and 194: show the suggestions and the count line when `wideEmpty ||` the field is empty, so nothing jumps while typing. Checked in the browser.
3. **Crop below the chrome.** `src/app/shot/[id].tsx:74`: `contentPosition={{ top: windowW > 600 ? "16%" : "6%" }}`. The phone stays unchanged.
4. **Mouse words.** Export `FINE_POINTER` from `ZoomViewer.tsx:11`. At `shot/[id].tsx:91`, use `${FINE_POINTER ? "Click" : "Tap"} to see it all`. At `PizzaOrderFlow.tsx:70`, change the line to "Nothing is ordered until you say so."

Not raised: on desktop the act sheets are full-height pages with an empty lower half. Fixing that needs a dialog presentation, which takes more than 20 minutes.

### Applied (main session, 18:08 PST)

All four, checked in a browser at 1280×800 and 390×844: the "shots." header and Settings sit at y=60 on Today, Rooms and Ask (`src/components/today/AppHeader.tsx`, web only); the empty Ask composer sits under its suggestions; the crop is 16% when wide; "Click"/"Tap" follows the pointer, and the pizza flow says "until you say so". `docs/screens/` recaptured for the three tabs.

Act sheets stay top-aligned on desktop. Each step is a short form read top to bottom, and centring it would move the heading every time a step changes height. A dialog presentation is the real fix and is left for later.
