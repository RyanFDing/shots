VERDICT: CHANGES (6)

# Psychologist review: "Slices 1-3 on the web"

Mode: review, 2026-11-28. Vault copy skipped as told. Read: the files named in the ticket, HANDOFF rules 8 and 9, the spec audit, plus the shared screens a web person reaches (`shot/[id].tsx`, `(tabs)/today.tsx`, `(tabs)/rooms.tsx`, `RoomsParts.tsx`). Code only, not renders. Labels: measured, reported, my inference.

Person: Maya, 24, 10:40 pm, iPhone Safari, Ryan's link from a group chat. She has just chosen 40 screenshots and wants to know what Shots will do for her.

**Audit follow-up.** Acted on: calendar wording in `model.ts`, `helpers.ts`, `remind/[id].web.tsx`; safe event titles (`safeEventTitle`); installed app opens Choose screenshots (`index.web.tsx`); the banner names "Sun, Nov 15"; the choose page order. Recorded as not built, not a defect: M6, left-out screenshots (`DECISIONS.md` line 22). Not acted on: the leftover "Screenshots album" copy (audit 8), and the Remind copy outside the web files (audit 1; see 1 below). I did not check the empty first Today (audit 5).

## BLOCKER

**1. The shot page still promises a reminder the web cannot send (rule 8).**
- Screen: a shot's detail page, reached from Today, Rooms or Ask.
- She experiences: the button reads "Remind me Thu 9:00 AM" with "One reminder, Thu 9:00 AM. Change it or turn it off later." She taps and lands on a sheet that says "Your calendar does the reminding." The two screens disagree. If she believes the first and never saves the event, she misses the deadline.
- Evidence: `src/app/shot/[id].tsx:269` and `:278`, with no web branch. The web sheet is `remind/[id].web.tsx`. Effect on her is my inference; the code is observed.
- Fix, web only:
  - Button: `Add to Calendar ${suggestion.short}`, or "Add to Calendar" when there is no suggestion.
  - Caption: "Your calendar does the reminding."
  - No-date caption: "No date found on this one, so there is nothing to add to your calendar."
  - Also check `RemindBody.tsx:82` and `ReminderViews.tsx:26,122`. Neither is on a web path as far as I can tell, so confirm and leave them.
- Test: `grep -rn "remind you\|Remind me\|turn it off" src` and walk each hit's route on web. It passes when none is reachable. Then ask five friends "will Shots remind you?"; it passes if none who skipped the calendar says yes.

**2. Privacy copy on web shows claims outside rule 9, and one is untrue.**
- Screens: Today with nothing yet (after "Delete everything" this is the first screen she sees), the empty Rooms page, the Rooms card "Pick more screenshots".
- She experiences: "We only read your Screenshots album. Your other photos stay on your phone." On the web she picked the files herself, and there is no album. On her own page this reads as a claim the product cannot keep.
- Evidence: `(tabs)/today.tsx:177`, `(tabs)/rooms.tsx:70`, `RoomsParts.tsx:92`, `lines.json:113` (murmur priming). Rule 9 allows only the three facts plus "We read only the screenshots you choose" on the web. The `(tabs)/today.tsx` empty footer also offers "Check for new screenshots", which looks at a Photos library the web does not have.
- Fix, web only, same sentence everywhere:
  - "We read only the screenshots you choose. Screenshots are sent to our server and an AI model to be read. We don't sell your data. Delete everything anytime in Settings."
  - Rooms card: "Choose more screenshots".
  - Today empty footer: remove "Check for new screenshots"; the single button reads "Choose screenshots".
- Test: grep web-reachable files for "album" and "stay on your phone". Zero hits passes.

## MAJOR

**3. "Opened in Calendar." can be false.**
- Screen: the Remind sheet and `effects.ts`.
- She experiences: the `.ics` path downloads a file. On iPhone Safari that shows a download or a preview, and she may never press Add. The screen then says "Opened in Calendar." and "Your calendar asks before it saves anything."
- Evidence: `remind/[id].web.tsx:46-47` and `effects.ts` (web branches). My inference about Safari behaviour; confirm on a phone.
- Fix: after the `.ics` download say "Event file downloaded. Open it, then tap Add." Keep "Opened in Calendar." only for the Google Calendar link. In `effects.ts`: title "Event file downloaded.", body "Open it to add it to your calendar. Nothing is added until you do."
- Test: one iPhone, tap through. Pass if the wording matches what she sees at each step.

**4. The evening Shortcut reads all screenshots without a choice, and the docs never say it.**
- Screen: `docs/SHORTCUT.md`, Shortcut 2.
- She experiences: the Choose page says "We read only the screenshots you choose." Shortcut 2 uses **Run Immediately** on "Is a Screenshot", so every screenshot from the last day, including a bank screen or a private chat, goes to the server and the model each night. She never chose them.
- Fix: add under Shortcut 2's heading: "This sends every screenshot from the last day, without asking. Turn off Run Immediately and choose Ask Before Running if you want to look first." Also cut "but cannot read your screenshots back" from the Privacy section (a security claim outside rule 9).
- Test: five friends read it; pass if each says it sends everything. Grep SHORTCUT.md for "cannot".

**5. A failed recovery link blames the link.**
- Screen: `recover.web.tsx`.
- She experiences: she opens her saved link on a bad connection and reads "This link has already been used or replaced." She stops trying and believes her library is gone.
- Evidence: `recover.web.tsx:41`. Any error except "Too many tries" gets that message. My inference on how people read it.
- Fix: keep that message only when the server's own sentence says used or replaced. Otherwise: "Couldn't reach Shots. Your link hasn't been used. Check your connection and try again."
- Test: open the link in airplane mode. Pass if the link still works afterwards.

## MINOR

**6. "Choose them again tomorrow" is wrong.**
- Screen: the chosen summary, `bring.web.tsx`.
- She experiences: when no reset time is known, it says "tomorrow". The reset is UTC midnight (4:00 PM Pacific), so "tomorrow" can be hours late or wrong.
- Fix: use `whenLabel(nextUtcMidnight(now), now)` as the fallback: "Choose them again after 4:00 PM today."
- Test: unit-check the sentence at 10:40 pm Pacific.

## Checked and fine
- Welcome, Choose screenshots and the chosen summary stay inside rule 9. Settings privacy lines are exactly the allowed four.
- The sample banner, the Remind web sheet and the `model.ts` calendar wording read honestly. No guilt, nagging or fake urgency.

Cannot be done as worded: nothing.
