# Shots: demo scripts

Status: draft 1, 2026-11-28, launch session. Built on `launch/POSITIONING.md` (tagline, the one feeling, what we never say). `docs/SPEC.md` does not exist yet; every beat below is mapped to `HANDOFF.md` D1 to D10 and to code that exists today (paths in the claim map). **Re-check every row of the claim map against `docs/SPEC.md` and the live site before recording.**

Two modes, never mixed:
- **Sample mode** works today with no backend: the 24 made-up screenshots in `demo-screenshots/`, Today, Rooms, Ask answered from `manifest.json`, and two scripted flows (Mom's pizza, flight NW 88) (`HANDOFF.md` D3).
- **Real mode** needs Ryan's Convex project and model key ("Needs Ryan" in `HANDOFF.md`). Every real-mode beat has a sample-mode fallback marked **If no backend**.

## Claim map

Every spoken claim in both scripts, what the finished web app does to back it, and where that comes from. Anything not in this table is not said.

| # | Claim (spoken) | What the app really does | Source |
|---|---|---|---|
| C1 | "Shots reads your screenshots and files each one into one of four rooms." | Each reading has a room (deadlines, chats, money, ideas); Rooms tab shows four keepers. Sample mode shows the 24 precomputed readings. | `HANDOFF.md` "Where things stand"; D3; `convex/schema.ts`, `demo-screenshots/manifest.json` (per `docs/AUDIT.md`) |
| C2 | "Today shows at most three things." | Today's handful, capped at 3. | `HANDOFF.md` "Where things stand"; `convex/lib/handful.ts` (per `docs/AUDIT.md`) |
| C3 | "Ask, and the answer comes with the screenshot it came from." | Ask returns a one-line answer plus the source screenshot. In sample mode it is answered from the manifest, no model call. | D3; `convex/ask.ts` (per `docs/AUDIT.md`) |
| C4 | "Mom's text becomes a drafted reply. Nothing is sent." | Murmur's card opens a drafted reply; on the web it opens Messages through an `sms:` link with the draft filled in, after a confirm tap. | D8; `src/lib/act/scenarios/pizza.ts` (`ready: "I wrote a reply. Nothing is sent."`) |
| C5 | "Remind me puts it in your calendar." | "Remind me" downloads an `.ics` event or opens Google Calendar prefilled. Shots itself does not ring (no web push yet). | D7 |
| C6 | "Open it on your phone. No account, no install." | Static site at `https://www.rding.dev/shots/`, anonymous, "Try it with sample screenshots". | D1, D2, D3, D5 |
| C7 | "Choose your screenshots from Albums, Screenshots." | Multi-select picker; one line tells iPhone users how to reach Albums → Screenshots. | D4 |
| C8 | "They go to our server and an AI model to be read. We don't sell your data. Delete everything anytime." | The three allowed privacy facts; delete everything exists. | `HANDOFF.md` rule 9; `convex/shots.ts` `removeAll` (per `docs/AUDIT.md`) |
| C9 | "Two flows in the sample are scripted: the pizza order and the flight claim." | Both flows end on screens that say "Demo: nothing was ordered or charged." / "Demo: nothing was sent." | D3; `src/lib/act/scenarios/pizza.ts`, `delay.ts` |
| C10 | "Three of us built it in a day: 108 pull requests, 474 tests." | Hackathon-day facts. | `HANDOFF-LAUNCH.md` "What we know about the day" |
| C11 | "It's free to start, with a daily cap." | 150 screenshots read on first import, then 20 a day; global daily cap. | D6 |
| C12 | "Open it on a second phone with a private link." | Recovery link or code in Settings: "Open Shots on another device". | D5 |

Never said in either script: that Shots sees new screenshots on its own on the web; that it sent, ordered, paid or filed anything on real screenshots; a tap count; user numbers; prices (until `docs/COSTS.md`); which AI provider.

## The 90-second video

Narrated, unlike the 49-second wordless film we submitted. Recorded on a real iPhone (screen recording) plus a second phone filmed over the shoulder. About 215 spoken words. Every spoken claim has a caption on screen.

| Time | Spoken | On screen |
|---|---|---|
| 0:00–0:03 | "This is Shots. You screenshot it, Shots remembers it." | Cream card: **shots.** in Fraunces, the tagline under it, the four keepers in a row. Caption: *You screenshot it. Shots remembers it.* |
| 0:03–0:10 **(the first-10-seconds wow)** | "Mom texted at five. You screenshotted it, and forgot. Shots didn't." | iPhone, Shots in sample mode, Today tab. Murmur's card: "Mom asked about pizza." Thumb taps it. The reply draft appears: "Which pizza do you want? Pepperoni again?" and the line "I wrote a reply. Nothing is sent." Small label top-left for the whole video: *Sample screenshots*. Caption: *Drafted from her text. You send it.* |
| 0:10–0:17 | "We all do this. Screenshots saved for later, and later never comes." | Photos app, Screenshots album: the 24 sample screenshots scrolling past fast, then stopping on nothing. Caption: *"I know I screenshotted that."* |
| 0:17–0:28 | "Shots reads each one and gives it a home. Tock keeps deadlines, Murmur keeps chats, Penny Pocket keeps money, Mote keeps ideas." | Back in Shots, Rooms tab. The four rooms with their keepers; thumb taps Deadlines, shows Tock's room with the pottery flyer and the visa appointment, back. Caption: *Four rooms. Four keepers.* |
| 0:28–0:38 | "Ask it anything. What's the Wi-Fi password at Rae's? The answer comes with the screenshot it came from." | Ask tab. Typing "What's the Wi-Fi password at Rae's?". Answer: "maple-sun-84", with Rae's chat screenshot attached under it. Caption: *Every answer shows its source.* |
| 0:38–0:46 **(the wordless cause-and-effect)** | *(no voice; music only)* | Today. Tock's card about a deadline (the pottery sign-up in the sample) with **Remind me**. Tap. iPhone's calendar sheet slides up with the event already filled in. Tap **Add**. Back in Shots, the card is done and Tock gives a small hop. Caption only: *Remind me → your calendar.* |
| 0:46–0:56 **(the second-device moment)** | "Try it yourself. Scan this." | Laptop on a table showing the deck's QR slide. A second phone (a friend's hand) scans it; Safari opens rding.dev/shots; tap **Try it with sample screenshots**; the same Today appears. Caption: *rding.dev/shots. No account, no install.* |
| 0:56–1:07 | "With your own screenshots, tap Choose screenshots and pick from Albums, Screenshots. They go to our server and an AI model to be read. We don't sell your data. Delete everything anytime." | First phone. **Choose screenshots** → iPhone photo picker → Albums → Screenshots → five selected → **Add**. The keepers file them one by one. Caption: the three privacy facts, verbatim. **If no backend:** show the picker step only, then cut to the Privacy screen in Settings with the same three lines; say "When it's connected to our server, your own screenshots go…" instead of "They go…". |
| 1:07–1:17 **(the honesty beat)** | "Two flows in the sample are scripted, to show where this goes: Mom's pizza order and a flight-delay claim. Nothing is ordered or filed." | Pizza flow: the order screen ending in **Place order · $41.75**, tap, then the screen that says "Demo: nothing was ordered or charged." Caption: *Scripted in sample mode. Nothing ordered.* |
| 1:17–1:25 | "Three of us built it in one day at the YC hackathon: 108 pull requests, 474 tests. Then we finished it, so our friends can use it." | Numbers card: 108 · 474 · 1 day · 3 people. Caption: *Built Nov 15, 2026. Finished so friends can use it.* |
| 1:25–1:30 | "Shots. You screenshot it, Shots remembers it." | End card: **shots.**, **rding.dev/shots**, the QR code, the four keepers smiling. |

Cut list if it runs long: drop the 0:10–0:17 graveyard beat to 4 seconds; never cut the honesty beat.

## The 3-minute stage script

One presenter talks, a second drives the phone, mirrored to the projector next to the deck (`launch/site/deck/`). About 430 spoken words. "Slide N" is the deck slide on the big screen; "Phone" is the mirrored phone.

| Time | Spoken | On screen |
|---|---|---|
| 0:00–0:08 | "This is Shots. You screenshot it, Shots remembers it." | Slide 1: name, tagline, subhead, keepers. |
| 0:08–0:25 | "Think of the last time you scrolled for a screenshot you knew you took. The party address. The sign-up that closes Friday. The text from Mom you still owe a reply. The screenshot did its job. Then it sank." | Slide 2: the wall of screenshots, the party address lit up. |
| 0:25–0:40 | "Shots reads each screenshot you give it and files it into one of four rooms. Each room has a keeper: Tock for deadlines, Murmur for chats, Penny Pocket for money, Mote for ideas." | Slide 3, then Phone: Rooms tab in sample mode, tap Chats, show Murmur's room, back. |
| 0:40–1:00 **(demo moment)** | "Ask it something. When does pottery sign-up close?" *(wait for the answer)* "Friday, November 20, and here is the flyer it came from. Every answer carries its source, so you can check it." | Phone: Ask tab, type the question, the answer with the pottery flyer under it. Slide 4 stays on the big screen behind. |
| 1:00–1:15 **(wordless cause-and-effect)** | *(silence: let the room watch)* | Phone: Today, Murmur's card "Mom asked about pizza", tap, the reply draft, tap **Review**, Messages opens with "Which pizza do you want? Pepperoni again?" already typed. Do not tap send. Back to Shots. |
| 1:15–1:30 | "That's the whole loop. You choose your screenshots. The keepers read and file them. You confirm the next step: nothing goes out on its own." | Slide 5: the three steps and the privacy line. |
| 1:30–1:50 **(second-device moment)** | "It's live, right now. Take out your phone and scan this. Tap 'Try it with sample screenshots'. No account, no install. Sample mode is 24 made-up screenshots; two flows in it, the pizza order and a flight claim, are scripted, and nothing is ordered or filed." | Slide 6: QR code and rding.dev/shots, held for at least 10 seconds. Presenter watches the judges' phones. |
| 1:50–2:05 | "Three of us built it in one day: 108 pull requests and 474 tests. We have not tested it with real users yet; that is what this week is for." | Slide 7: the numbers. |
| 2:05–2:20 | "Why open it tomorrow? Today's handful: at most three things that matter today, each with one action. Every screenshot you take feeds it." | Slide 8: the three Today cards. |
| 2:20–2:35 | "It's free to start: 150 screenshots read on your first import, then 20 a day, because every read costs us money. A paid tier lifts the cap; we'll price it once we've measured what a read costs." | Slide 9: the caps table with "pending COSTS.md". |
| 2:35–2:50 | "Next: reminders that ring, email sign-in, and real integrations behind the same confirm tap, replacing the scripted demos." | Slide 11 (skip slide 10 if over time; it is for Q&A). |
| 2:50–3:00 | "Use it for a week and tell us what it missed. rding.dev/shots." | Slide 12: the ask, the link, the keepers smiling. |

If a judge asks for a second device in Q&A: open Settings → "Open Shots on another device" on the presenter's phone, scan the private link with the second phone, and show the same library (C12, real mode only).

## Shot list (for the 90-second video)

| # | Shot | Device and setup | Length | Notes |
|---|---|---|---|---|
| 1 | Title card | Rendered from the deck's slide 1 at 1920×1080 | 3 s | Dark or light to match the rest. |
| 2 | Today → Mom's card → reply draft | iPhone screen recording, sample mode, light mode, Do Not Disturb on | 7 s | Start the recording on Today, already loaded. |
| 3 | Photos → Screenshots album scroll | iPhone screen recording; the 24 sample PNGs saved to a test phone's Photos | 7 s | Use a test phone, never a personal camera roll. |
| 4 | Rooms → Deadlines → back | iPhone screen recording | 11 s | |
| 5 | Ask: Wi-Fi password | iPhone screen recording | 10 s | Type with the keyboard visible; do not paste. |
| 6 | Remind me → calendar sheet → Add → Tock hops | iPhone screen recording | 8 s | Record twice; the calendar sheet animation varies. |
| 7 | Second phone scans the QR | Filmed with a third phone over the shoulder; laptop shows deck slide 6 | 10 s | Real hand, real scan, no cut between scan and Today. |
| 8 | Choose screenshots → picker → filing | iPhone screen recording, real mode | 11 s | **If no backend:** picker then Settings → Privacy. |
| 9 | Pizza order → "Demo: nothing was ordered or charged." | iPhone screen recording, sample mode | 10 s | The "Demo" line must be readable on screen. |
| 10 | Numbers card | Rendered from deck slide 7 | 8 s | |
| 11 | End card with QR | Rendered from deck slide 6 or 12 | 5 s | The QR must stay on screen long enough to scan (5 s). |

Captions: Figtree, bottom third, never over the app's own text. Music: one quiet track, ducked under the voice, up for shot 6.

## Rehearsal checklist

Before the day:
- [ ] Every row of the claim map checked against `docs/SPEC.md` and the live site; any row that fails is cut from both scripts, not reworded to fit.
- [ ] Sample mode: Murmur's "Mom asked about pizza" card, the pottery deadline card, and the Wi-Fi answer all appear as scripted. If Today shows different cards (sample dates are in November 2026 and may age out), change the script to what it does show.
- [ ] "Remind me" on iPhone Safari: count what actually happens (calendar sheet or Google Calendar) and match the 0:38 beat to it.
- [ ] The `sms:` hand-off opens Messages with the draft filled in on iPhone Safari.
- [ ] The QR on deck slide 6 opens `https://www.rding.dev/shots/` from three different phones, including one Android.
- [ ] Real mode, only if the backend is live: choose five screenshots, see them filed, delete everything, see them gone.
- [ ] Full 90-second read-through with a stopwatch: under 1:30. Full 3-minute run: under 2:50, leaving 10 seconds of slack.
- [ ] Psychologist review run on both scripts (`HANDOFF.md` rule 10).

On the day:
- [ ] Test phone: Do Not Disturb, full battery, brightness up, Shots open in sample mode on Today, no personal screenshots anywhere on it.
- [ ] Phone mirroring works on the venue projector; deck open on slide 1 with `N` notes hidden.
- [ ] Wi-Fi fallback: a phone hotspot; the site is static, so once loaded it keeps working.
- [ ] Presenter knows the three privacy facts by heart and says nothing beyond them.
- [ ] Presenter never says "it sent", "it ordered" or "it filed" about anything in the demo.
- [ ] If anything fails live: say what was supposed to happen, show deck slide 4 instead, move on. Never fake it.
