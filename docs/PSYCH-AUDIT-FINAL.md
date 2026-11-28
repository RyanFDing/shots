VERDICT: CHANGES (9)

# Psychologist audit, holistic: the whole first visit, link to next day

Mode: audit. Scope: the first visit and the second day as one experience, not single screens. Screen-level nits already in `PSYCH-REVIEW-*.md`, `CRITIC.md` and `QA-2.md` are not repeated.
Evidence: `docs/screens/*.png` (welcome, welcome-sample-only, today, today-full, rooms, shot, act, remind, ask, ask-answer, settings, import, recover, desktop welcome and act), `public/og.png`, and the code paths cited below. There are no captures of real mode (reading, the keepers card, a real Today), so those steps are read from code.
Labels: **measured** (from code or a capture: it will happen), **reported** (docs, bug reports, people's own words), **my inference** (reasoning, no data). No usage data for Shots exists yet.

## Arrival state

Priya, 27, went to college with Ryan. At 10 pm she's on the couch, half-watching TV, and his link lands in a group chat: "finished my hackathon thing, try it". She taps it on her iPhone because Ryan sent it, not because she needs anything. She'll give it about a minute. She wants to see quickly whether it's clever and whether it's for her. Her worry: her screenshots hold bank balances, chats and a boarding pass, and this runs on a friend's server. She doesn't want to be the friend who tried it and found nothing to say. She won't read paragraphs. If her own screenshots give her something useful in that minute, she'll keep it. If not, she'll reply "cool!!" and never open it again.

The second visitor is a judge on a laptop with two minutes per entry. They stay in the sample and judge whether the product is real or a mock-up.

## Journey, as one experience

| Step | What Priya thinks and feels | Where it can go wrong | Evidence |
|---|---|---|---|
| Link preview | "Shots? Ryan's thing." The monsters look friendly. | In the iMessage bubble the title is just "Shots" and the description text in the image is tiny. "Shots" could be a photo app, vaccines or drinks. | og:title is "Shots" (`web-postbuild.mjs:98`), measured. The legibility at bubble size is my inference. |
| Welcome | "Oh, it finds the stuff I screenshotted and forgot." She gets it in one read. | Nothing major. The sample card is the obvious tap. | `welcome-phone-light.png`, measured. |
| See it work → sample Today | "Cute. Pottery deadline, Mom's pizza, a late flight." The banner makes it plainly a sample. | The flight and pizza flows show things the real product never does (below, M3). | `today-full-phone-light.png`, measured. |
| Rooms, shot, Ask | Ask's "What's the Wi-Fi password?" is the moment she thinks "I have that exact screenshot". | Nothing at the journey level. | `ask-answer-phone-light.png`, measured. |
| "Use your own" | "OK, let's see what it does with mine." The three privacy lines are plain, and a friend built it, which helps. | The suggested picks ("a ticket, a bill, a chat") mostly can't reach Today (M2). | `bring.web.tsx:181`, `convex/lib/extraction.ts:40,141`, measured. |
| Picker | Hunts for the Screenshots album, picks 5, taps Add. | "Albums" may be "Collections" on iOS 18 and later (m7). | Reported (MacRumors, in `PSYCH-RESEARCH.md`). |
| Reading → "Meet your keepers" → keepers card → Continue | Some delight, then "just show me". | Two ceremony screens with counts before she sees any result (m6). | `import.tsx:232-235`, `keepers-card.tsx:76`, measured. |
| First real Today | The payoff moment. | At the top, a card about a private link that she should "treat like a password". Below it, often "That's today's handful." with nothing in the handful (M1, M5). | `today.tsx:225,251`, `States.tsx:106`, `handful.ts:31`, measured. |
| Next day | Nothing reminds her that Shots exists unless she added a date to her calendar. | Today said "Quiet from here until something needs you", which she reads as "it will tell me". On the web, nothing will (M1). | `States.tsx:108`, D10 (no web push), measured. |
| Calendar alert, days later | She taps "Open in Shots" in the event. | In a browser that isn't the one holding her library (her Mac via iCloud, or Safari after its 7-day storage clear), the page says "It may have been deleted." (M4). | `shot/[id].tsx:173`, `convex/shots.ts:25-27`, measured. The WebKit 7-day rule is reported. |

## The five questions

**1. In the first 10 seconds, does a person understand what Shots does and why it's worth their screenshots?**
What it does: yes. The headline, the lead ("brings back what's due: deadlines, bills, replies you owe"), the four room pills and one concrete card (pottery sign-up closes Nov 20) explain it in one glance (measured, `welcome-phone-light.png`). Why it's worth *their* screenshots is shown, not argued: one sample deadline. That's enough to earn a tap on "See it work". The privacy cost appears later on the hand-over screen, which is the right moment. The weak link comes before the welcome: in a chat bubble, the preview's only readable text is "Shots" (m9).

**2. What's the single biggest reason a friend would close the tab, and where?**
At the first real Today, right after she switches. Her own 5 screenshots often produce nothing on Today. When none of them scores importance 4 or more, the handful is empty, and Today shows Tock with "That's today's handful. Quiet from here until something needs you." over nothing. On iPhone Safari it sits under a card asking her to make a private link and "treat it like a password". To her this reads as "it didn't find anything, and now it wants me to do homework". Evidence (measured, code):
- `extraction.ts:40`: "A conversation is 1 or 2", "A booking, ticket or flight more than 14 days away is 3".
- `extraction.ts:141`: chats are capped at 2.
- `handful.ts:31`: the handful takes only importance 4 or more. The quiet fallback (`handful.ts:51`) takes only Ideas or Money items at 2 or less.
- `model.ts:171` then returns `done` with no rows, and `today.tsx:251` renders `DoneView` with no children.
- The hand-over screen suggests "A ticket, a bill, a chat" (`bring.web.tsx:181`). Of those three, only a bill that's due soon is sure to reach Today.

How often she gets the empty state is my inference. That the state exists and that the suggested picks lead to it is measured.

**3. Does the sample make them want to try their own? What happens at the moment they switch?**
Mostly yes. Ask with the Wi-Fi password and the pottery deadline are things everyone has a version of, and "Use your own" is one tap from every sample screen (measured, banner on every capture). The switch itself is clean: a reload into `/bring` with no sample data mixed in (`sample-mode.web.ts:40-47`), the three privacy lines, and the picker. Two things undercut it:
- The sample promises capabilities the real product doesn't have (M3), so the expectation she carries over is too high.
- The real payoff arrives late and is often thin: 5 picks, then reading, then "Meet your keepers", then the keepers card, then Continue, then Today, which may be empty (M1, M2, m6).

Count from tapping "Use your own" to the first real card: about 13 taps including the picker, plus the reading wait (measured from code; the picker taps are my estimate).

**4. What would make them come back tomorrow, and is that path actually there on the web?**
- What brings her back: a dated thing she added to her calendar. The event's notes hold "Open in Shots: …/shot/<id>" (`remind/[id].web.tsx:50`, measured). The Home Screen icon too, if she did the WayBack steps.
- What isn't there: push (D10), and a Shortcut that sends screenshots on its own (Needs Ryan).
- So the path exists only for people who tapped Add to Calendar. Nothing on Today says that this is how they'll hear back. "Quiet from here until something needs you" implies Shots will reach out.
- When the calendar link opens in a browser without her library, it tells her the screenshot "may have been deleted" (M4).
- The day-2 reward with 5 screenshots is the same 0 to 3 items as day 1, so it wears out within days (my inference).
- Week 2 risk: she has no reason to bring in more by hand (reported in `PSYCH-RESEARCH.md` F2). After 30 days without a visit her library is cleared (`retention.ts:13`, measured), and she is told only afterwards.

**5. Is anything trust-breaking?**
The privacy wording is clean. Only the three allowed lines appear (bring, Today's empty state, Settings), and I found no "never leaves your phone". Real mode never claims a send, order or filing (smoke test `NEVER` list; act copy says "Nothing is sent"). Three places still erode trust:
- **The sample advertises features that don't exist.** "In a real flight, Tock would watch the live status for you", "In a real flight, Tock would keep checking" and "In a real order you'd see the tracking here". Real mode has no flight tracking and no ordering (D10; `detect.ts` makes only replies, emails and calendar events). It's labelled sample, but the conditional is a promise about the real product. That's a demo pretending to be a roadmap (M3).
- **A false data-loss message on the return path** (M4).
- **"Read when you opened Shots."** on the sample's Just in card (`model.ts:249`). Nothing was read. The banner covers it, but it's the one line in the sample that claims live work (m8).

## Findings

### MAJOR

**M1. First real Today: "That's today's handful." over an empty handful, and a line that promises an alert the web never sends.**
- Screen: Today, `screen.kind === "done"` with no rows (`today.tsx:251`, `States.tsx:100-110`).
- What she experiences: her first real result is a sticker and a headline about a handful that isn't there. The next line, "Quiet from here until something needs you.", tells her Shots will speak up. On the web it can't (no push, D10), so she waits for a signal that never comes.
- Evidence: measured from code (see question 2). Day-1 retention for consumer apps is about 25% and day 7 about 8 to 13% (measured, benchmarks in `PSYCH-RESEARCH.md`), so the first real result carries most of the weight.
- Fix:
  - `today.tsx:251`: `{screen.kind === "done" ? <DoneView nothing={rendered.length === 0 && !hasCards} /> : null}`
  - `States.tsx:100`: `export function DoneView({ children, nothing }: { children?: React.ReactNode; nothing?: boolean })`
  - `States.tsx:106`: `{nothing ? "Nothing needs you today." : "That's today's handful."}`
  - `States.tsx:108`: `{WEB ? "Shots won't ping you on the web. A date you add to your calendar will remind you." : "Quiet from here until something needs you."}`
  - The footer already offers "Bring in screenshots" and "Browse your rooms".
- Prediction that can fail: among 5 friends who import screenshots with nothing due, at least 3 tap "Browse your rooms" or "Bring in screenshots" instead of closing the tab. Today's copy gets fewer than 2. Number to watch: the share of new real accounts with any second visit within 48 hours.
- Backfires for: people who did clear their handful. "Nothing needs you today." still reads true for them, but they lose the small "done" reward. Mitigated, because `nothing` is set only when nothing was rendered.

**M2. The hand-over screen suggests picks that can't reach Today.**
- Screen: `/bring`, `bring.web.tsx:181`: "A ticket, a bill, a chat."
- What she experiences: she does exactly what it says, picks a chat and next month's concert ticket, and Today shows nothing.
- Evidence (measured): chats are capped at importance 2 (`extraction.ts:141`). A ticket more than 14 days away is 3 (`extraction.ts:40`). The handful needs 4 or more (`handful.ts:31`).
- Fix:
  - `bring.web.tsx:181`: `<Lead>Ones with a date work best: a bill, a sign-up, a ticket for this week. Shots reads them and files each one into a room.</Lead>`
- Prediction: the share of first imports whose first Today is `focus` (not `done` or empty) rises from baseline by 15 points or more. Cheapest test: log `screen.kind` on the first Today after `/import`, one week before and after the change.
- Backfires for: someone whose screenshots are all chats and recipes. She may feel she has nothing "right" to pick and stall. The headline "Pick 5 screenshots you saved for a reason" still invites anything, and Rooms and Ask still pay off for those.

**M3. The sample advertises flight tracking and ordering that the real product doesn't have.**
- Screens: the flight act and the pizza act.
- Where in code:
  - `src/lib/act/scenarios/flightStatus.ts:35`: "In a real flight, Tock would watch the live status for you."
  - `flightStatus.ts:36`: "Review live flight status"
  - `FlightStatusView.tsx:85`: "In a real flight, Tock would keep checking"
  - `PizzaOrderFlow.tsx:96`: "In a real order you'd see the tracking here."
- What she experiences: "if I bring in my boarding pass, it'll watch my flight." She does, and gets a deadline card. A judge who asks "does it really order?" finds that it doesn't. Either way the product looks like it oversold, which is Ryan's hackathon lesson in reverse.
- Evidence: measured. D10 rules out airline and merchant integrations, and `detect.ts` builds only reply, email and calendar acts.
- Fix (the scripted flows stay, the promise goes):
  - `flightStatus.ts:35`: `ready: SAMPLE_MODE ? "Sample only. Shots doesn't check real flights." : …`
  - `flightStatus.ts:36`: `cta: "Review flight status"`
  - `FlightStatusView.tsx:85`, done branch: `"Sample status · Shots doesn't check real flights"`
  - `PizzaOrderFlow.tsx:96`: `SAMPLE_MODE ? "Sample only. Shots doesn't place real orders." : …`
- Prediction: ask 5 people after the sample "what would Shots do with your boarding pass?" With the old copy, 2 or more say "track it". With the new copy, 0 do.
- Backfires for: judges scoring ambition. The sample now reads as a concept piece inside an honest product. That's the right trade under rule 8.

**M4. The return link says "It may have been deleted." when the library is only in another browser.**
- Screen: `/shot/<id>` opened from the calendar event's "Open in Shots" (`shot/[id].tsx:168-176`).
- What she experiences: the alert fires on her Mac through iCloud, or in Safari after a week away. She taps the link. The screenshot "may have been deleted", which is the exact fear from her arrival state, and false.
- Evidence:
  - Measured: `shots.detail` returns null, or throws and falls back to null, for any visitor who isn't the owner (`convex/shots.ts:25-27`, `useSafeQuery(..., null)`).
  - Reported: WebKit clears script-writable storage after 7 days of Safari use without interaction with the site, and Home Screen apps keep separate storage from Safari (WebKit 2020 policy; bug 181849; sources in `PSYCH-RESEARCH.md`).
- Fix: `shot/[id].tsx:173`: `<Text …>It may be in Shots on another device or browser, or it was deleted.</Text>`. Optionally, on the web only, add `<PsstButton kind="outline" label="Paste my link" onPress={() => router.push("/recover")} />` above "Back to Today".
- Prediction: on a desktop browser that holds no library, 5 of 5 people asked "what happened to it?" answer "it's on my phone", not "it got deleted".
- Backfires for: someone whose screenshot really was deleted. The line still says so, last.

**M5. On iPhone Safari, the first thing above her first real result is a password-flavoured task.**
- Screen: Today, `<WayBack />` at `today.tsx:225`, above the reading, focus and done views.
- What she experiences: "Make your private link first. … Treat it like a password. It works once." appears before she has seen what Shots found. Asking her to protect something before she values it feels premature, and "password" raises the stakes she came in worried about.
- Evidence: measured placement. The reaction is my inference. Earlier reviews tuned the card's words (`PSYCH-REVIEW-ACCOUNT.md` 5-7) but never its position relative to the first result.
- The hard part, said plainly:
  - The team needs the link made, because without it a Home Screen install or a Safari clear strands her library (reported, WebKit), and the card is the main return path.
  - She needs to see value first, or there is nothing to protect.
  - Both can't win at the top of the screen.
- Fix: move `<WayBack />` from `today.tsx:225` to directly after line 251 (`{screen.kind === "done" ? <DoneView … /> : null}`). It stays on the first screen but comes after her result. Keep its words.
- Prediction: links made per new real account (`recovery.create` calls over accounts with `read > 0`) falls by no more than a third. Among 5 friends, at least 4 can say what Shots found in their screenshots before they mention the link card.
- Backfires for: people who leave right after their first result. They never scroll to the link and lose the library to a clear. If links made drops by more than a third, move the card back.

### MINOR

**m6. Two ceremony screens between reading and the result.**
- Where: `import.tsx:232-235` sends "See your keepers card", then `keepers-card.tsx:76` "Continue", then Today.
- The card repeats the counts that "Meet your keepers" just showed. It also prints "PSST · NOV 28" (`keepers-card.tsx:45`), an old name, at the moment she's judging whether this is a real product.
- Fix: `import.tsx:233-234`: `label={done ? "See what's due" : "Skip to Today"}` and `onPress={() => router.replace(demoRead === null ? "/today" : "/keepers-card?demo=1")}`.
- Test: time from "Read 5 screenshots" to the first Today render drops by two screens. With 5 people, none asks "where are my screenshots?".
- Backfires for: people who enjoyed the keepers reveal. "Meet your keepers" still shows it.

**m7. Picker path.**
- Where: `bring.web.tsx:186`, "In the picker: Albums → Screenshots."
- Since iOS 18 the album may sit under Collections (reported, MacRumors, `PSYCH-RESEARCH.md` step 6).
- Fix: "In the picker, Screenshots is under Albums or Collections." Check on one iPhone running iOS 18 or later.

**m8. "Read when you opened Shots." in the sample.**
- Where: `model.ts:249`. Nothing was read.
- Fix: `if (item.section === "justIn") return FIXTURES ? "A sample, read ahead of time." : "Read when you opened Shots.";`, with `import { FIXTURES } from "@/lib/fixtures";` at the top.
- Backfires for: no one.

**m9. The link preview's readable text is only "Shots".**
- Where: `web-postbuild.mjs:62` uses the page title for og:title. For the root page that title is "Shots" (`:98`).
- Fix: at `:62` (og:title) and `:69` (twitter:title), `content="${esc(route === "" ? "Shots: what's due in your screenshots" : title)}"`. The tab title stays "Shots".
- Test: paste the link into iMessage and Slack, and ask 5 people what the app does from the bubble alone.

## The 3 changes with the biggest payoff (each under an hour)

1. **M1, an honest empty first Today.**
   - `today.tsx:251`: pass `nothing={rendered.length === 0 && !hasCards}`.
   - `States.tsx:106`: `{nothing ? "Nothing needs you today." : "That's today's handful."}`
   - `States.tsx:108`: on the web, "Shots won't ping you on the web. A date you add to your calendar will remind you."
2. **M2, steer the picks toward what Today can show.**
   - `bring.web.tsx:181`: "Ones with a date work best: a bill, a sign-up, a ticket for this week. Shots reads them and files each one into a room."
3. **M3, the sample stops promising features that don't exist.**
   - `flightStatus.ts:35`: "Sample only. Shots doesn't check real flights."
   - `flightStatus.ts:36`: "Review flight status"
   - `FlightStatusView.tsx:85`: "Sample status · Shots doesn't check real flights"
   - `PizzaOrderFlow.tsx:96`: "Sample only. Shots doesn't place real orders."

All three keep the hard rules: no Pay, Send or Book buttons, no claimed send, order or filing, the privacy lines untouched, no swipe, and no layout change. M4 (one line at `shot/[id].tsx:173`) is the next cheapest and protects the only return path.

## Open questions (for Ryan)

- **Retention against the privacy-copy rule.** The server clears an inactive anonymous library after 30 days (`retention.ts:13`). Rule 9 forbids retention claims, so she learns this only after it has happened (`today.tsx:208`). Is a heads-up allowed? Without one, the week-5 returner meets a cleared library.
- **Real-mode captures.** There are none for reading, the keepers card, or a real Today with 5 screenshots. M1, M2 and M5 rest on code paths. One real 5-screenshot run on an iPhone would confirm them.
- **Is 5 the right first ask?** Fewer picks means fewer dated items and a higher chance of the empty state in M1. More picks means more cost for Ryan and more picker effort for her. Measure `screen.kind` on the first Today before changing the number.

## Status (08:19 PST)

All nine applied as worded by 08:21 PST: M1–M3 (c3c3bef), the preview image and title (m9), M4 (not-found wording with Paste my link), M5 (the link card after the first result), m6 (straight to Today after reading), m7 (Albums or Collections), m8 (the sample's 'read ahead of time').
