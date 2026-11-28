# QA pass 4: Shots web (sample mode)

Tested 2026-11-28 against http://localhost:4173/shots/ with Playwright Chromium. Viewports were 390x844 (iPhone UA, touch) and 1280x800, in light and dark. Scripts and screenshots are in `/tmp/claude-0/qa4/` (`walk.js` is the regression walk, `t*.js` are the targeted tests). No repo file was edited. Real mode (backend unreachable) was not retested.

**Summary: 1 Major and 4 Minor findings. Console and page errors: 0 in every run. No "Something went wrong". No dead buttons found. No Pay, Send or Book button anywhere (the only match is the shot titled "Book recommendation" in Chats).**

## Major

| # | URL and steps | Happened | Expected | Screenshot |
|---|---|---|---|---|
| 1 | `/shots/shot/demo-15?sample=1`, tap Move (any viewport, light or dark). Inspect the four `role=radio` rows. | None of the radios has `aria-checked` or `aria-selected` in the DOM (attributes are only `role`, `tabindex`, `class`, `style`). The current room ("Money") and the picked room are visible only as a drawn dot, so a screen reader cannot tell which one is chosen. The roving tabindex and arrow keys work. Cause: `src/components/rooms/MoveSheet.tsx` passes `accessibilityState={{ selected, checked }}`, and react-native-web 0.21 does not map that to ARIA. | `aria-checked` true/false on each radio. Use the `aria-checked={on}` prop. | `/tmp/claude-0/qa4/move-d.png` |

## Minor

| # | URL and steps | Happened | Expected | Screenshot |
|---|---|---|---|---|
| 2 | `/shots/shot/demo-08?sample=1` (any sample shot). Move, pick Ideas, "Move to Ideas". | The sheet closes, focus returns to Move, and "This is a sample, so it stays put." is added below "Share this screenshot". At 390x844 it sits at y=753-771, under the sticky Add-to-Calendar footer. At 1280x800 it is half hidden (y=693-711). The user sees nothing happen unless they scroll. | The note is visible without scrolling (or scroll to it or announce it). | `/tmp/claude-0/qa4/m-move-note.png`, `/tmp/claude-0/qa4/d-light-a3-moved.png` |
| 3 | `/shots/act/mom-pizza?sample=1` (also flight-eu261, bill-willow-grid, concert-calendar), keyboard: Tab to "Review text to Mom", Enter, then "Draft reply to Mom". | Focus falls to `<body>` after each step because the pressed button is replaced. The keyboard user restarts from the top. Same on `/shots/ask?sample=1`: Enter on a question blurs the input to `<body>` on desktop and mobile, so text typed while the answer loads is lost. Tapping a suggestion chip also lands on `<body>`. (Today removal and route changes are fine.) | Move focus to the new step heading, or keep it in the Ask input. | `/tmp/claude-0/qa4/m-light-flow-mom-pizza-1.png`, `/tmp/claude-0/qa4/d-light-ask2.png` |
| 4 | `/shots/shot/demo-15?sample=1`. Stub `navigator.share` to reject with a plain `Error("boom")`, or deny the clipboard, then "Share this screenshot". | The note reads "Sharing isn't available in this browser." even though the browser has a share sheet that failed. (Cancelled share is silent, success is silent, and with no share sheet it copies and says "Copied the title and summary." These are all correct.) | A "didn't work, try again" note for a real share error. | `/tmp/claude-0/qa4/d-light-share2.png` |
| 5 | `/shots/today?sample=1`. Dismiss the first four cards (I already signed up, Already done, then Not now on rows). | The hero is "Energy bill" (Add due date to Calendar) while the first row underneath is "Your Willow Grid bill is due Nov 21." for the same bill. The same bill shows twice on screen, and the header still says "3 for today". | Do not list the hero's bill again, or make the count match. | `/tmp/claude-0/qa4/d-light-today-empty.png` |

## Checked and working

- **Escape closes one layer.**
  - Settings, then About, then Escape twice: About closes to Settings, then Settings closes to Today. Same for Settings then privacy ("More about your screenshots", now a real link to `/privacy`).
  - Zoom over an act (mom-pizza, flight-eu261): the first Escape closes only the zoom and focus returns to the thumbnail. The second closes the act.
  - Zoom over a shot page: the first Escape closes the zoom, with focus back on "Open full size".
  - Move over a shot page: the first Escape closes the sheet and focus returns to Move.
  - Cold-open `/about`, `/bring`, `/recover`, `/privacy`, `/settings`, `/remind/demo-01` and the acts all close on Escape. Pressing Escape twice never skips a layer.
  - 390 and 1280, light and dark.
- **Today.** Removing a card with the keyboard (Enter on "I already signed up", "Already done", or "Not now") moves focus to the next card's heading or its Open button. No focus fall to `<body>`.
- **Row ⋯ menu.** One menu at a time (opening a second closes the first), `aria-expanded` is correct, and Escape and an outside press close it. Escape returns focus to the ⋯ button. Keyboard path: Enter on ⋯, Tab, Enter on "Not now" works.
- **Move sheet.** Column width (528 px at 1280, 358 px at 390), the current room is marked, arrow keys move between rooms, and the button reads "Pick a room" then "Move to Ideas". (aria-checked is Major 1.)
- **Hidden routes in sample mode.** `/upgrade`, `/import` redirect to Today; `/room/unknown` and `/room/nope` redirect to Rooms; `/album/x` shows "I can't find that album." with "Back to Rooms".
- **Copy.** "Not now" everywhere (zero "Not today" across all routes and 24 shots). Settings links to `/privacy`, and "Report a problem" opens the GitHub issues page in a new tab.
- **Ask.** The first suggestion is "What's due this week?" and it lists Pottery, Energy bill and Lantern Build with three source cards that open `/shot/demo-01` etc. The hidden live region (1x1 px, `aria-live=polite`) announces "Answer: …". Focus is not stolen while typing, including after a soft route change.
- **Act thumbnails.** mom-pizza and flight-eu261 open the zoom with no crash. bill-willow-grid opens `/shot/demo-15` and concert-calendar opens `/shot/demo-03`.
- **Share.** With no share sheet it copies the title and summary and says so. A cancelled share is silent. A successful share calls `navigator.share` once.
- **Route focus.** Today to Rooms to room, back and forward, and Ask all focus the new h1. Typing in the `/recover` field survives a soft route change.
- **Acts.** All five flows walked to the end, every one labelled "Sample … Nothing was sent / added", "Would be: claim sent". No Pay, Send or Book CTA.
- **Regression walk** (4 combinations: 390 and 1280, light and dark): Today, Rooms, Ask, all rooms (deadlines, chats, money, ideas, unsorted, all), Settings, About, Privacy, Bring, Recover, Remind, 5 acts, Welcome, and `/shot/demo-01` to `/shot/demo-24`. On each shot Share, Mark as done, Move then Cancel, and Add to Calendar were clicked, with 0 console errors, 0 crashes, no horizontal overflow and no dead buttons. The only truncation is the intended ellipsis on "Visa photo appointment" in room cards.

## Status (09:37 PST)

Fixed: 1 (aria-checked on the Move radios), 2 (the sample Move note sits under Filed in), 3 mostly (the Ask input keeps focus after Enter; an act step change moves focus to the sheet heading, except the edit-to-confirm change inside one step), 4 (a real share error says try again), 5 (a draft about a screenshot already on Today is hidden). Checked in a browser; smoke test passes.
