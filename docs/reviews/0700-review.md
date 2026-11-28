FOR THE MAIN SESSION: read this and fix the BLOCKER and MAJOR findings.

# Fresh-eyes review, 07:00 PST (relay session)

Who: a friend who got the link in a group chat and opened it on an iPhone, with no context.
How: `finish` at `ebe44b7`, `npm ci`, `EXPO_BASE_URL=/shots npm run build:web`, `dist/` served under `/shots` by a local
server that behaves like Pages (`<route>.html`, `<route>/index.html`, then `404.html`). Headless Chromium at 390×844, iPhone
user agent, touch, light and dark. Every flow below was tapped through, not read. `npm test`: 81 files, 662 tests green.

Not reachable from this sandbox (proxy 403): `wandering-salamander-695.convex.cloud` and `www.rding.dev`. So real mode was
walked up to the network: choose, de-dup, "Read 2 screenshots", then the offline path. Reading, real rooms, real Ask, recovery
link and a real delete were not run.

## BLOCKER

None found.

## MAJOR

### M1. Sample flows open the friend's real Messages and Mail
- Where: `src/app/act/[id].tsx:119` (`const live = fixture || openLabels[page.step];`, then `runEffect` at line 122).
- What they see: in sample mode, Today → "See reply" → "Review text to Mom" → "Draft reply to Mom" navigates to
  `sms:&body=Which%20pizza…`, so on an iPhone the Messages app opens with that text to nobody. The flight claim does the same
  with `mailto:claims@northwind.example` (signed "Alex Rowan"). Back in Safari the screen says "Sample: Mom would get this.
  Nothing was sent." / "Sample: Mail would open with this draft." The calendar sample, by contrast, adds nothing and says so.
  Seen in the run as `requestfailed: sms:&body=…` and `mailto:…` (headless can't open them; Safari will).
- Why it matters: sample mode stops being plainly sample (HANDOFF D3, rule 8) and throws them out of the app on the first flow.
- Smallest fix: never run the effect for the sample on the web, e.g.
  `const live = (fixture && process.env.EXPO_OS !== "web") || openLabels[page.step];` (or check `SAMPLE_MODE`). The done copy
  already describes what would have happened.

### M2. "I already signed up" on the first Today card does nothing in sample mode
- Where: `src/app/(tabs)/today.tsx:136` (`run` returns early when `demo`), reached from `act()` lines 149–155 for
  `done`/`keep`.
- What they see: the hero card's second button, the first thing they'd try after "Add to Calendar", gives no change and no
  message. (On the screenshot page, "Mark as done" in the sample does answer: "Marked done. Kept in Deadlines. Undo".)
- Smallest fix: in `demo`, treat `done`/`keep` as `skip(item)` plus a one-line note ("Sample: marked done here only."), the
  same way the screenshot page fakes it.

### M3. Ask puts bill copy on receipts and boarding passes
- Where: `src/components/ask/AnswerBlock.tsx:137` and `:140` use `shot?.category === "money"` as "is a bill";
  `src/components/today/HandfulRows.tsx:10` uses `item.keeper === "penny"` the same way. The screenshot page already does it
  right: `src/app/shot/[id].tsx:189` (`category === "money" && isDeadline(primary.what)`).
- What they see: Ask "how much was the coffee" → big green "Add due date to Calendar", "Reminder Sun 6:01 PM, an hour before
  it's due. Shots never pays or moves money." for a receipt already paid. The starter chip "What are my flight details?" →
  "Add due date to Calendar … the day before it's due. Shots never pays or moves money." for a boarding pass. The same
  screenshot's own page says "Add to Calendar" / "Your calendar does the reminding". A starter question giving nonsense copy
  is the moment a friend decides the AI is dumb.
- Smallest fix: compute `money = shot?.category === "money" && isDeadline(reminder.date.what)` (import `isDeadline` from
  `src/components/rooms/format.ts`) and pass it to both `calendarLabel` and `calendarCaption`; same test in HandfulRows.
  Also don't offer a reminder for a receipt's purchase date (the coffee one is "today" on the sample clock).

### M4. "Delete from Shots" on the "Remember this?" card is a dead button on the web
- Where: `src/app/(tabs)/today.tsx:252` → `confirmRemove` (line 157) → `Alert.alert`. In react-native-web `Alert.alert` is
  an empty function (`node_modules/react-native-web/dist/exports/Alert/index.js`). The `⋯` menu is safe on the web (Row.tsx
  shows its inline list), but this card isn't.
- What they see (real mode only, so not run here): a week later Today shows an old screenshot; "Delete from Shots" does nothing.
- Smallest fix: on the web, `if (WEB) { if (window.confirm(title + " This takes it out of Rooms, Ask and reminders.")) run(...) ; return; }`
  inside `confirmRemove`, like `settings.web.tsx:90` does for sign-out.

### M5. Check on a real iPhone: does the Home Screen app see the Safari tab's account?
- Where: `src/lib/kv.web.ts:1` ("localStorage, which survives reloads and Add to Home Screen") and the WayBack card
  `src/components/today/WayBack.web.tsx` ("Add Shots to your Home Screen so Safari keeps your screenshots here").
- Risk: iOS has kept Home Screen web apps' storage separate from Safari's. If that still holds on current iOS, a friend who
  reads their first screenshots in Safari, then follows our own card and opens Shots from the Home Screen, lands on Welcome
  with an empty library (the old one is only reachable by a recovery link they were never told to make). Not testable
  headless; if true it is a BLOCKER for the advertised "Add to Home Screen" path.
- Smallest fix if confirmed: make the card's steps "1. Make your link (button) 2. Add to Home Screen 3. Open Shots there and
  paste the link", or have the card navigate to a start URL carrying a one-time recovery token before they tap Share, so the
  saved Home Screen icon signs in as them. Add the check to "Needs Ryan".

## MINOR

1. "1 more due this week · Money →" opens Rooms, not the Money room. `src/app/(tabs)/today.tsx:242`. Fix: when
   `budget.week.rooms` has one entry, `router.navigate("/room/<key>")`.
2. Ask "what did mom say" → "That isn't in these sample screenshots", while Today's top row is "Mom asked about pizza". The
   act scenarios (pizza, flight claim) aren't in the sample index. `src/components/ask/sampleSearch.ts:41`. Fix: add the
   scenarios' `why`/`noticed` as rows, or keep Mom/NW 88 out of the starter-adjacent wording.
3. Two NW 88 stories at once: "NW 88 to San Francisco is running late … live status, delayed 45 min, lands 3:25 PM"
   (`src/lib/act/scenarios/flightStatus.ts:20`), and after "Not now" on it, "Your flight home was 6 hours late … NW 88 Nov 14
   … €600" (`delay.ts`). A friend reads that as the same flight. Fix: give one of them a different flight number.
4. Sample pizza tracker says "Arrives around 3:37 PM" (real clock in the sandbox) for Mom's 5:02 PM "tonight" text.
   `src/components/act/PizzaOrderFlow.tsx:115`. Fix: show "In about 32 min" or base it on the sample clock.
5. Same screenshot, two saved dates: Ask card "saved Nov 14" (`AnswerBlock.tsx:85`) vs its page "Saved Nov 7" / "Saved Nov 5"
   (`src/app/shot/[id].tsx:87`). Fix: one clock for both (the page's).
6. Boarding pass is filed in Money ("It's a travel document"), under Penny's line "I keep prices and receipts", and listed under
   Money → Coming up. `demo-screenshots/manifest.json` (14-boarding-pass). Fix: move it to Deadlines in the manifest (room
   counts stay 24).
7. Welcome's hero sample says "Sign-up closes Nov 20 · Closes Friday" with no sample date; opened on Nov 28 it reads as already
   closed. `src/app/welcome.web.tsx:39`. Fix: label "Sample · it's Sun, Nov 15 in here", as the banner does.
8. Import screen shows an empty line where the count goes until progress loads. `/import` right after "Read 2 screenshots".
   Fix: render nothing or "Starting…" until the count exists.
9. After a click, the Ask tab shows a black rectangular focus outline (screenshot of `/ask`). Fix: `:focus-visible` only in the
   web tab bar (`src/app/(tabs)/_layout.web.tsx`).

## Checked and fine

First open (Welcome, light and dark), "See it work", Today's three, Remind sheet (Calendar app / Google Calendar: sample says
nothing was added), pizza flow end to end (draft, edit, confirm, order preview, "Sample order. Nothing was ordered or paid.",
Done removes it from Today), flight status and EU261 claim screens, "Not now" in the ⋯ row menu, Rooms (6+5+6+6+1 = 24, same
as Ask), Money room groups, Unsorted with Move, screenshot page and "Mark as done" + Undo, Ask (energy bill, Wi-Fi, flight,
off-topic answer with working chips), Settings in sample, "Use your own" banner → choose screen, picker opens multi-select,
exact duplicate skipped (3 picked → "2 screenshots chosen"), "Read 2" → reading screen → "Can't reach Shots … Nothing you
chose was sent" with "Look around with sample screenshots", unknown address → "There's nothing at this address". No console
errors in sample mode.

## Status (15:39 PST, app session)

M1 fixed (the web sample never opens Messages or Mail; checked in a browser: no sms:/mailto: request). M2, M3, M4 were fixed earlier today (QA-2 #7, REVIEW-2 M2 and the bill rule, REVIEW-3 H2). M5 needs an iPhone (docs/RYAN-CHECKS.md step 10).
