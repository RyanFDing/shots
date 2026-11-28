# Shots: demo scripts

Status: draft 2, 2026-11-28, launch session. Draft 1 went through a psychologist review (verdict: 7 changes: 2 blockers, 3 major, 2 minor); all acted on, see "Review log" at the bottom.
Built on `launch/POSITIONING.md` (tagline plus subhead, the one feeling, what we never say). Every beat is mapped to `HANDOFF.md` D1 to D10, the app session's `docs/SPEC.md` (written 2026-11-28) and code that exists today (paths in the claim map). **Re-check every row against the live site before recording**: SPEC describes the finished app, and some of it lands later in the day.

Two modes, never mixed:
- **Sample mode** works with no backend: the 24 made-up screenshots in `demo-screenshots/`, Today, Rooms, Ask answered from `manifest.json`, and two scripted flows (Mom's pizza, flight NW 88) (`HANDOFF.md` D3).
- **Real mode** needs Ryan's Convex project and model key ("Needs Ryan" in `HANDOFF.md`). Every real-mode beat has a sample-mode fallback marked **If no backend**.

## Claim map

Every spoken claim in both scripts, what the finished web app does to back it, and where that comes from. Anything not in this table is not said.

| # | Claim (spoken) | What the app really does | Source |
|---|---|---|---|
| C1 | "Shots reads each one and gives it a home" (four rooms, four keepers) | Each reading has a room (deadlines, chats, money, ideas); the Rooms tab shows the four keepers. Sample mode shows the 24 precomputed readings. | `HANDOFF.md` "Where things stand"; D3; `demo-screenshots/manifest.json` |
| C2 | "At most three things that matter today" | Today's handful, capped at 3. | `HANDOFF.md` "Where things stand"; `convex/lib/handful.ts` (per `docs/AUDIT.md`) |
| C3 | "The answer comes with the screenshot it came from" | Ask returns a one-line answer plus the source screenshot. In sample mode it answers its built-in questions from the readings, no model call; "When does the pottery sign-up close?" → "Pottery class sign-up closes Fri, Nov 20." with the flyer and Remind me (captured in `launch/site/assets/screens/ask-pottery.jpg`). | D3; `convex/ask.ts` (per `docs/AUDIT.md`) |
| C4 | "Shots read it and drafted the reply" | Murmur's card opens a drafted reply ("Which pizza do you want? Pepperoni again?", "I wrote a reply. Nothing is sent."). On the web, the confirm tap is to open Messages through an `sms:` link with the draft filled in (SPEC slice 3; not in the build checked on 2026-11-28, so verify before saying it). | D8; `src/lib/act/scenarios/pizza.ts`; `src/lib/act/effects.ts` (per `docs/AUDIT.md`) |
| C5 | "Tap Remind me, it's in your calendar" (caption) | "Remind me" downloads an `.ics` event or opens Google Calendar prefilled. Shots itself does not ring, and does not know whether you saved the event. SPEC slice 3; verify it is live. | D7 |
| C6 | "rding.dev/shots. No account, no install." | Static site, anonymous, "Try it with sample screenshots". | D1, D2, D3, D5 |
| C7 | "With your own, you pick the screenshots" | A **Choose screenshots** page, then the multi-select picker. The page says "In the picker, tap Collections or Albums, then Screenshots." (iOS 18 moved Screenshots under Collections). On iPhone Safari it first suggests Add to Home Screen. | D4; SPEC "First run: real mode" steps 1–2 |
| C8 | "We read only the screenshots you choose. They go to our server and an AI model to be read. We don't sell your data. Delete everything anytime." | The rule 9 facts, plus the web-only line SPEC adds (true because the web cannot see any other photo); delete everything exists. | `HANDOFF.md` rule 9; SPEC "Privacy claims"; `convex/shots.ts` `removeAll` (per `docs/AUDIT.md`) |
| C9 | "Next is a scripted sample … nothing is really ordered" | In sample mode the pizza flow plays a scripted sequence: "Sent to Mom.", Mom's reply "Pepperoni, large" after 1.4 s, an order card (Tony's Pizza Napoletana, $24.75), "Place order", "Order placed", a tracker (Confirmed, In the oven, On its way). All fixtures; nothing is ordered. The flight flow is scripted the same way. SPEC ("First run: sample mode" step 4) adds "Sample: nothing was sent." on each step that would send; check which version is live. | D3; SPEC; `src/lib/act/scenarios/pizzaOrder.ts`, `src/components/act/PizzaOrderFlow.tsx:154`, `src/app/act/[id].tsx` (the `fixture` branch), `src/lib/act/scenarios/delay.ts` (`doneFixture`) |
| C10 | "Three of us built it in one day: 108 pull requests, 474 tests." | Hackathon-day facts. | `HANDOFF-LAUNCH.md` "What we know about the day" |
| C11 | "Free to start: 150 screenshots in your first day, then 20 a day" | Per-user caps (`SHOTS_FIRST_IMPORT_CAP` 150 in the first 24 hours, `SHOTS_DAILY_CAP` 20 per rolling 24 hours) and a whole-deployment cap (`SHOTS_GLOBAL_DAILY_CAP`, default 1,000 reads a day; over it: "Shots is resting for today."). | D6; SPEC "Costs and caps" |
| C12 | "Open it on a second phone with a private link" (Q&A only) | Recovery link or code in Settings: "Open Shots on another device". | D5; real mode only |

Never said in either script: that Shots sees new screenshots on its own on the web; that it sent, ordered, paid or filed anything on real screenshots; a tap count; user numbers; prices (until `docs/COSTS.md`); which AI provider; any sample date as if it were today's real date (sample mode is pinned to Sun, Nov 15, 2026, and says so in a banner: "Sample screenshots · it's Sun, Nov 15 in here", SPEC step 2).

## The 90-second video

Narrated, unlike the 49-second wordless film we submitted. Recorded on a real iPhone (screen recording) plus a second phone filmed over the shoulder. About 150 spoken words, under 2.6 words a second in any beat. Every spoken claim has a caption on screen, so it also works muted.

| Time | Spoken | On screen |
|---|---|---|
| 0:00–0:03 | "This is Shots. You screenshot it, Shots remembers it." | Cream card: **shots.** in Fraunces, the tagline, the four keepers in a row. Caption: *You screenshot it. Shots remembers it.* Under it, small: *Choose the screenshots you saved for later. Shots files them, finds them, and brings back the ones that matter today.* |
| 0:03–0:10 **(the first-10-seconds wow)** | "Mom texted at five. You screenshotted it and forgot. Shots read it and drafted the reply." | iPhone, Shots in sample mode, Today. Murmur's card "Mom asked about pizza." Thumb taps it. The draft: "Which pizza do you want? Pepperoni again?" and "I wrote a reply. Nothing is sent." The app's own banner stays visible: *Sample screenshots · it's Sun, Nov 15 in here*. Caption: *Drafted from her text. You send it.* |
| 0:10–0:16 | "We all do this. Screenshots saved for later, and later never comes." | Photos app, Screenshots album on a test phone: the 24 sample screenshots scrolling past, then stopping on nothing. Caption: *"I know I screenshotted that."* |
| 0:16–0:27 | "Shots gives each one a home. Tock keeps deadlines, Murmur keeps chats, Penny Pocket keeps money, Mote keeps ideas." | Rooms tab: the four rooms with their keepers; tap Chats, Murmur's room with Lena's party text and Rae's Wi-Fi text; back. Caption: *Four rooms. Four keepers.* |
| 0:27–0:37 | "Ask it something. When does the pottery sign-up close? The answer comes with the screenshot it came from." | Ask tab. Typing "When does the pottery sign-up close?" (the app also offers it as the first "Try:" button). The answer: "Pottery class sign-up closes Fri, Nov 20." with the pottery flyer under it and a **Remind me Thu 9:00 AM** button. Caption: *Every answer shows its source.* |
| 0:37–0:46 **(the wordless cause-and-effect)** | *(no voice; music only)* | Still on the answer: tap **Remind me Thu 9:00 AM** under it. Exactly what iPhone Safari then shows (counted in rehearsal), ending on the calendar event with its title filled in, **held 2 seconds**. Tap **Add**. Caption only: *Tap Remind me → it's in your calendar.* Needs SPEC slice 3 (the calendar hand-off on the web); until it is live, cut this beat and give its 9 seconds to the Rooms beat. |
| 0:46–0:55 **(the second-device moment)** | "Try it yourself: rding.dev slash shots." | Filmed over the shoulder: a friend's phone, Safari, typing rding.dev/shots, tapping **Try it with sample screenshots**, the same Today appearing. Caption: *rding.dev/shots. No account, no install.* |
| 0:55–1:06 | "With your own, you pick the screenshots. They go to our server and an AI model to be read. We don't sell your data. Delete everything anytime." | First phone, real mode, opened from its Home Screen icon (so the Add to Home Screen step is already done). **Use my own screenshots** → the Choose screenshots page with its privacy lines → picker → Collections → Screenshots → five selected → **Add**. The reading screen counts up; the keepers file them. Caption: the privacy lines, verbatim from the page. **If no backend:** show the Choose screenshots page only. |
| 1:06–1:18 **(the honesty beat, said before the scripted flow plays)** | "Next is a scripted sample, to show where this goes: Mom answers, and a pizza order is ready to place. Nothing is really ordered." | Sample mode, the pizza flow after the reply: "Sent to Mom.", Mom's scripted reply "Pepperoni, large", the order card from Tony's Pizza Napoletana, $24.75, **Place order**, "Order placed", the tracker. Caption for the whole beat, large: *Scripted sample. Nothing is sent, ordered or paid.* |
| 1:18–1:25 | "Three of us built it in one day: 108 pull requests, 474 tests." | Numbers card: 108 · 474 · 1 day · 3 people. Caption: *Built at the YC hackathon, Nov 15, 2026. Finished so friends can use it.* |
| 1:25–1:30 | "Shots. You screenshot it, Shots remembers it." | End card: **shots.**, the subhead, **rding.dev/shots** in large type, the four keepers smiling. |

If it runs long, shorten the 0:10 graveyard beat to 4 seconds. Never cut the honesty beat, and never move it after the scripted flow.

## The 3-minute stage script

One presenter talks; a driver works two phones. Phone A is mirrored on the projector next to the deck (`launch/site/deck/`); phone B is a second phone that can be mirrored in its place. About 285 spoken words, which leaves room for the silent beat and the scan. "Slide N" is the deck; "Phone A/B" is the mirrored phone.

| Time | Spoken | On screen |
|---|---|---|
| 0:00–0:08 | "This is Shots. You screenshot it, Shots remembers it." | Slide 1: name, tagline, subhead, keepers. |
| 0:08–0:25 | "Think of the last time you scrolled for a screenshot you knew you took. The party address. The sign-up that closes Friday. The text from Mom you still owe a reply. The screenshot did its job. Then it sank." | Slide 2: the faded wall, the party address in front. |
| 0:25–0:40 | "Shots reads each screenshot you give it and files it into one of four rooms. Each room has a keeper: Tock, Murmur, Penny Pocket and Mote. Photos search finds a screenshot. Shots answers from it." | Slide 3, then Phone A: Rooms tab in sample mode, tap Chats, Murmur's room, back. |
| 0:40–0:57 **(demo moment)** | "Ask it something. When does the pottery sign-up close?" *(wait for the answer)* "Friday, November 20, and here is the flyer it came from, with a reminder one tap away. Every answer carries its source." | Phone A: Ask tab, tap or type the question, the answer with the flyer under it. Slide 4 behind it shows the same screen. |
| 0:57–1:05 | "Next is a scripted sample: Mom's pizza text. The reply is real; what happens after it is staged." | Phone A: Today. |
| 1:05–1:20 **(wordless cause-and-effect)** | *(silence: let the room watch)* | Phone A: Murmur's card "Mom asked about pizza", tap, the draft, confirm, Messages opens with "Which pizza do you want? Pepperoni again?" already typed. Do not tap send. Back to Shots: the scripted reply and the order card appear. Stop before **Place order**. |
| 1:20–1:35 | "That's the loop: you choose, the keepers file, you send. Your screenshots go to our server and an AI model to be read. We don't sell your data. Delete everything anytime." | Slide 5: the three steps and the privacy line. |
| 1:35–1:55 **(second-device moment)** | "It's live. Watch." *(Phone B scans)* "That's the same link. Open it now." | Slide 6 with the QR code. The driver scans it with phone B and switches the mirror to phone B: Safari opens rding.dev/shots, taps **Try it with sample screenshots**, lands on Today. Keep the QR on the big screen for anyone scanning. |
| 1:55–2:08 | "Three of us built it in one day: 108 pull requests, 474 tests. We have not tested it with real users yet; that is what this week is for." | Slide 7. |
| 2:08–2:20 | "Why open it tomorrow? Today's handful: at most three things that matter today. Every screenshot you add feeds it." | Slide 8. |
| 2:20–2:35 | "It's free to start: 150 screenshots in your first day, then 20 a day, because every read costs us money. We'll price a paid tier once we've measured what a read costs." | Slide 9. |
| 2:35–2:50 | "Next: reminders that ring, screenshots that arrive on their own in a native app, and real merchants and airlines behind the same confirm tap." | Slide 11 (slide 10 is for Q&A). |
| 2:50–3:00 | "Open it now and ask it one question. rding.dev/shots." | Slide 12: the link, the QR, the keepers. |

If a judge asks to see a second device with real data: in real mode, Settings → "Open Shots on another device" on phone A, open the private link on phone B, show the same library (C12). Only if the backend is live.

## The 60-second version

Three slides, `launch/site/deck/60/` (press `N` for the spoken lines). 0:00–0:20 name, verb and the feeling ("I know I screenshotted that."); 0:20–0:45 the pottery question answered with its flyer, and "a reply to Mom comes already written; you send it"; 0:45–1:00 the link and QR, "built in one day: 108 pull requests, 474 tests, not tested with real users yet", and the scripted-sample line on screen. Same claim map; nothing in it is said that the 90-second script does not already say.

## Shot list (for the 90-second video)

| # | Shot | Device and setup | Length | Notes |
|---|---|---|---|---|
| 1 | Title card with subhead | Rendered from deck slide 1 at 1920×1080 | 3 s | |
| 2 | Today → Mom's card → draft | iPhone screen recording, sample mode, Do Not Disturb on | 7 s | Start the recording on Today, already loaded. |
| 3 | Photos → Screenshots album scroll | iPhone screen recording; the 24 sample PNGs saved to a **test** phone | 6 s | Never a personal camera roll. |
| 4 | Rooms → Chats → back | iPhone screen recording | 11 s | |
| 5 | Ask: the pottery question | iPhone screen recording | 10 s | Type it with the keyboard visible, or tap the "Try:" button. |
| 6 | Remind me under the answer → calendar event → Add | iPhone screen recording | 9 s | Needs slice 3. Record twice; hold the filled event 2 s. |
| 7 | A friend's phone opens rding.dev/shots | Filmed with a third phone over the shoulder | 9 s | Real hand, no cut between typing and Today. |
| 8 | Use my own screenshots → Choose screenshots page → picker → reading | iPhone screen recording, real mode, from the Home Screen icon | 11 s | **If no backend:** the Choose screenshots page only. |
| 9 | Pizza flow after the reply, to the tracker | iPhone screen recording, sample mode | 12 s | The caption covers the whole shot. |
| 10 | Numbers card | Rendered from deck slide 7 | 7 s | |
| 11 | End card | Rendered from deck slide 12 | 5 s | |

Captions: Figtree, bottom third, never over the app's own text. Music: one quiet track, ducked under the voice, up for shot 6.

## Rehearsal checklist

Before the day:
- [ ] Every row of the claim map checked against `docs/SPEC.md` and the live site. A row that fails is cut from both scripts, not reworded to fit.
- [ ] Sample mode shows Tock's pottery card and "Ready for you" with Mom's pizza on Today (seen in a local build on 2026-11-28). In sample mode Ask answers only its built-in questions (the pottery one and "When is the …?" questions); anything else answered "I can't reach your screenshots right now." in that build, so the scripts use the pottery question. If the app session widens sample Ask, the Wi-Fi or party-address questions make a warmer demo.
- [ ] The pizza flow in sample mode still plays as C9 describes (the app session may change it). Match video 1:06 and stage 0:57–1:20 to it.
- [ ] "Remind me" on iPhone Safari: write down each sheet that appears, in order, and script exactly those.
- [ ] The `sms:` hand-off opens Messages with the draft filled in on iPhone Safari.
- [ ] Deck slide 6's QR opens `https://www.rding.dev/shots/` on three phones, including one Android.
- [ ] Real mode, only if the backend is live: choose five screenshots, see them filed, delete everything, see them gone.
- [ ] Stopwatch: the 90-second read-through under 1:30 with no beat over 2.5 words a second; the 3-minute run under 2:50.
- [ ] A dry run where nobody in the room scans still has something moving on screen at every second.
- [ ] Psychologist review run again on any changed beat (`HANDOFF.md` rule 10).

On the day:
- [ ] Both test phones: Do Not Disturb, full battery, brightness up, Shots open in sample mode on Today, no personal screenshots anywhere.
- [ ] Mirroring for phone A and phone B works on the venue projector; the switch between them is practised.
- [ ] Wi-Fi fallback: a phone hotspot.
- [ ] The presenter says the three privacy facts and nothing beyond them.
- [ ] The presenter never says "it sent", "it ordered" or "it filed" about anything in the demo, and announces the scripted flow before it plays.
- [ ] If anything fails live: say what was supposed to happen, show deck slide 4, move on. Never fake it.

## Review log

- Psychologist review of draft 1 → draft 2. BLOCKER 1 (the honesty beat claimed a "Demo: nothing was ordered" screen that sample mode does not show) → C9 now describes the real fixture sequence; the disclosure is spoken before the flow plays, with a full-beat caption. BLOCKER 2 ("Shots didn't [forget]", "every screenshot you take feeds it", no subhead) → "Shots read it and drafted the reply", "every screenshot you add", subhead on the title and end cards. MAJOR 3 (disclosure too late) → moved to stage 0:57, before the flow. MAJOR 4 (second device: dead air, unscannable in a feed) → the driver scans with a mirrored second phone; the video says the URL instead of "scan this". MAJOR 5 (calendar beat overclaimed) → exact sheets counted in rehearsal, event held 2 s, no "card is done". MINOR 6 (pace, wrong word counts) → trimmed; counts corrected. MINOR 7 ($41.75 vs $24.75, an aged date said aloud) → price matches the fixture; the stage question is Lena's address.
- Request for the app session (written in `HANDOFF-LAUNCH.md` Progress, since the launch session cannot edit app code): consider ending both sample flows on a line that says nothing was ordered or sent, instead of "Order placed" and "Claim sent to the airline."
