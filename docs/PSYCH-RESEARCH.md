# Psychologist research: Shots as a friend meets it from a link

Mode: research. Written 2026-11-28 by the psychologist agent. Inputs: `HANDOFF.md`, `docs/AUDIT.md`, `README.md`, the onboarding, tab and privacy screens' copy, `src/content/lines.json`, and seven 390×844 sample-mode web renders.

Labels: **measured** (a number from a study or product), **reported** (people's own words, bug reports, docs, press), **my inference** (reasoning, no data). No usage data for Shots exists yet, so every drop-off estimate below is my inference.

Not done as worded: the vault copy step was skipped on the caller's instruction. `blog.mozilla.org`, `arxiv.org` and `bugs.webkit.org` could not be fetched from this session (they are blocked by the network settings), so those sources are cited only from search-result summaries.

## Arrival state

Maya, 24, is in a group chat with Ryan. It's 10:40 pm and she's on the couch, half-watching something. Ryan drops a link with a line like "made this at a hackathon, try it". She has about 2,400 screenshots, mostly memes, outfits, a few tickets, a Venmo receipt and some chat receipts she would never want anyone to see. She taps the link because Ryan sent it. She gives it about 30 seconds of curiosity and has no task in mind. Her fear isn't "AI". It's narrower: "is Ryan going to see my screenshots?" and "is this going to be cringe?" She will not read paragraphs. If she likes it, she'll reply in the chat. If she doesn't, she'll close the tab and forget it exists, because nothing on her phone will ever remind her.

## Journey

| Step | What she thinks and feels | Why she'd drop | Fix |
|---|---|---|---|
| 1. Tap link | "Ryan's thing." She's mildly well-disposed because Ryan sent it (my inference). `rding.dev/shots` looks like a personal site, not a company. | A slow first load on cellular. The entry chunk is 1.1 MB (`docs/AUDIT.md`, measured). | First paint shows the keepers and the headline, with no spinner text. |
| 2. Welcome | The four keepers make her smile, or make her think it's a kids' app. "Takes about a minute" sounds like setup work. | Two intro screens come before any choice (`welcome.tsx`). | Put both choices on the first screen. |
| 3. Sample vs own | At 10:40 pm she picks sample (my inference). | The sample world isn't her life, so it can feel like a demo video. | Show a persistent "Sample screenshots" label and one guided striking result (F4). |
| 4. Sample Today | The sample is pinned to `DEMO_TODAY = "2026-11-15"` (`src/lib/fixtures.ts:8`). The render shows "closes Friday", "due Tue, Nov 24" and "Remind me Thu 9:00 AM" against a real date of Nov 28 or later. | "It's broken, these dates are past." | Frame the time: "Sample week · it's Sun, Nov 15 in here". |
| 5. Ask (sample) | The best moment: an answer with its source screenshot. | — | Make it the guided first tap. |
| 6. "Use my own" → picker | "I have to pick them by hand?" The brief's "Albums → Screenshots" may be wrong: since iOS 18, Screenshots sits under Collections → Media Types (reported, MacRumors). Native copy already says "Collections › Screenshots" (`priming.tsx`). | She can't find the album, then taps 150 thumbnails one at a time. | Give a path that matches the device, a "drag across rows to select many" tip, and ask for a small first batch (F2). |
| 7. Tap "Add" | Dead air. A WebKit report describes a delay after selecting 60 to 70 photos since iOS 16.4 (reported). | "It froze." | Before the picker: "your phone may take a few seconds". Show a count the moment the files arrive. |
| 8. Reading | "143 of 150 read" feels alive. "You can go to Today while they read" is good copy. | With no web push (D7), nothing calls her back if she leaves. | Open Today as soon as the first readings land. |
| 9. First real Today | It pays off only if her screenshots hold dates or money. Mostly memes means a full Ideas room and an empty Today. | "It didn't find anything for me." | Empty Today offers an Ask question built from her own rooms. |
| 10. Caps | "150 to start, then 20 a day" is fine said before the picker. Said after she has picked 400, it's a bait-and-switch. | Surprise. | State the cap and "newest first" on the "Use my own" screen. |
| 11. Add to Home Screen hint | "Why would I?" On iOS 26, Share can sit behind the ••• menu (reported). | She ignores it, or adds Shots and finds it empty (F1). | Change the timing and wording (F1). |
| 12. A week later | Nothing pulls her back. She returns only to hunt for "that screenshot". | "Where did my stuff go?" (F1). This is the main drop point. | F1, F2. |

## The 5 findings that should change the plan

**F1. On iPhone, Add to Home Screen and "a week later" can each silently lose her library.** This is the biggest risk.
- Evidence (reported):
  - WebKit bug 181849: "Add to homescreen apps don't share storage with Safari". It ran from 2018 to at least 2022; its status on iOS 26 is unconfirmed.
  - WebKit's 2020 policy deletes script-writable storage after 7 days of Safari use without interaction with the site. Home-screen apps keep their own counter.
  - iOS 26 opens every site added to the Home Screen as a web app by default.
- My inference: the D5 anonymous token lives in browser storage, so either path can leave her with a new, empty account. Her data is still on the server, but she can't reach it. To her it looks like "it deleted everything".
- Change to the plan:
  - Show the hint **before the first real import** ("Add Shots to your Home Screen first, so your screenshots stay with you").
  - Put "Used Shots before? Open with your code" (the D5 recovery code) on the empty state, not only in Settings.
- Only Ryan can verify this, on a real iPhone.

**F2. Picking screenshots by hand is not a habit anyone keeps. Design each return as a catch-up.**
- Evidence (reported, n=55 survey):
  - 21% screenshot several times a day and 45% several times a week.
  - People say screenshots "easily get lost in the album", "I never delete them", and they "want to use just once, but it stays in my camera roll".
- Evidence (reported, Binghamton study): screenshots left unreviewed are remembered worse.
- My inference:
  - Nobody opens a site weekly to tick thumbnails. The return trigger is a need ("where's that code?"), so Ask, not Today, is the return job.
  - Ask only knows what she brought in, so every return starts with an import.
- Change to the plan:
  - The import screen says "Last time: newest from Nov 28, 3:41 pm. Pick anything newer; we skip ones already read." D4's hash de-dup already supports this.
  - The first batch is about 20, not 150, so she gets a payoff in under a minute.
  - "20 a day" accrues up to 150. A hard 20-a-day limit punishes exactly the weekly returner who arrives with 60 new screenshots. Ryan's maximum weekly cost per person is unchanged (my inference).
  - The iPhone Shortcut (D4, Needs Ryan) is the retention feature, not an extra.

**F3. Her privacy question is "can Ryan see my screenshots?", and two lines of current copy are wrong for the web.**
- Wrong copy:
  - `privacy.tsx:14` and `today.tsx:177` say "We only read your Screenshots album". On the web she can choose any photo.
  - `lines.json` `priming.body` says "sent securely", which isn't one of rule 9's facts.
- Evidence (reported): consumer security advice warns that screenshots hold balances, one-time codes, IDs and chats, and tells people to ask "do I know who built this app?" (Trend Micro, Tom's Guide, allaboutcookies).
- My inference:
  - A friend's link answers "who built it". That earns trust, but it also makes the person running the server concrete.
  - Picking screenshots by hand is the strongest trust feature: she decides on each one.
- Change to the plan:
  - The web line becomes "We read only the screenshots you choose", followed by the rule 9 facts word for word.
  - Ryan must decide the honest answer to "can you see them?", because copy can't dodge it.

**F4. Sample mode needs a time frame and one guided striking result, and it should be measured by the bridge to real use.**
- Evidence (reported):
  - Vendors claim activation lifts from pre-filled empty states (Userpilot, Candu/Make). None are controlled.
  - At Projecturf, people deleted sample projects right away.
  - Userpilot says activation should require the person's own data.
- Evidence (seen in the renders): past dates against the real clock (journey step 4).
- Change to the plan:
  - A permanent banner: "Sample screenshots · it's Sun, Nov 15 in here".
  - After Today, guide her to one Ask suggestion, or the NW 88 flow.
  - End with "Try it on 20 of yours", and count taps on it as the success measure.

**F5. The keepers' playful voice lands on filing and success moments. It backfires when it jokes about her fear or about things that don't happen.**
- Jokes about reading her chats: `chats_02` "I didn't read it. Much.", `chats_05` "I heard nothing. I know everything." and `chats_01` "Ooh, juicy." The app does read her chats, and that's the fear an honest privacy line is trying to answer.
- Implied reminders: `deadlines_05` "I've got the clock on this one" and `deadlines_06` "I set three imaginary alarms". On the web nothing reminds her unless she exports an `.ics` (D7). That comes close to rule 8.
- `lines.json` calls the four names "retired", but the UI shows Tock, Murmur, Penny and Mote.
- Evidence: my inference, plus reported mascot fatigue (the Duolingo owl as a meme). There is no direct evidence for this audience, so test it.
- Change to the plan: use the existing plain `_s01`/`_s02` lines for privacy, money and time, and cut or rewrite the five lines above.

## Recommendations for the spec

Each item has the cheapest test and who it backfires for.

1. **Two choices on the first screen. Sample mode has a time-frame banner and one guided Ask tap.**
   - Test: five friends on the live link. Watch whether they reach an Ask answer within 60 s and whether anyone says "the dates are wrong".
   - Backfires for: people who want to look around freely and find the guided tap pushy.
2. **Show the Add to Home Screen hint before the first real import, and put the recovery code on the empty state.**
   - Test: Ryan on one iPhone running iOS 26. Import in Safari, add to the Home Screen, open it: is the library there? (5 minutes.)
   - Backfires for: people who don't want an icon yet and see the hint as one more step before value. Keep "Not now" one tap away.
3. **First real batch of about 20. Say the cap and "newest first" before the picker opens. Let the daily allowance accrue up to 150.**
   - Test: one number, the share of first imports that end with a non-empty Today.
   - Backfires for: people who want the full sweep now, and a small batch with no dates gives an empty Today. Offer "add more" right after.
4. **A picker hint that matches the device, plus a drag-to-select tip and an "your phone may pause" warning.**
   - Test: three iPhones (iOS 17, 18, 26). Time from tapping Choose to the files arriving, with 20 and 150 photos.
   - Backfires for: nobody much, though extra text on the screen.
5. **On the web, the privacy line is "We read only the screenshots you choose." Remove "securely". Ryan answers the "can you see them?" question.**
   - Test: ask five friends "who can see your screenshots?" after the first run, and compare their answer with the truth.
   - Backfires for: if the honest answer is "the person who runs the server can", some friends won't import at all. That cost is accepted under rule 9.
6. **Each return is a catch-up: "last time: newest from …, we skip ones already read". The `.ics` events from D7 carry a link back to the reading.**
   - Test: week-2 return, measured as the share of real accounts with any visit 7 to 14 days after the first import.
   - Backfires for: people who never use the calendar. Their only trigger stays Ryan re-posting in the chat.
7. **Cut or rewrite `chats_01/02/05` and `deadlines_05/06`, and use the plain lines for money and time.**
   - Test: show eight lines to five friends who are 20 to 30 and ask "which would you screenshot to make fun of?"
   - Backfires for: people who loved the cheekiness. Keep the jokes about filing, not about reading.

## Open questions

- On iOS 26, do Safari and home-screen apps still have separate storage? Does the 7-day rule hit the Convex Auth token on the web? (Needs a device, so it's for Ryan.)
- If she picks 400, which 150 get read? The spec should say "newest by date taken" and show it.
- What does she see when the global circuit breaker trips? It needs a plain line with the reset time that isn't worded as her fault.
- Would "Shots is free; Ryan pays for each read" build trust in the chat and seem odd to strangers?
- Will anyone keep picking by hand without the Shortcut? Measure week-2 returns before building more on the web import path.

## Sources

- Screenshot Habits survey (n=55): https://www.github.com/saraclay/Screenshot-Habits
- Binghamton screenshot memory study (press): https://www.consumeraffairs.com/news/screenshots-are-supposed-to-help-you-remember-a-study-found-the-opposite-082626.html
- WebKit bug 181849, home-screen apps don't share storage with Safari: https://bugs.webkit.org/show_bug.cgi?id=181849
- 7-day storage policy and home-screen counter: https://mjtsai.com/blog/2020/03/26/safari-13-1-third-party-cookie-blocking-and-7-day-script-writeable-storage/ and https://developer.apple.com/forums/thread/710157
- iOS 26 web app default and Share placement: https://webkit.org/blog/17333/webkit-features-in-safari-26-0/ and https://www.macrumors.com/how-to/save-safari-bookmark-web-app-iphone-home-screen/
- iOS 18 Photos, Screenshots under Collections → Media Types: https://macrumors.com/guide/ios-18-photos
- iOS Safari picker delay with many photos: https://bugs.webkit.org/show_bug.cgi?id=254616
- Retention benchmarks (day 1 about 25%, day 7 about 8–13%, measured, definitions vary): https://www.adjust.com/blog/what-makes-a-good-retention-rate/ and https://uxcam.com/blog/mobile-app-retention-benchmarks/
- Empty state and sample data claims: https://userpilot.com/blog/empty-state-saas/ and https://www.candu.ai/case-study-category/activation
- Screenshot privacy advice: https://allaboutcookies.org/dazzle-ai-camera-roll-privacy and https://www.tomsguide.com/ai/ai-image-video/viral-ai-photo-filters-are-everywhere-right-now-but-heres-why-you-might-want-to-delete-them
