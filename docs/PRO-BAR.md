# PRO-BAR: make Shots read as a real product

Added 2026-11-28 by Ryan's local session. Everything here is a decision unless marked **OPEN**. All hard rules in `HANDOFF.md` still apply. This file is the checklist for Slice 4 (looks) and reorders some of Slice 2 and 3.

## Ryan's instruction, word for word

> "ok try to make it better and more professional though, like an actual product not some vibecoded crap. like use reverse engineer anything skill on multiple top products (just look up top products and draw from them, or take it from a tier list ranking on x reddit any user based opinions to get some good refernces) and take features, like gui, inspiration, etc."

## How this was made, and how far to trust it

- His local session ran the reverse-engineering tool on the live site (captured about 04:30 to 05:00 PST on 2026-11-28, so **recheck each row against the current build before fixing it**) and on the public, signed-out pages of seven products picked from user ratings and reviews: mymind, Things 3, Linear, Raindrop.io, Matter, Fabric and Captr. Captr is a screenshot organiser rated 4.8 from 156 App Store ratings whose store headline is "Your screenshots, now today's list": a direct competitor. Say so honestly wherever a judge or user would ask.
- Limits: none of the references' logged-in apps were seen; motion was read from CSS only; dark mode was not captured; user-opinion evidence is store ratings, Product Hunt reviews and MacStories, not direct Reddit threads.
- Then Ryan's product psychologist audited the plan. **Part 1 below is the result of that audit and wins wherever it disagrees with the teardown report in Part 2.**
- Take patterns and quality bars, never another product's assets, wording, logo or exact look. Shots keeps its own identity: the four keepers, Fraunces for one headline per screen, Figtree for UI, Shantell Sans for keepers' lines.
- Smallest change that fully works still applies. A row is done when the thing a person sees is right, not when a new abstraction exists.

## Part 1: what to build, in this order

The person to build for: a friend who gets "made this, try it" from Ryan in a group chat, taps it on an iPhone, opens it in Safari, and gives it about ten seconds. Their real fear is "Ryan, or some AI, sees my screenshots", which hold DMs, banking and passwords. A week later they come back only if something outside the site brings them back.

### Order

1. **Ask answers in sample mode** (Part 2 gap 1). A demo that fails on its own suggestion says the AI cannot be trusted with real screenshots.
2. **Welcome shows the working product** (gap 4), with fix B3 below.
3. **Deep links return 200 and the link preview has an absolute image** (gap 5, corrected below). Calendar events and shared links are the only way back on day 2 and day 7.
4. **Today shows at most 3** (gap 2), with fix M2 below.
5. **Privacy lines at the hand-over moment and a Delete that works** (gap 17, fix M3), and the sample banner opens import (gap 14). Both before any real upload is promoted.
6. **One set of verbs** (gap 8), with fix B1.
7. **Clipped tab labels, counts that disagree, headings** (gaps 7, 9, 12). Small, but each reads as broken.
8. **Type, tokens, surfaces, room grid, Ask composer** (gaps 16, 6, 13, 10, 15) using the token set in Part 2.
9. Gaps 18, 19, 20.
10. Desktop: **centring only** (fix M4).
11. Swipe actions: **not built** (fix M1).

### Fixes to the plan (these override Part 2)

**B1. No verb may promise something Shots cannot do.** "Pay {payee}" is out: someone taps it, sees a bill screen, assumes it is handled and misses the bill. Bill → "Add due date to Calendar", with a secondary text button "Open the bill". Message → "Draft reply to {name}" (opens Messages with the text filled in; they still send it). Never use Pay, Send or Book as a button verb. Test: the action labels in the fixtures contain none of those words.

**B2. A person must never lose the ability to delete their screenshots.** On the web the anonymous sign-in lives in browser storage, and Safari clears a site's storage after about seven days without a visit unless the site is on the Home Screen (reported behaviour of Safari's tracking prevention; not re-verified today, so confirm what you can from WebKit's own documentation and write down what you found). If that happens their screenshots sit on the server where they can no longer reach them, and "Delete everything anytime" becomes false. So:
- After a person's first real read, show one non-blocking card: "Add Shots to your Home Screen so Safari keeps your screenshots here. Share → Add to Home Screen." with [Show me how] [Not now]. Dismissing it once is final.
- Make the recovery link or code from `HANDOFF.md` D5 easy to find at the same moment.
- On the server, a scheduled job deletes the screenshots and readings of anonymous accounts nobody has touched for a set number of days (default 30, from an env var). Add this to "For Ryan to review" in `docs/DECISIONS.md`, because it is a product decision taken without him. Test: an untouched account is gone after the period; a touched one is not.

**B3. No dead button on the welcome card.** The whole sample card is one tap target into sample Today, and its button is live and says "See it work".

**M1. No swipe gestures.** Nothing on screen shows a swipe is possible, and an edge swipe in iOS Safari goes back a page. Use visible buttons only: the verb chip and "Not today".

**M2. The cap of 3 must never hide something urgent.** Rank by due date. Anything due within 48 hours always takes a slot. If more than 3 are due, say it: "4 due soon. Showing the first 3." Footer: "2 more due this week · Money, Deadlines →", hidden when there are none. Test: a fixture with 5 items due tomorrow; nothing due within 48 hours is missing from what the person sees.

**M3. Privacy lines.** Use exactly the three lines in the wording section, as plain text with no check marks (a check mark makes "sent to an AI model" look like a selling point). "Reads only the screenshots you choose" is outside the allowed claims; do not use it. Show the lines on the import screen above the picker button and in Settings. "Delete everything" must be a real action before launch.

**M4. Desktop is centring only.** Welcome buttons at most 400px wide, the app column centred. The three-pane layout and keyboard shortcuts in Part 2 are not built now: the first users are on iPhones and it is a large job. Listed under "For Ryan to review" as a later option.

**M5. Import is the picker only.** A web page on an iPhone cannot select "the last 30 days", and reading a batch the person did not choose spends Ryan's money. No "Last 30 days" option.

**M6. Build the running-out moment** (see below).

**Minor.** A not-found answer in sample mode is a fact, so it is plain body text, not the keeper font. "1 of 3 today" can be read as "item 1 of 3": use "3 for today", then "1 done · 2 left". For a Friday deadline the hero button says "Add to Calendar" with a second line "Reminder Thu 9:00 AM, the day before it closes".

### What the plan was missing (build these)

- **The path from the link to "it read my screenshot".** Sample → "Use my own" → one hand-over screen (the privacy lines, how many they can bring in, the picker hint) → the picker → each card read live and filed by its keeper. Target under 30 seconds from picking to the first filed card; time it and record the number in `docs/AUDIT.md`.
- **Ask for a few.** "Pick 5 you saved for a reason: a ticket, a bill, a chat." They pick safe ones, which lowers both the fear and the cost. The iOS picker opens on Recents, so tell them: "In the picker: Albums → Screenshots."
- **Running out.** Show the allowance before the picker. If they pick more than they have left, read up to the cap and keep the rest marked "not read yet"; do not reject the batch. No price at this moment.
- **Coming back without push.** The calendar event is the trigger: its notes hold "Open in Shots: {deep link}" (needs gap 5). The Home Screen icon (B2). When nothing new has arrived, Today says so and puts the picker one tap away; it never replays past-due items. The Web Share Target does not work in Safari on iPhone, so do not count on it there.
- **The link preview in the chat.** `og:image` is currently a relative path (`/shots/icons/icon-512.png`); make it an absolute URL to a real preview image, with `og:title` and `og:description`, and check the built HTML.

### Feature shortlist, decided

| Feature (Part 2 shortlist) | Decision |
|---|---|
| 1. Swipe triage | Never (M1) |
| 2. Source-first answers | Now. The source card shows every time. Context chip later. |
| 3. Pile suggestions | Later. Friends will have 10 to 30 screenshots, not piles. |
| 4. Backlog import | Now, as picker + live progress + a done summary. Never "last 30 days". |
| 5. Desktop three-pane + keys | Not now (M4) |
| 6. Room badges | Later. A badge only for items due within 3 days. |
| 7. Privacy + real Delete | Now, before the first real upload. Drop "App Store label"; this is a website. |
| 8. "2 of 3 done" chip | Later. Only after the first one is done. |

### Wording to use

- Welcome lead: "Shots reads your screenshots and brings back what's due: deadlines, bills, replies you owe."
- Welcome card button: "See it work"
- Import title: "Pick 5 screenshots you saved for a reason"
- Import hint: "In the picker: Albums → Screenshots."
- Privacy, on import and in Settings, no glyphs:
  - "Screenshots go to our server and an AI model to be read."
  - "We don't sell your data."
  - "Delete everything anytime." The line itself is the button, then a confirm: "Delete all your screenshots and readings? This can't be undone." [Delete everything] [Keep]
- Allowance: "You can bring in {N} screenshots." (N comes from the cap settings; never invent a price.)
- Cap reached: "That's all {N} for now. Your {N} screenshots stay here and keep working. {X} you picked weren't read." No keeper line, no apology, no push to buy.
- Sample not-found, plain text: "That isn't in these sample screenshots. Try one of these:"
- Network error: "Couldn't reach Shots. Check your connection." [Try again]
- Empty Today: "Nothing due today." [Bring in screenshots]
- Hero "Remove this reading" → "Wrong? Fix it"
- Footer: "{n} more due this week · {rooms} →"
- Keeper lines elsewhere stay as written. Loading "Looking in Deadlines…" is fine.

Run your own psychologist review on each screen you change, as `HANDOFF.md` rule 10 says; this audit judged the plan, not your implementation.

### Correction to gap 5 in Part 2

The site is on GitHub Pages, which has no rewrites: the `404.html` fallback renders the app but with status 404, which breaks link previews and bookmarks. The fix is to pre-render: static output for the fixed routes and for the sample-mode room and screenshot pages, keeping `404.html` only for unknown paths. Check with `curl -o /dev/null -w '%{http_code}'` that `/shots/today`, `/shots/ask`, `/shots/settings`, `/shots/room/money`, `/shots/shot/demo-01` and `/shots/welcome` return 200 after a deploy. Keep the `vercel.json` rewrite for Vercel.

---

## Part 2: the teardown report (reference; Part 1 wins where they disagree)

File names like `shots-390x844-….png` and notes like "B7" refer to captures and a baseline file on Ryan's Mac that are not in this repo. Each row is written to be actionable without them.

### Verdict

1. Shots breaks its own promises on the first two screens: "Today's handful" shows 8 actionable items (B2), and Ask fails on a question it suggests itself (B1). Those two read as a hackathon build more than any styling does.
2. There is no system under the surface: 7 type sizes on one screen, 4 Fraunces headline sizes across screens, radii 8/10/16/22, off-grid gaps of 6/10/28px, off-token greys, and all headings at h1 (B8, B11–B13).
3. On desktop it is a stretched or boxed phone: welcome buttons ~1250px wide, the app in a 560px column with a phone tab bar (B6). Linear, Raindrop and Matter all show a real multi-pane UI.
4. **Change 1:** make the core promise true. Today shows at most 3 items, and Ask answers every suggestion it shows, or sample mode only offers questions it can answer.
5. **Change 2:** ship the token set below and refactor every screen onto it. **Change 3:** a real desktop layout (sidebar, content column, detail panel), and a welcome screen that shows a working Today card instead of only mascots.

### Gap list (most important first)

| # | Shots now (evidence) | Best reference (evidence) | Exact change for Shots |
|---|---|---|---|
| 1 | Ask: typing the suggested "What's the Wi-Fi password from Mom?" returns "I can't reach your screenshots right now." in 0.6 s (B1, `shots-390x844-967b4da7-08-answer-0.6s.png`) | Fabric: "See proof, not just claims. Every answer shows exactly where it came from." (`fabric…-03-ai-assistant.html`) | In sample mode, every suggestion and every typed question goes to a local sample index (23–24 fixtures) and never to the network. If nothing matches, show the keeper line "I didn't find that in these sample screenshots" with 3 suggestions that do match. Keep the network error ("can't reach") only for real network failures, and add a "Try again" button. A suggestion chip must never produce an error: add a test that runs every chip. |
| 2 | Today lists 1 hero + 2 rows + a "Ready for you" card + 4 more rows = 8 items (B2, `shots-390x2000-88f659fc-03-today-full.png`) | Things Today: one plain list, a "This Evening" split, no extra feeds (`things/…th-today.png`); Matter "Top Picks" is a small fixed set | Cap Today at 3 items in total, counting "Ready for you" drafts. Item 1 is the hero card; items 2–3 are rows. Everything else moves to the rooms, plus an "N more waiting in rooms →" link at the bottom (13/18, ink-2). Subtitle reads "{done} of {n} today". |
| 3 | Desktop: welcome full-bleed (buttons ~1250px wide); app in a `max-width:560px` column on #EFECE5 with the phone tab bar (B6) | Linear: sidebar + content + right panel; Raindrop: collection sidebar with counts + list + reader (landing product shots) | From 1024px up: left sidebar 240px (wordmark; Today / Rooms / Ask; the 4 keepers with room counts; Unsorted; Settings at the bottom), centre column max 720px, screenshot detail as a 400px right panel with no page change. Hide the tab bar. From 640–1023px: single column max 600px, centred, tab bar kept. Welcome on desktop: two columns, copy left (max 480px), live product card right. |
| 4 | Welcome shows 4 mascots and a sentence; no product; top ~45% of the phone viewport is empty (B-first-5s, `shots-390x844-2d752a0b-01-settle.png`) | mymind/Linear/Things/Matter/Captr all show real product UI in the first viewport (notes §2 each) | Phone welcome, top to bottom: keepers row (keep, 64px), H1 (display token), subhead with the 4 rooms as tinted pills (mymind pattern, Shots colours), then a static Today hero card rendered with real components (one sample: Pottery night, the Tock line, the Add to Calendar button disabled with the label "Sample"), then the buttons. No empty band: the vertical gap between blocks is at most 32px. |
| 5 | Every deep link returns HTTP 404 (B5, curl on /today, /ask, /settings, /room/money, /shot/demo-01) | Linear/Matter routes return 200 (inf; not curled for every route) | Add a hosting rewrite so `/shots/*` serves `index.html` with status 200 (e.g. a Vercel `rewrites` entry from `/shots/:path*` to `/shots/index.html`), and confirm with `curl -o /dev/null -w %{http_code}` = 200 on all six routes. |
| 6 | No type scale: Today uses 11/13/15/16/18/20/24px; Fraunces at 38, 30, 25 and 24px; Ask and Rooms stack a 30px Figtree title over a 30px Fraunces headline (B8, B9) | Linear names 6 text and 7 title sizes; Things uses 2 weights; mymind uses 400 almost everywhere (60 vs 2) | Apply the type tokens below. One Fraunces headline per screen, at `headline` (28/32 phone). Drop the Figtree "Ask"/"Rooms" titles; the tab bar already names the screen. Row titles go from 700 to 600. |
| 7 | Tab labels clipped at the bottom edge at every viewport (B7) | Things and native iOS tab bars: 49pt bar + home-indicator inset (inf, platform standard) | Tab bar height = 56px + `env(safe-area-inset-bottom)`; icon 24px; label `tab` token 11/14 600 with 2px gap and 6px bottom padding. Fix the label's font-family/weight conflict (Figtree_700Bold vs weight 500): use Figtree_600SemiBold. |
| 8 | Same item, different verbs: Today says "Add to Calendar Thu 9:00 AM", the detail says "Remind me" / "Reminder Off" (B4) | Captr labels every action as verb + destination: "Open in Maps", "Buy now", "Add reminder" (`captr…-01-landing-tall.png`) | One action vocabulary per item type, used on every screen: date → "Add to Calendar", message → "Reply to {name}", bill → "Pay {payee}", place → "Open in Maps". The detail screen's primary button uses the same label as Today, with the time on a second line in `caption`. |
| 9 | Counts disagree: Ask "23 screenshots brought in", Rooms "All screenshots 24" (B3) | — (basic correctness) | Derive every count from one selector, e.g. `countScreenshots({includeUnsorted:true})`, and use it in Ask, Rooms, room headers and import. Add a test that asserts the sample totals are equal. |
| 10 | Room detail: date headers styled like item titles (both Figtree 700 16/22); one 231px-tall thumbnail per date row, half the width empty (B14, `shots-390x844-36acb906-15-room.png`) | mymind: dense grid of typed cards with badges; Raindrop: list rows (thumbnail, title, excerpt, meta) | Phone: 2-column grid, gap 12px, card = thumbnail at 3:4 ratio (radius 10) + title (`body-strong`, 1 line) + meta (`caption`, the keeper's deep colour for due dates). Group by "Due soon / Later / No date" for Deadlines and Money, by week for Chats and Ideas. Group header = `label` token (13/18 600 ink-2), not the title style. Desktop: 4 columns at 720px. Put a badge top-right for the amount or due date (mymind price-badge pattern). |
| 11 | Today rows end in an icon-only bell + × with no visible text (B-today, `…-03-today.png`) | Captr verb chips and morning swipe triage ("dismiss it, snooze it, or act on it"); Things: rows without per-row buttons | Row = 48px thumbnail · title · room subtitle · one verb chip on the right (pill, 32px tall, `caption` 600). Swipe right reveals the primary action (needs a confirm tap), swipe left "Not today". Keep a "⋯" button holding both actions for keyboard and VoiceOver. |
| 12 | Every heading is h1; one room page has an empty h1; inactive tabs stay in the AX tree (B13) | Linear: 68 focus rules, semantic structure (obs) | Each screen gets one h1 (its Fraunces headline). Sections ("Also in today's handful", date groups, "Privacy") become h2. Remove the empty heading. Inactive tab screens get `aria-hidden` / `display:none` once a transition ends. |
| 13 | Off-token surfaces #F2F2F2 and #EFECE5; Settings mixes a grey card with a white bordered row (B12) | Linear: 4 surface levels, 2 border tiers; Matter: 9 colours total | Replace #F2F2F2 with `fill` rgba(33,29,43,.05) and #EFECE5 with `paper`. Settings: all groups use one style (white `surface-raised`, `hair` 1px border, radius 16). |
| 14 | "Use your own" in the sample banner goes back to the welcome screen (B18) | Linear sign-up: one screen, one filled choice (`linear-390x844-ad517cce-05-signup.png`) | The banner link opens the import step directly (screen-by-screen: Import). |
| 15 | Ask layout: ~300px empty gap, input pinned ~90px above the tab bar, no send button, post-answer chips clipped mid-word (B16) | Fabric composer: context chip + placeholder + send button; Matter: submit arrow inside the field | Composer docked 8px above the tab bar: 48px field, radius 24, placeholder in Shantell ("Ask {keeper} anything…"), a 32px send button inside the field on the right (disabled when empty), a context chip above it ("All rooms ▾"). Suggestion chips scroll horizontally with a 16px leading inset and a fade mask on the right edge. |
| 16 | Mascot avatar inline in the H1 "Tock [img] filed…" breaks word spacing; AX name is "Tock Tock filed…" (B10) | Things: star glyph + "Today" on one row; the glyph sits outside the text | Put the keeper avatar (32px) to the left of the headline as its own column, vertically aligned to the first line. Headline text = "Tock filed a sign-up that closes Friday." Avatar `alt=""` because the name is already in the text. |
| 17 | Privacy text is fine but plain; no contact route | mymind NO-list manifesto; Captr "Private by design · Never sold, never shared. Delete anything, anytime."; Captr review complains support is unreachable | Settings > Privacy: 4 lines, each with a check glyph: "Reads only the screenshots you choose", "Sent to our server and an AI model to be read", "Never sold", "Delete everything anytime →" (a real action). Add "Write to us" (mailto) under More. |
| 18 | No pricing or limits anywhere | Linear "Free · $0 · 250 issues"; Raindrop "Free … Upload 100 MB of files per month"; Things explains App Store pricing in one sentence | Before launch, Settings shows the plan as numbers: "Free: up to {N} screenshots a month, 4 rooms, Ask included." (Numbers are Ryan's call; do not invent them.) |
| 19 | Maskable icon = the "any" 512 PNG (B20) | Linear ships separate `icon_maskable_128/192/512.png` | Export a maskable icon with the glyph inside the central 80% safe zone; list it at 192 and 512. |
| 20 | Two `[expo-notifications] … not yet fully supported on web` warnings on every load (B19) | — | Don't register notification listeners when `Platform.OS === "web"`. |

### Design-token proposal (keeps Fraunces / Figtree / Shantell Sans and the four keepers)

Derived from: Linear's named scale (sizes and tracking that tightens with size), Things and mymind (few weights), Raindrop's tint/deep pairs (which already match Shots' keeper structure), and Shots' existing `psst/tokens.ts` and `motion.ts`, which are kept where they already match the references.

**Type** (px, line-height, tracking; family, weight)

| token | phone | ≥1024px | family / weight | use |
|---|---|---|---|---|
| display | 40/44, -0.02em | 56/60, -0.022em | Fraunces 600 | welcome H1 only |
| headline | 28/32, -0.015em | 34/38, -0.02em | Fraunces 600 | the one headline per screen |
| title | 20/26, -0.01em | 20/26 | Figtree 600 | hero card title, sheet titles |
| body-strong | 16/24 | 15/22 | Figtree 600 | row titles, button labels |
| body | 16/24 | 15/22 | Figtree 500 | paragraphs, answers |
| keeper | 16/22 | 16/22 | Shantell Sans 500, keeper `deep` | one keeper line per screen |
| label | 13/18, +0.01em | 13/18 | Figtree 600, ink-2 | section headers (h2), group headers |
| caption | 13/18 | 12/16 | Figtree 500, ink-2 | meta, dates, helper text |
| tab | 11/14 | n/a | Figtree 600 | tab bar labels |

Retire: 15px, 18px, 24px wordmark (use headline), 25/30/38px headlines, and weight 700 for UI text. Linear's busiest weight is 510 and Raindrop's is 500.

**Spacing** (4-based): 4 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 48 · 64. Side gutter 16 (phone) / 24 (640–1023) / 32 (≥1024; Linear `--page-padding-inline:24px`). Block gap between sections 32; inside cards 12/16. Retire 2, 6, 10 and 28.

**Radii**: xs 6 (badges, inner thumbnails) · sm 10 (buttons, inputs, thumbnails; keep current) · md 16 (cards, setting groups; keep) · lg 24 (sheets, hero card, Ask field) · pill 999. Retire 8 and 22. The Back pill becomes a 40px circle or a plain chevron + text.

**Shadows** (ink-tinted, warm): `hair` = `0 0 0 1px rgba(33,29,43,.08)` (Raindrop uses .5px/.15, Linear 1px) · `low` = `0 1px 2px rgba(33,29,43,.06), 0 2px 8px rgba(33,29,43,.06)` (cards on paper) · `high` = `0 0 0 1px rgba(33,29,43,.06), 0 12px 32px rgba(33,29,43,.14)` (sheets, popovers, desktop detail panel; Raindrop `0 12px 24px .1` + 2px layer) · `focus` = `0 0 0 2px var(--paper), 0 0 0 4px var(--focus)` with `--focus` = the keeper `deep` on keeper surfaces and ink at 60% elsewhere. Linear and Things both use a 2px ring; Shots' current 1px ring at 28% is too faint.

**Colour roles** (from `psst/tokens.ts`, light/dark as already defined)
- Surfaces: `paper` #FBFAF7 / #17151D (page + desktop backdrop), `surface-raised` #FFFFFF / #211E29 (cards, groups), `fill` rgba(ink,.05/.06) (secondary buttons, sunken), `fill-2` .09/.10 (pressed).
- Text: `ink` #211D2B / #F2EFE9, `ink-2` 68%, `ink-3` 42% (placeholder, disabled only). Three tiers is enough (Linear has 4).
- Lines: `hair` 13%, `hair-2` 28% (input borders).
- Keepers: `main` (fills and illustration), `tint` (card backgrounds), `deep` (text and focus on tint). Text on `main` is always `ink`, never white.
- Action: primary button = `ink` fill + `paper` text. A keeper-main primary is allowed on that keeper's own card only, at most once per screen.
- Status: `danger` #A3162B / #FF8A9A. Success uses Penny `deep`.
- Remove: #F2F2F2, #EFECE5, and the legacy `src/design/theme.ts` palette (Nunito / Patrick Hand), so there is only one system.

**Motion** (keep `motion.ts`; add these rules)
- Press feedback 100ms; hover-in 0ms, hover-out 150ms (Linear `--speed-highlightFadeIn:0s`, `FadeOut:.15s`); fades 150ms; layout and collapses 300ms.
- Enter easing `cubic-bezier(.16,1,.3,1)` (keep; same family as mymind's `(.19,1,.22,1)`); exit `(.7,0,.84,0)`; sheets and the desktop detail panel `cubic-bezier(.32,.72,0,1)` at 300ms (Linear drawer curve).
- Nothing in the UI longer than 300ms except keeper moments (`stage` 520, `develop` 700). Things keeps all UI transitions between 100 and 200ms ease-out.
- `prefers-reduced-motion`: movement becomes a 150ms crossfade (already specified as `rm.fade`; make sure web honours the media query).

**Breakpoints and widths**
- < 640: phone, single column, tab bar.
- 640–1023: single column max 600px centred, tab bar, gutter 24.
- ≥ 1024: sidebar 240 + content max 720 + detail panel 400 (slides in over content below 1280; docked at ≥ 1280).
- Reading/answer measure max 640px (Linear prose 624, Things 680). Welcome copy max 480px.

### Feature shortlist (max 8)

| # | Feature | Reference | User-opinion evidence | Size |
|---|---|---|---|---|
| 1 | Morning triage on Today's 3: swipe right = act (with confirm), left = "Not today", "⋯" for both | Captr "dismiss it, snooze it, or act on it"; Things Today | Captr 4.8 / 156 ratings; top review: "I have over 20,000 screenshots … I'm able to actually use all of the things I have set reminders" | M |
| 2 | Source-first answers: answer sentence, then the source card (thumb, title, room, "saved {date}"), one tap to verify; context chip "All rooms ▾ / one keeper" | Fabric Ask | Fabric reviews: answers "with citations back to the source" valued; complaints about inconsistent answers (so show the source every time) | S–M |
| 3 | Pile suggestions in rooms: "3 flight screenshots — keep together?" [Keep pile] | Captr "Italian recipes · Suggestion · Keep list" | Captr 3★ review asks for "batch grouping … create albums of like-kind screenshots" | M |
| 4 | Backlog import: "Bring in the last 30 days" with a found count, progress per keeper, and a done summary | Captr; Matter "Welcome Pocket Readers" migration hook | Captr review: 20,000-screenshot backlog is the job to be done | M |
| 5 | Desktop three-pane layout + keyboard: J/K move, Enter opens, E acts, / focuses Ask, Esc closes the panel | Linear | PH users praise Linear's "hotkeys" and "responsiveness"; "best perceived speed of any web app" | L |
| 6 | Room badges: keeper-coloured badge = due within 3 days, grey count = total | Things sidebar "Today [1] 8" | Things design praise (MacRumors, Sweet Setup, Reddit aggregate) | S |
| 7 | Privacy list + matching App Store privacy label + "Delete everything" as a real action | mymind NO-list; Captr's site/store mismatch as the counter-example | Reddit aggregate on mymind: privacy concerns are the top worry | S |
| 8 | Progress chip in keeper voice: "2 of 3 done today" | Matter "Read 4 more minutes" | Matter: MacStories Selects 2025, 4.6 / 1.3K ratings | S |

**Do not build:** AI model picker (Fabric); collaboration or public sharing (mymind's promise "NO collaboration" is part of its appeal); a recommendations feed of things you didn't screenshot (Captr "daily feed"); press-logo walls or unsourced star ratings; multi-SKU pricing (Matter has 7); highlights/annotations and full-text web archive (Raindrop Pro); a dark glass marketing look; mascots inside functional controls (Fabric keeps characters out of UI chrome).

### Screen-by-screen notes

1. **Today.** Header: `shots.` wordmark (Fraunces 20/24, not a heading) on the left, settings button right (40px circle, `fill`). h1 row: keeper avatar 32px + headline "Tock filed a sign-up that closes Friday." (`headline`). Subtitle `caption`: "1 of 3 today". Hero card: `tint` background, radius 24, padding 16, thumbnail 96×128 radius 10 with `hair`. Right column: time pill (`caption` 600 on white), title (`title`), due date (`body-strong`, keeper deep), keeper line (`keeper`), provenance (`caption`). Below the card: primary full-width 48px button (ink, or keeper main), secondary text button "Already signed up" (no grey slab). Then h2 `label` "Also today", 2 rows (gap #11). Footer link "N more waiting in rooms →". Nothing else.
2. **Rooms.** h1 `headline` "Four rooms." (drop the Figtree "Rooms"). 2×2 tiles: radius 16, padding 16, min-height 156. Name `title`, keeper name `caption` deep, count `body-strong`; due badge top-right (feature 6); keeper art bottom-right 72px, never overlapped by text (B17: move "1 in today's handful" into the badge). Then an Unsorted row, then h2 "Recently filed" with 3 rows max + "All screenshots {n} →".
3. **Room detail.** Header card stays (tint, Fraunces `headline`, one `keeper` line). Remove the duplicate count line ("6 screenshots" appears twice on desktop, `shots-1280x800-d1fe86dc-14-room.png`). Grid per gap #10. Back control: plain chevron + "Rooms" text in the header row, not a floating pill.
4. **Screenshot detail.** Screenshot first at full column width (max-height 60vh, radius 16, `hair`), tap to zoom. Then title (`headline`), summary (`body`), fact rows (label `caption` ink-2 above value `body-strong`; 12px gap; `hair` dividers). "Filed in Deadlines · Because it's a registration deadline · Move" as one row with Move as a text button. The keeper line goes above the action bar. Sticky bottom action bar: same primary verb as Today (gap #8) plus a "⋯" menu. Add provenance: "Read Nov 15, 9:12 AM" (Raindrop exact-timestamp trust pattern).
5. **Ask.** Empty state: h1 `headline` "Ask about your screenshots", one `body` line "Every answer shows the screenshot it came from.", 3 suggestion rows (only ones the index can answer), keeper line + count above the composer. Answer: user bubble (`fill`, radius 16), answer `body`, source card, primary action, "Wrong date?" secondary, "Ask next" chips. While loading: a keeper line "Looking in Deadlines…" in `keeper`, plus a 3-line skeleton under it (`fill`, radius 6, 150ms shimmer, static under reduced motion). Composer per gap #15.
6. **First run (welcome).** Per gap #4. Buttons: filled "Try it with sample screenshots", outlined "Use my own screenshots", both max-width 400px and centred on wider screens. Caption "No app to install and no sign-up." stays.
7. **Import.** Screen title `headline` "Bring in your screenshots". Two choices: "Choose screenshots" (file picker, multiple) and "Last 30 days" (where the platform allows). Faint screenshot thumbnails behind the header at 6% opacity (Matter texture pattern). During reading: one row per keeper with a live count ("Tock · 4 filed"), keeper reveals spaced by the existing `stagger.reveal` 520ms. Done: "{n} read · {u} couldn't be read → Unsorted", primary "See today".
8. **Settings.** h1 `headline` "Settings"; a close button (40px circle, top-right) instead of "Done" text, matching Back. Groups: Sample mode (if active), Privacy (feature 7), Plan (gap #18), More (About, Write to us). One group style (gap #13).
9. **Empty, loading and error states.** Empty room: keeper art 96px + `keeper` line ("Nothing with a date yet.") + one button "Bring in screenshots". Loading lists: skeleton rows (48px thumbnail block + 2 bars at 60% and 40% width). Errors: say what failed and what to do, in `body` ink, with a "Try again" button. Never show an error caused by sample data (gap #1). Offline: a top banner in `caption` on `fill`, "Offline — showing what Shots already read."
10. **Desktop.** Per gap #3 and the breakpoints. Sample banner becomes a 32px strip above the content column only. Keyboard per feature 5, with a "?" shortcut sheet using kbd chips (Linear `--kbd-size:18px`). Hover: row background `fill` at 0ms in / 150ms out.

### Unknowns and limits

1. **Signed-out only.** None of the references' logged-in apps were captured (mymind, Linear, Raindrop, Matter, Fabric, Captr, Things). The in-app patterns above come from marketing product shots and App Store screenshots, which may be staged (inf).
2. **Blocked or missing pages:** mymind sign-up (access.mymind.com) returned CloudFront "403 ERROR" to headless Chrome. Fabric /pricing redirected to /signin in headless Chrome (curl got 200), so its plan wording is missing. All 5 Raindrop public-collection URLs tried returned 404 (curl too), so the "real app grid via public collection" route failed. Things /iphone and /guide redirected to the App Store and a support article.
3. **No scroll action in REA `capture_browser_scenario`** (actions are goto/click/fill/press/select/check/wait). Full-page views used tall viewports (1280x3000/3600, 390x2000) instead of stepped scrolling. Tall viewports can change vh-based layouts.
4. **Motion is measured from CSS only.** JS-driven animation (Framer on Fabric, Reanimated in Shots) was not observed. No video or animation frame capture.
5. **Dark mode not captured** for any product (captures used the default light scheme). Dark-mode statements come from CSS media-rule counts.
6. **Shots computed styles** come from react-native-web atomic CSS in the captured DOM, resolved by a script (`scratchpad/tools/styles.py`). Pixel-based observations are marked as such in the baseline.
7. **User-opinion evidence is thin.** No Reddit thread surfaced directly in search; Reddit evidence is via aggregators (GummySearch, RedditScout). The Fabric evidence is small (31 PH reviews) plus a competitor's blog. The Things ADA 2017 award is from prior knowledge and was not re-verified.
8. **Inference:** route-status claims for references (row 5) and tab-bar platform norms (row 7) were not measured.
