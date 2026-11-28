# Shots: positioning

Status: draft 3, 2026-11-28, launch session (draft 3: the analogy and a competitor section, after Ryan's note about Captr). Psychologist audit run on draft 1 (verdict: 7 changes: 1 blocker, 3 major, 3 minor), all acted on; see "Audit log" at the bottom.
Sources: `HANDOFF.md` ("Where things stand", D1 to D10), `HANDOFF-LAUNCH.md` ("What we know about the day"), the hackathon README on Ryan's old `main` (`c8c3612`). Lines marked *judgment* are this session's opinion, not facts.

## Thesis, in one sentence

**For people who screenshot things "for later": Shots reads them, sorts them into deadlines, chats, money and ideas, and brings back the few that matter today, instead of leaving them buried.**

The longer version, for the write-up: it answers questions with the source screenshot attached, and gets the reply or calendar event ready; you send it. Before Shots, a screenshot did its job of capturing and then sank under all the others.

The keepers (Tock, Murmur, Penny Pocket, Mote) are introduced on the product slide, not in the thesis: the name means nothing until you see them.

## The analogy ("X where Y")

**Your camera roll, where you ask a question and the answer comes with the screenshot it came from.**

Changed 2026-11-28 (draft 3): the earlier analogy, "a to-do list you never write", sits almost on top of Captr's store headline, "Your screenshots, now today's list" (see "The direct competitor" below). Ask with the source is what Shots can show beyond that sentence, so the analogy leads with it. A psychologist review then rejected a second draft, "Search for your screenshots, where every answer comes with the screenshot as proof": "search" invites the Photos comparison, "every" is false for a not-found answer, "proof" overclaims a reading that can be wrong, and the wording echoed another product's (`docs/PRO-BAR.md` line 124).

Use it in the deck and the write-up only. Friends get the feeling line instead (below), because the people we want first do not keep to-do lists, and much of what they screenshot (an address, a Wi-Fi password, a recipe) is not a to-do.

Why this one (*judgment*): it starts from something everyone has (a camera roll full of screenshots) and the one thing we can show in two seconds: you ask, and the screenshot comes back with the answer, so you can check it.

Rejected:
- "A to-do list you never write: pick the screenshots you saved for later, and Shots turns them into the list." Too close to Captr's "Your screenshots, now today's list"; in a room that knows Captr it sounds like a copy.
- "A to-do list where you never type anything." Not true on the web: you choose the screenshots, and you type questions into Ask.
- "Apple Photos where screenshots remember why you took them." It invites the Photos-search comparison instead of escaping it.
- "An assistant whose brief is a screenshot." "Assistant" promises agency the app does not have on real data (`HANDOFF.md` rule 8: on real screenshots it only prepares; you send).

## The one feeling

**"I know I screenshotted that."** The thumb-scroll through a wall of screenshots for the one with the address, the deadline, the confirmation number, while someone waits. Then giving up and asking again.

What Shots trades it for: **someone kept it for you.** Not productivity, not inbox zero. Relief, and a little warmth, because the someone is a small character who looks after one room.

Why this feeling (*judgment*): it needs no explanation and most people with a phone will recognise it. Terrarium, the winner, was strongest at selling a feeling (`HANDOFF-LAUNCH.md`, "What we know about the day", line 3); what the judges actually weighed is not known.

**The friend-facing line:** "Ever scrolled forever for a screenshot you know you took? Shots finds it."

## The narrow first user

**A student or someone in their first job, roughly 19 to 26, who runs their life out of group chats and screenshots.** In one week they screenshot a club sign-up flyer, the group-chat message with the party address, a rent split, a flight change, a recipe and a meme. They already have the habit; what they lack is the second half.

What they need from Shots this week:
- The sign-up that closes Friday: tap "Add to Calendar" and their calendar does the reminding.
- The party address, found by asking "what's the address for Saturday?" and getting the screenshot back.
- The reply to Mom they forgot, drafted and waiting; they send it from Messages.

Why this user first (*judgment*): they likely screenshot the most, and they live in group chats where a link spreads. We chose a web link over an App Store install for them (`HANDOFF.md` D1, a decision, not evidence that they will open it). Not first: people whose deadlines arrive as email, not screenshots.

What they are not: "power users", "knowledge workers", or anyone who keeps a tidy notes app. Those people already solved this.

## Three taglines

1. **You screenshot it. Shots remembers it.**
2. **Later, handled.**
3. **Your screenshots, looked after.**

**Pick: 1. "You screenshot it. Shots remembers it."** Always with this subhead directly under it, so nobody expects their screenshots to arrive on their own:

> Choose the screenshots you saved for later. Shots files them, finds them, and brings back the ones that matter today.

Why (*judgment*):
- It says the name and the verb in the first two seconds, the first lesson from studying the winners (`HANDOFF-LAUNCH.md`, "What we know about the day", last line).
- It starts with something the listener already does, so it needs no setup.
- With the subhead, it is true on the web. Shots reads, files and finds; your calendar does the reminding. It does not "handle" anything on its own, which is why tagline 2 is out (it over-promises against rule 8).
- Tagline 3 is the warmest and fits the keepers; keep it for the keepers' own moments (the product slide, the landing page art), not as a second slogan.

One slogan everywhere: tagline 1. No variants ("You take the screenshot…") in any file.

## The direct competitor: Captr

What we know, and all we say about it (`docs/PRO-BAR.md`, line 11): **Captr is a screenshot organiser, rated 4.8 from 156 App Store ratings, whose store headline is "Your screenshots, now today's list."** Nothing else about Captr is claimed anywhere in this kit, and nothing negative is said about it.

How Shots is different, honestly:
- **On the core promise, the difference is thin.** "Your screenshots, now today's list" is close to Shots' Today's handful. A judge who knows Captr will hear Shots' Today as the same idea. *(judgment)*
- **What Shots can show:** Ask answers in a sentence with the source screenshot attached; it opens from a link in a phone's browser with no install and no sign-up for the sample (`HANDOFF.md` D1 to D3); it prepares the reply or calendar event and you send it (rule 8); and the four keepers. We don't know whether Captr does any of these, so we never say it doesn't.
- **What Captr has that Shots doesn't:** 156 App Store ratings. Shots has not been tested with real users yet.

So in any pitch: lead with Ask and the source, not with "a list for today". If asked about Captr, say what it is in its own words, admit the overlap first, then show what Shots does; never say what Captr lacks.

## What we always say, next to any upload

Exactly these three facts (`HANDOFF.md` rule 9), and the sample comes first:

- Your screenshots go to our server and an AI model to be read.
- We don't sell your data.
- Delete everything anytime.

"Try it with sample screenshots" is the first button anywhere a friend lands, so they see what Shots does before they hand it anything.

## What we never say

- That Shots sees new screenshots on its own. On the web, you choose them (`HANDOFF.md` D4). Native auto-import is a "what's next" line, never a present-tense claim.
- That Shots sent, ordered, paid, booked or filed anything on real screenshots. It prepares; you send (rule 8).
- A tap count ("one tap to send") unless it has been counted on an iPhone. The `sms:`, `mailto:` and `.ics` hand-offs open another app (D8).
- "Never leaves your phone", "private by design", which AI provider, how long anything is kept (rule 9).
- User numbers we do not have. As of the hackathon, Shots had not been tested with real users (hackathon README at `c8c3612`, "What we learned").
- Anything about other teams beyond the facts in `HANDOFF-LAUNCH.md`, or about Captr beyond the three facts above.
- "We read only the screenshots you choose." `docs/PRO-BAR.md` (fix M3) rules it outside the allowed privacy claims.
- That sample mode "sorts a pile of screenshots in front of you" SPEC does not say it does.

## Audit log

- Psychologist audit, draft 1 → draft 2: BLOCKER 1 (tagline implied auto-import) → subhead, new analogy, "never say" line. MAJOR 2 (thesis too long, used "keepers") → one sentence, keepers moved to the product slide. MAJOR 3 (reminders and one-tap overstated) → calendar wording, no tap counts. MAJOR 4 (no usable privacy line) → "What we always say" section, sample first. MINOR 5 (overstated sources) → relabelled. MINOR 6 (two slogans) → one. MINOR 7 ("to-do list" is a chore for friends) → analogy for judges only, feeling line for friends.
