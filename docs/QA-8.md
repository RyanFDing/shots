# QA pass 8: service worker, loading screen, sample, desktop pass

Build served at http://localhost:4173/shots/ (sw build `fa816dd07ece`). Playwright 1.63 (Chromium), no repo file edited. Scripts and screenshots: `/tmp/claude-0/qa8/`.

Run: 390x844 (iPhone UA, touch), 1280x800, 1440x900, each light and dark; every main route, `room/*`, `act/*`, `remind/*` and all 24 `shot/demo-01..24` (330 page loads); widths 560, 599, 600, 601, 640, 660, 700, 900; wheel, hover, keyboard, offline, share target, loading screen.

**No Major findings.** No console or page errors anywhere in sample mode (the only errors seen are the Convex websocket on non-sample pages, as in QA-7). No horizontal scroll at any width. No Pay, Send or Book button anywhere (see "checked and fine").

## Minor

**1. The "⋯" menu on a Today row opens out of sight.**
- Steps: open `/today?sample=1` at 390x844 (or 1280x800). Tap or click "⋯" on "Mom asked about pizza." (the first Ready row).
- Happened: the button gets its grey circle and `aria-expanded=true`, but the options ("Not now", "Open") render below the row, behind the tab bar, and nothing scrolls them into view. It looks as if the tap did nothing. Scrolling down shows them.
- Expected: the menu visible, or the row scrolled into view.
- Screenshots: `/tmp/claude-0/qa8/more_m.png` (after tap), `/tmp/claude-0/qa8/more_m_scrolled.png` (after scrolling).

**2. Wheel from the margins does nothing at some heights.**
- Steps: 1280x800. Move the pointer into the left or right margin (x=100) and wheel down, at different heights. Routes Today, Rooms, shot (`shot/demo-01`).
- Happened: the column scrolls at y=60 to 730, but not at y<34 (the sample banner height), nor at y>~745 on Today and Rooms (tab bar height), nor y>~690 on a screenshot page (sticky "Add to Calendar" bar). Measured scrollTop after a 120px wheel: Today y=15:0, 400:120, 775:0; shot y=400:120, 700:0.
- Cause: `WebFrame` looks for a scrollable ancestor of whatever sits in the column at the pointer's height; the banner, tab bar and sticky bars are not inside the scroller. The same happens on Ask at the height of the input and chips when the thread overflows.
- Expected: the column scrolls wherever the pointer is in the margin. Fix: use the biggest scroller, or a fixed y such as the column's middle.
- Screenshot: `/tmp/claude-0/qa8/s_d1280_light_today.png` (tab bar zone at the bottom).

**2b. In the other direction, wheel and trackpad scrolling is right.** Inside the column the delta is applied once (300 gives 300, 20 small deltas of 15 give 300; no double scroll, window scrollY stays 0). Margin wheel matches inside wheel. The Ask thread scrolls on its own, and from the margin too, and does not chain to the window at either end. With the zoom viewer open, margin wheel does not scroll the page behind. (Not a finding; listed here with the cause of 2.)

**3. Hover feedback exists only on filled and outline buttons and on role=link/tab/radio.**
- Steps: 1280x800 on `/today`, `/rooms`, `/settings`. Hover (pixel-compared before and after, light and dark): "Add to Calendar" and the tabs change; "I already signed up", "Wrong? Fix it", "See reply", "⋯", the Settings circle, the room cards, the rows, "About Shots" and the Settings "×" do not, although the cursor is a pointer.
- Expected (per the afternoon's change): rows and room cards at least look hoverable. These are `role=button` Pressables, which the CSS selector (link/tab/radio) and `PsstButton` do not cover.
- Screenshots: `/tmp/claude-0/qa8/s_d1280_light_rooms.png`, `/tmp/claude-0/qa8/s_d1280_light_today.png`.

**4. Focus ring on the first and last tab is partly cut off.**
- Steps: 1280x800, `/rooms`, Tab to the "Today" tab, then the "Ask" tab.
- Happened: the 3px ring is visible on two sides only (Today: top and right; Ask: top and left). The outer side is clipped by the column's `overflow: hidden` and the bottom by the window edge.
- Expected: a full ring (inset ring or offset 0 on the tab bar).
- Screenshots: `/tmp/claude-0/qa8/kb_tabbar_today_1280.png`, `/tmp/claude-0/qa8/kb_tabbar_ask_1280.png`.

**5. Loading screen: the "slow" line is announced at once, and it never changes if the script fails.**
- Steps: block `/_expo/static/js/**` and open `/shots/?sample=1`.
- Happened: the page shows "Opening Shots…" and, from 8 s, "Still opening. A slow connection can take a minute." (appears at 8 s in light and dark, phone and desktop: checked). But the line is only `opacity:0` for the first 8 s, inside `role=status`, so a screen reader hears "Still opening…" immediately. If the script fails to load (rather than hangs), the same text stays forever with no retry or error.
- Expected: `visibility:hidden` until 8 s (animate visibility); some fallback after a script error.
- Screenshots: `/tmp/claude-0/qa8/boot_light_390_3s.png`, `/tmp/claude-0/qa8/boot_light_390_9s.png`.

**6. Settings: "More about your screenshots" is indented 16px further than the Privacy lines above it.**
- Steps: `/settings` at any width. Text starts at x=394 (dark 1280 capture) for the Privacy lines, 410 for the link.
- Screenshot: `/tmp/claude-0/qa8/s_d1280_dark_settings.png`.

**7. Today rows have two stops for the same target.**
- Steps: Tab on `/today`. Stops 7 and 8 are "Open Mom asked about pizza." (thumbnail) and "Mom asked about pizza. Draft reply…" (title); same for the NW 88 row (10, 11). Both open the same place; each row costs 3 stops with "⋯".
- Expected: thumbnail not focusable (`tabIndex=-1`) or merged with the title.
- Screenshot: `/tmp/claude-0/qa8/kb_today_3.png`.

**8. Sample screenshot 22 shows the old name "Ask Psst".**
- Steps: `/shot/demo-22?sample=1`. The mock chat header in the image reads "Ask Psst" (product is Shots). Picture content, not app text.
- Screenshot: `/tmp/claude-0/qa8/s_d1280_light_shot-demo-22.png`.

## Checked and fine

- **Service worker.** Install precaches the shell (`/shots/`) and 81 hashed files; the page cache is `shots-pages-fa816dd07ece`. After one online visit plus ~10 s: offline reload of Today works (`off_today.png`); offline direct opens of `/room/deadlines`, `/shot/demo-05`, `/shot/demo-12`, `/shot/demo-20`, `/shot/demo-24`, `/ask`, `/settings`, `/welcome`, `/about` and an unknown path (404 screen) all render, images included (`off_demo-20.png`, `off_roomall.png`: 0/12 broken images). Fonts load offline (4/4). Offline Ask answers from the sample. Offline `/today` without `?sample=1` lands on Welcome (by design since QA-1). Share-target POST (fetch and a real form navigation) is answered with a 303 to `/bring?shared=1`, the file is kept in `shots-share`, and Choose screenshots opens (`sw_share.png`). Online, Today is network-first. A 404 is not cached.
- **Sample prefetch.** About 26 image requests within 10 s of loading the sample; Welcome (non-sample) loads 1 image only.
- **Sample flows never open Messages or Mail.** "See reply" then "Review text to Mom" then "Show the sample reply" shows "Sample: Messages would open with this reply for Mom. Nothing was sent." Then the sample order says "Sample order. Nothing was ordered or paid." and "Would be: Confirmed / In the oven / On its way". No `window.open`, no `mailto:`/`sms:` link was triggered (hooked in the page). Calendar buttons say "This is a sample, so nothing was added." Wording matches what happened everywhere I clicked (`g_samplereply_late.png`, `g_preview.png`, `g_calapp.png`).
- **No Pay, Send or Book button.** Every `button`, `a` and `role` control scanned on all routes in all six configs: matches were only content ("Book recommendation", "Lamp order", "Open full size: Book recommendation"). Order screen buttons: "Preview the order · $24.75", "Done". Review screens: "Review text to Mom", "Review email", "Review event". "Pay with Apple Pay" is a line of the sample order, not a control.
- **Tab bar.** 560, 599, 600: label below icon, bar full width (no column frame at 600 and under). 601, 640, 660, 700, 900: label beside icon, 55px high, column 560 wide and centred (601: 21px margins). No overlap or clipping.
- **560 to 700 layouts.** Today, Rooms, Ask, Settings, Welcome, a room, two screenshots, two act pages, About: no overflow, no cut text, no horizontal scroll (`w601_today.png`, `w640_ask.png`, `w700_settings.png`).
- **Welcome.** Centred, no column edges, at 601, 640, 1280, 1440, light and dark (`s_d1440_dark_welcome.png`); phone fine.
- **24 sample screenshots.** All load in all six configs with detail text, filed-in row, correct footer button (Add to Calendar, "No date to add" or "Nothing to add"). The crop starting 6% down no longer shows a status bar; one-line titles truncate with an ellipsis only on "Visa photo appointment" in room rows (intended). Contact sheets: `sheet_a.png`, `sheet_b.png`.
- **Keyboard.** Every interactive element reachable in a sensible order; 3px blue ring on all buttons, links and tabs and the textarea; Ask input shows its own border ring; Tab leaves the page after the tab bar and returns to the "Use your own" banner. See also 4 and 7.
- **Touch (iPhone UA).** Drag scroll works on Today (max scroll reached); wheel works; the margin listener is not active at phone width. Hover does not stick after tapping (`hover:hover` false).
- **Dark mode.** No unreadable text or missing contrast seen on Today, Rooms, Settings, Welcome, act pages, shots.

## Status (17:27 PST, app session)

Fixed: 1 (an opened row menu scrolls into view), 2 (margin wheel aims at the column's middle, so the banner, tab bar and sticky footer heights scroll too), 3 (rows and cards get the hover rule; the app's own buttons are marked and keep their own hover), 6 (Settings link aligned), 8 (demo-22 says "Ask Wren", image re-rendered). For lane S3 (accessibility): 4 (clipped focus ring on the first and last tab), 5 (the loading screen's slow line is in the status region from the start), 7 (two focus stops per Today row).

Update 18:21 PST (main session, lane S3 paused): 4 and 7 fixed in `0c59a09` (tabs draw an inset ring; a draft row's title leaves the Tab order when its chip opens the same place, so Today goes from 14 stops to 12 before the tab bar). 5 was already fixed by lane S3 (`63d0643`: the slow line is `visibility:hidden` until 8 s). Checked with Playwright at 1280x800.
