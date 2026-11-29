# Shots: demo scripts

Status: draft 6, 2026-11-28, launch session (draft 6: the relay's 1500 review, the tired-judge critics, the dry run). Draft 1 went through a psychologist review (2 blockers, 3 major, 2 minor) and draft 2 through a fact-check against the app session's docs and a local build of the app; see "Review log" at the bottom.
Built on `launch/POSITIONING.md` (tagline plus subhead, the one feeling, what we never say). Every beat maps to `HANDOFF.md` D1 to D10, the app session's `docs/SPEC.md`, and what local builds of the web app actually showed (latest checked: `57ea36d`) (paths in the claim map). **Re-check every row against the live site before recording**, because the app keeps changing.

Two modes, never mixed:
- **Sample mode** works with no backend: 24 made-up screenshots, pinned to "Sun, Nov 15" with a banner on every screen ("Sample screenshots · it's Sun, Nov 15 in here"). Today, Rooms, Ask answered from the sample readings, and two scripted flows: Mom's pizza and flight NW 88 (`HANDOFF.md` D3).
- **Real mode** reads screenshots you choose. It needs the live backend (`HANDOFF.md` Progress says it is on Ryan's Convex; not verified from here). Every real-mode beat has a fallback marked **If no backend**.

## ⚠ Gate: three things not yet checked on the live site

Ryan's note (2026-11-28): when the live site was captured, **Ask failed on its own suggested question, Today showed 8 items instead of 3, and deep links returned 404**. The app session is fixing them. This session cannot open the live site (the network policy blocks www.rding.dev), so **none of the beats below that depend on these may be performed as written until someone has checked them on the live site**:
- Every Ask beat (video 0:03, stage 0:40, the 60-second deck): open the live site in sample mode and tap the pottery question. A local build (latest checked: `57ea36d`) answers it; the live site has not been checked. If it fails, show deck slide 4 (a real screen) instead and say "here's what it answers"; never type a question live.
- Today (video 0:27, stage 2:08): the script names no number. Restore "up to three" only after the live Today shows at most three.
- Links: share only `rding.dev/shots/` and `rding.dev/shots/launch/` (both are folder roots). Never share or scan a deep link such as `/shots/today` until it returns 200 (`curl -o /dev/null -w '%{http_code}'`).
Beats that depend on these are marked ⚠.

**Local check, 2026-11-28 ~05:10 PST and every sync since (latest checked: `57ea36d`, ~16:03 PST, by `launch/tools/dryrun.js`; the route list and the free-form Ask questions below were last logged by hand at `dbc4b5c`)**, on a build served under `/shots` the way GitHub Pages serves it: free-form sample Ask answered (the Wi-Fi, flight, recipe and party-address questions all came back with their screenshot); Today showed 3 ("3 for today", then "1 more due this week"); `/shots/today`, `/ask`, `/settings`, `/room/money`, `/shot/demo-01`, `/welcome` and `/bring` returned 200 (the build now writes a page per route). That is evidence the fixes exist, **not** that the live site has them. Also evidence, not proof: the "Web (GitHub Pages)" workflow deployed this code successfully (run #149 for `dbc4b5c`, 19:18 UTC; #148 failed in GitHub's artifact lookup and #149 redeployed the same code). The gate stays until someone opens the live site; the 60-second check is at the top of `launch/README.md`.

## Claim map

Every spoken claim in both scripts, what the web app does to back it, and where that comes from. Anything not in this table is not said.

| # | Claim (spoken) | What the app really does | Source |
|---|---|---|---|
| C1 | "Shots gives each one a home" (four rooms, four keepers) | Each reading has a room (deadlines, chats, money, ideas); the Rooms tab shows the four keepers. | `HANDOFF.md` "Where things stand"; D3; `docs/screens/rooms-*` |
| C2 | "Today puts what matters first" | Today's handful leads with one card, then a short list. It is meant to hold at most three, but a capture of the live site showed 8 items (`docs/PRO-BAR.md` gap 2); the app session is fixing it, so no script names a number until that is checked on the live site. | `HANDOFF.md` "Where things stand"; `convex/lib/handful.ts` (per `docs/AUDIT.md`); `docs/screens/today-*` |
| C3 | "Ask, and the answer comes with the screenshot it came from" | One-line answer plus the source screenshot. In sample mode Ask answers questions from the sample readings, with no model call: "When does the pottery sign-up close?" → "Pottery class sign-up closes Fri, Nov 20." with the flyer and **Add to Calendar** ("The event goes on the real date. Calendar app alerts you Thu 9:00 AM, the day before it closes." under it). At the live-site capture, Ask failed on its own suggestion (PRO-BAR gap 1); in a local build (latest checked: `57ea36d`) free-form sample questions answer too. | D3; `docs/screens/ask-answer-*`; local build |
| C4 | "Tap Add to Calendar, and it's in your calendar" (caption only) | Real mode: an `.ics` file ("Calendar file ready. Open it, then tap Add.") or Google Calendar prefilled. Your calendar does the reminding; Shots does not ring and does not know whether you saved the event. **Sample mode only says "This is a sample, so nothing was added. With your own screenshot you'd get the event here."** | D7; SPEC slice 3; `src/lib/act/effects.ts`; `docs/screens/remind-*`; local build |
| C5 | "rding.dev/shots. No sign-up, no install." | Static site; the Welcome screen's **See it work** opens sample mode with no account. | D1, D2, D3, D5 |
| C6 | "With your own, you choose them in the photo picker" | A Choose screenshots page, then the multi-select picker ("In the picker, Screenshots is under Albums or Collections."). On iPhone Safari it first suggests Add to Home Screen. | D4; SPEC "First run: real mode" steps 1–2 |
| C7 | "They go to our server and an AI model to be read. We don't sell your data. Delete everything anytime." | Exactly the rule 9 facts. Not "We read only the screenshots you choose": `docs/PRO-BAR.md` fix M3 rules it outside the allowed claims. | `HANDOFF.md` rule 9; `docs/PRO-BAR.md` M3 |
| C8 | "Next is a scripted sample … nothing is sent or ordered" | In sample mode the whole pizza flow is a fixture: the draft ("Which pizza do you want? Pepperoni again?"), "Reply to Mom?", **Show the sample reply**, then "Sample: Messages would open with this reply for Mom. Nothing was sent.", Mom's scripted reply ("Sample reply: a large pepperoni.", "Pepperoni, large"), the order card (Tony's Pizza Napoletana, $24.75), **Preview the order · $24.75**, then "Sample order. Nothing was ordered or paid." and the tracker. Nothing opens Messages and nothing is ordered. | D3; `src/lib/act/scenarios/pizza.ts`, `pizzaOrder.ts`, `src/components/act/PizzaOrderFlow.tsx`; local build (latest checked: `57ea36d`) |
| C9 | "Three of us built the core in one day: 108 pull requests, 474 tests. Then we made it a web app anyone can open." | The 108 and 474 are hackathon-day facts. Everything a judge can open now (the web app, sample mode, caps, the recovery link) was built after, and the repo history shows it, so the script never says the whole thing took one day. Over 700 tests pass now (724 at `dbc4b5c`, `npx vitest run`). | `HANDOFF-LAUNCH.md` "What we know about the day", bullet 2; launch/reviews/1500-review.md M1 |
| C10 | "Free to start: 150 screenshots in your first day, then 20 a day" | Per-user caps (`SHOTS_FIRST_IMPORT_CAP` 150, `SHOTS_DAILY_CAP` 20) and a whole-deployment daily cap; over it the app says "Shots has read all it can for today." | D6; SPEC "Costs and caps"; `src/app/bring.web.tsx` |
| C11 | "Open it on a second phone with a private link" (Q&A only) | Settings → "Open Shots on another device" (one-time link). | D5; SPEC "Accounts"; real mode only |

Never said in either script: that Shots sees new screenshots on its own on the web; that it sent, ordered, paid or filed anything on real screenshots; a tap count; user numbers; a price; which AI provider; a sample date as if it were today's real date.

## The 90-second video

Narrated, unlike the 49-second wordless film we submitted. Recorded on a real iPhone (screen recording) plus a second phone filmed over the shoulder. About 150 spoken words: about 3 words a second in the 3-second opening, under 2.5 elsewhere. Every spoken claim has a caption, so it also works muted.

| Time | Spoken | On screen |
|---|---|---|
| 0:00–0:03 | "This is Shots. You screenshot it, Shots remembers it." | Title card (deck slide 1): **shots.** in Fraunces, the tagline, and the real Ask answer beside it (Ask, not Today, leads: a list for today is what Captr's store headline already promises; QA.md 2), so the product is on screen from the first second. Caption: *You screenshot it. Shots remembers it.* Under it, small: *Choose the screenshots you saved for later. Shots files them, finds them, and brings back the ones that matter today.* |
| 0:03–0:10 ⚠ **(the first-10-seconds wow)** | "When does the pottery sign-up close? Ask, and Shots answers with the screenshot it came from." | iPhone, sample mode, Ask tab, banner visible. Tap **When does the pottery sign-up close?** (one of the starter questions) The answer "Pottery class sign-up closes Fri, Nov 20." lands with the flyer card under it. **In post, zoom 2× on the answer and the source card for the last 3 seconds**, so the source is the biggest thing on screen. Caption: *Every answer shows its source.* |
| 0:10–0:16 | "We all do this. Screenshots saved for later, and later never comes." | Photos app, Screenshots album on a test phone: the 24 sample screenshots scrolling past, then stopping on nothing. Caption: *"I know I screenshotted that."* |
| 0:16–0:27 | "Shots gives each one a home. Tock keeps deadlines, Murmur keeps chats, Penny Pocket keeps money, Mote keeps ideas." | Rooms tab: the four rooms with their keepers; tap Chats, Murmur's room; back. Caption: *Four rooms. Four keepers.* |
| 0:27–0:36 ⚠ | "Today puts what matters first, each with its next step." | Today: Tock's card "Pottery night", **Add to Calendar** ("The event goes on the real date. Calendar app alerts you Thu 9:00 AM, the day before it closes." under it), **I already signed up**, then "Ready for you". Caption: *What matters today, first.* |
| 0:36–0:45 **(the wordless cause-and-effect)** | *(no voice; music only)* | **Real mode on a test phone**, imported once beforehand (sample mode only says "This is a sample, so nothing was added."). Use a test screenshot dated after the recording day: the sample PNGs' dates are in November 2026 and have passed, so real mode may not put them in Today. Tap **Add to Calendar** on a deadline card, then **Calendar app** in Shots' sheet "Where should it go?", then exactly what iPhone Safari shows (counted in rehearsal), ending on the calendar event with its title filled in, **held 2 seconds**. Tap **Add**. Caption only: *Tap Add to Calendar → it's in your calendar.* **If no backend:** cut this beat and give its 9 seconds to the Rooms beat. |
| 0:45–0:54 **(the second-device moment)** | "Try it yourself: rding.dev slash shots." | Filmed over the shoulder: a friend's phone, Safari, typing rding.dev/shots, tapping **See it work**, the same Today appearing. Caption: *rding.dev/shots. No sign-up, no install.* |
| 0:54–1:05 | "With your own, you choose them in the photo picker. Screenshots go to our server and an AI model to be read. We don't sell your data. Delete everything anytime." (The three privacy lines word for word, as their own sentences: never "they go", which ties them to "only the ones you pick", a claim PRO-BAR M3 bans.) | Test phone, real mode, opened from its Home Screen icon: the Choose screenshots page with its privacy lines, the picker, Collections → Screenshots, five selected, **Add**. The reading screen counts up. Caption: the privacy lines, verbatim from the page. **If no backend:** the Choose screenshots page only. |
| 1:05–1:18 **(the honesty beat, said before the scripted flow plays)** | "Next is a scripted sample, to show where this goes: Mom's text becomes a reply, Mom answers, and a pizza order is ready. Nothing is sent or ordered." | Sample mode: on Today, **See reply** on Mom's card, then **Review text to Mom**, the draft, **Show the sample reply**, "Sample: Messages would open with this reply for Mom. Nothing was sent.", Mom's scripted reply ("Sample reply: a large pepperoni.", "Pepperoni, large"), the order card, **Preview the order · $24.75**, "Sample order. Nothing was ordered or paid.", the tracker. Caption for the whole beat, large: *Scripted sample. Nothing is sent, ordered or paid.* |
| 1:18–1:25 | "Three of us built the core in one day: 108 pull requests, 474 tests. Then we made it a web app anyone can open." | Numbers card: 108 · 474 on the day · 700+ tests now · 3 people. Caption: *Built at the YC hackathon, Nov 15, 2026. The web app came after.* |
| 1:25–1:30 | "Shots. You screenshot it, Shots remembers it." | End card: **shots.**, the subhead, **rding.dev/shots** in large type, the four keepers smiling. |

If it runs long, shorten the 0:10 graveyard beat to 4 seconds. Never cut the honesty beat, and never move it after the scripted flow.

## The 3-minute stage script

One presenter talks; a driver works two phones. Phone A is mirrored on the projector next to the deck (`launch/site/deck/`); phone B is a second phone that can be mirrored in its place. About 300 spoken words, which leaves room for the silent beat and the scan.

| Time | Spoken | On screen |
|---|---|---|
| 0:00–0:08 | "This is Shots. You screenshot it, Shots remembers it." | Slide 1: name, tagline, subhead, keepers, and the real Ask answer beside them. |
| 0:08–0:25 | "Think of the last time you scrolled for a screenshot you knew you took. The party address. The sign-up that closes Friday. The text from Mom you still owe a reply. The screenshot did its job. Then it sank." | Slide 2: the faded wall, the party address in front. |
| 0:25–0:40 | "Shots reads each screenshot you give it and files it into one of four rooms. Each room has a keeper: Tock, Murmur, Penny Pocket and Mote. Search finds a screenshot; Shots answers from it." | Slide 3, then phone A: Rooms tab in sample mode, tap Chats, Murmur's room, back. |
| 0:40–0:57 ⚠ **(demo moment)** | "Ask it something. When does the pottery sign-up close?" *(wait for the answer)* "Friday, November 20, and here is the flyer it came from, with Add to Calendar under it. Every answer carries its source." | Phone A: Ask tab, tap the pottery starter question, the answer with the flyer under it. Slide 4 behind it shows the same screen. |
| 0:57–1:05 | "Next is a scripted sample of where this goes: Mom's pizza text. It's all made up. Nothing is sent or ordered." | Phone A: Today, "Ready for you". |
| 1:05–1:15 **(cause-and-effect, one line over it)** | *(when "Reply to Mom?" appears)* "It always stops and asks you first." | Phone A: **See reply** on Mom's card, **Review text to Mom**, the draft, "Reply to Mom?", **Show the sample reply**, "Sample: Messages would open with this reply for Mom. Nothing was sent.", Mom's scripted reply ("Sample reply: a large pepperoni.", "Pepperoni, large"), the order card. Stop on the order card, before **Preview the order**. |
| 1:15–1:30 | "That's the loop: you choose, the keepers file, you send. Your screenshots go to our server and an AI model to be read. We don't sell your data. Delete everything anytime." | Slide 5: the three steps and the privacy line. |
| 1:30–1:55 **(second-device moment)** | "It's live. Watch." *(phone B scans)* "That's the same link. Open it now." | Slide 6 with the QR code. The driver scans it with phone B and switches the mirror to phone B: Safari opens rding.dev/shots, taps **See it work**, lands on Today. Keep the QR on the big screen for anyone scanning. |
| 1:55–2:08 | "Three of us built the core in one day: 108 pull requests, 474 tests, then made it a web app anyone can open. We have not tested it with real users yet; that is what this week is for." | Slide 7. |
| 2:08–2:20 | "Why come back? Your calendar. Add to Calendar puts the date in the calendar you already use, and that does the reminding. A nudge from Shots itself is next." | Slide 8. |
| 2:20–2:35 | "It's free to start: 150 screenshots in your first day, then 20 a day, because every read costs us money, under a cent by our estimate. No paid tier until we've measured a real bill." | Slide 9. |
| 2:35–2:50 | "Next: reminders that ring, screenshots that arrive on their own in a native app, and real merchants and airlines behind the same confirm tap." | Slide 11 (slide 10, Why us, why now, is skipped on stage and kept for Q&A). |
| 2:50–3:00 | "Open it now. rding.dev/shots." | Slide 12: the link, the QR, the keepers. |

If a judge asks to see a second device with real data: in real mode, Settings → "Open Shots on another device" on phone A, open the private link on phone B, show the same library (C11). Only if the backend is live.

## The 60-second version

Three slides, `launch/site/deck/60/` (press `N` for the spoken lines). 0:00–0:20 name, verb and the feeling ("I know I screenshotted that."); 0:20–0:45 the pottery question answered with its flyer, and "a reply to Mom comes already written; you send it"; 0:45–1:00 the link and QR, "built the core in a day: 108 pull requests, 474 tests, then made it a web app; not tested with real users yet", and the scripted-sample line on screen. Same claim map; nothing in it is said that the 90-second script does not already say.

## Shot list (for the 90-second video)

| # | Shot | Device and setup | Length | Notes |
|---|---|---|---|---|
| 1 | Title card with subhead | Rendered from deck slide 1 at 1920×1080 | 3 s | |
| 2 | Ask: the pottery starter question → answer with flyer | iPhone screen recording, sample mode, Do Not Disturb on | 7 s | Start the recording on Ask, already loaded. |
| 3 | Photos → Screenshots album scroll | iPhone screen recording; the 24 sample PNGs saved to a **test** phone | 6 s | Never a personal camera roll. |
| 4 | Rooms → Chats → back | iPhone screen recording, sample mode | 11 s | |
| 5 | Today: Tock's card and the handful | iPhone screen recording, sample mode | 9 s | |
| 6 | Add to Calendar → calendar event → Add | iPhone screen recording, **real mode** on the test phone | 9 s | Record twice; hold the filled event 2 s. Cut if no backend. |
| 7 | A friend's phone opens rding.dev/shots | Filmed with a third phone over the shoulder | 9 s | Real hand, no cut between typing and Today. |
| 8 | Choose screenshots page → picker → reading | iPhone screen recording, real mode, from the Home Screen icon | 11 s | **If no backend:** the Choose screenshots page only. |
| 9 | Pizza flow from See reply to the tracker | iPhone screen recording, sample mode | 13 s | The caption covers the whole shot. |
| 10 | Numbers card | Rendered from deck slide 7 | 7 s | |
| 11 | End card | Rendered from deck slide 12, with the shots. wordmark and the subhead added | 5 s | |

Captions: Figtree, bottom third, never over the app's own text. Music: one quiet track, ducked under the voice, up for shot 6.

## Rehearsal checklist

Before the day:
- [ ] Every row of the claim map checked against the live site. A row that fails is cut from both scripts, not reworded to fit.
- [ ] `node launch/tools/dryrun.js` prints "all ok" against the live site (it checks the links, the sample-mode strings of the 90-second script in order, and that no sms:/mailto: link fires). Passed on a local build of `bf5ec5c`.
- [ ] Sample Ask on the live site: the pottery question answers with the flyer. A local build (latest checked: `57ea36d`) also answers free-form questions such as the party address, a warmer demo; test it on the live site first.
- [ ] The pizza flow in sample mode still plays as C8 describes. Match video 1:05 and stage 0:57–1:15 to it.
- [ ] Real mode on the test phone, with a test screenshot dated after the recording day: **Add to Calendar** on iPhone Safari; write down each sheet that appears, in order, and script exactly those.
- [ ] Deck slide 6's QR opens `https://www.rding.dev/shots/` on three phones, including one Android.
- [ ] Real mode, only if the backend is live: choose five screenshots, see them filed, delete everything, see them gone.
- [ ] Stopwatch: the 90-second read-through under 1:30; the 3-minute run under 2:50.
- [ ] A dry run where nobody in the room scans still has something moving on screen at every second.
- [ ] Psychologist review run again on any changed beat (`HANDOFF.md` rule 10).

On the day:
- [ ] Both test phones: Do Not Disturb, full battery, brightness up, Shots open in sample mode on Ask, no personal screenshots anywhere.
- [ ] Mirroring for phone A and phone B works on the venue projector; the switch between them is practised.
- [ ] Wi-Fi fallback: a phone hotspot.
- [ ] The presenter says the privacy lines and nothing beyond them.
- [ ] The presenter never says "it sent", "it ordered" or "it filed" about anything in the demo, and announces the scripted flow before it plays.
- [ ] If anything fails live: say what was supposed to happen, show deck slide 4, move on. Never fake it.

## Review log

- Psychologist review of draft 1 → draft 2: the honesty beat now describes the real fixture sequence and is spoken before the flow; no line implies Shots collects screenshots on its own; the subhead travels with the tagline; the second-device beat has a mirrored second phone; the calendar beat claims only what is counted; pace and prices fixed.
- Fact-check and local build of draft 2 → draft 3: the web button is **Add to Calendar**, not "Remind me"; sample mode's calendar tap only said "Sample: no reminder was made." (now "This is a sample, so nothing was added."), so the wordless calendar beat is filmed in real mode; in sample mode the pizza draft is scripted too, so the opening wow is now the pottery answer (not scripted) and the stage disclosure says "the draft and everything after it are staged"; free-form sample Ask fails, so only the pottery question is used; the over-cap message is "Shots has read all it can for today."; no tap counts ("one tap away" removed).
- Psychologist review of draft 3 → draft 4: the close says "tap a question" (free-form sample Ask fails); zoom on the source in the opening; the stage disclosure says "It's all made up. Nothing is sent or ordered."; the scripted flow is 10 seconds with one line ("It always stops and asks you first.") instead of 15 silent ones; "under a cent" instead of a precise estimate; "each with its next step".
- Draft 4 → draft 5 (Ryan's note on the live bugs and docs/PRO-BAR.md): a gate at the top; no number for Today; no "tap a question" close; the privacy line "We read only the screenshots you choose" removed (PRO-BAR M3).
- Draft 5 → draft 6 (the relay's `launch/reviews/1500-review.md`, two tired-judge critics, two psychologist passes, fact-checks 4 and 5): "built in one day" now says which numbers are from the day and that the web app came after (C9, video 1:18, stage 1:55); "Reply to Mom?" with **Show the sample reply** in sample mode (the app's confirm since `cb6839a`) and "Sample: Messages would open with this reply for Mom. Nothing was sent."; the stale "Remind me" warning removed; the privacy beat says the three lines word for word as their own sentences, never "they go" after "you pick"; slide 1 is the Ask answer, not Today (Captr); the numbers card says "The web app came after."; `launch/tools/dryrun.js` added to the rehearsal checklist and passes on every local build since `bf5ec5c`.
- Requests for the app session are in `HANDOFF-LAUNCH.md` Progress (the launch session cannot edit app code).
