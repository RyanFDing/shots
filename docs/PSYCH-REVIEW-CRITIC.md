VERDICT: CHANGES (4)

Psychologist review of the two design-critic passes. Person: a friend who got the link in a group chat, on an iPhone in Safari, about ten seconds, afraid someone reads their screenshots. Checked against PRO-BAR Part 1 and HANDOFF rules 8 and 9. Evidence labels: measured, reported, my inference. Everything below is my inference from the code and docs/screens captures; no outside data was needed.

## MAJOR

1. src/components/today/model.ts:183 and src/app/shot/[id].tsx:~322. The bill caption is unfinished and differs by screen.
   - Today, Remind and Ask show "Reminder Fri 9:00 AM, the day before. Shots never pays or moves money." The "closes" tail is only added for sign-ups, so for a bill "the day before" has no object.
   - The shot page says only "Reminder Fri 9:00 AM. Shots never pays…". Same action, two sentences.
   - The person reading a bill wants to know "before what?". A half-sentence reads as sloppy exactly where money is involved.
   - Fix: money gets its own tail: `the day before it's due`. Use `calendarCaption` on the shot page too, so every screen says the same thing.
   - Test: five people read each of the four captions for the Energy bill and say what the reminder is for. Pass is 5 of 5 saying "the day before the bill is due".

2. src/app/remind/[id].web.tsx:~90-100, and the "sample" note. The sheet repeats the button that opened it.
   - On the shot page the person taps "Add due date to Calendar". The sheet opens, titled "Add it to your calendar", with a button that says "Add due date to Calendar" again.
   - In sample mode, the one moment that shows the product working ends with "Sample: no reminder was made." That is honest (rule 8) but flat.
   - The sheet is really a choice of where the event goes, and the buttons should say so.
   - Fix, headline: `Where should it go?`
   - Fix, buttons: `Calendar app` and `Google Calendar`.
   - Fix, caption: keep the calendarCaption text.
   - Fix, sample note: `This is a sample, so nothing was added. With your own screenshot you'd get the event here.`
   - Test: five people tap the shot-page button in sample mode and are asked "what happened?". Count how many tap it twice or say "nothing happened".
   - Backfires for anyone who wants one tap. The sheet is still two taps, as before, but the labels now differ.

## MINOR

3. src/components/today/HandfulRows.tsx:12. The chip "Add date" reads as "this item has no date, add one".
   - The row already shows the date. PRO-BAR's verb is "Add to Calendar", and the chip's own accessibility label already says it.
   - Fix: `To Calendar`. It is 11 characters against the 104px cap and still short enough to keep the title.
   - Test: 5 people, "what does this button do?". For a bill row, a money chip could say `Due to Calendar`.

4. src/app/shot/[id].tsx:179 and :216, bill page. The same fact appears three times above the fold, and the useful number is missing.
   - The summary says "$51.30 due Saturday, November 21, 2026." The green keeper line says "Energy bill is due Sat, Nov 21." The fact row says it a third time.
   - The keeper line is the only one that drops the amount in the capture.
   - "Because it's a bill due." is clumsy.
   - Fix, keeper line: omit it when the summary already holds the date, or make it `$51.30 due Sat, Nov 21.`.
   - Fix, filed-in row: `Money · It's a bill with a due date.`
   - "Open the bill" only zooms the screenshot. That is fine, because the label is decided. Check on the five-person test that nobody expects it to open a payment site.

## Checked and fine (no change)

- **Welcome.** One sample entry, "See it work", is the card itself. "Use my own screenshots" sits under it, and "No app to install and no sign-up" is true. Rule 9: the no-backend footnote "Nothing of yours is read" is a truthful statement for that build, and it makes no claim about an AI provider.
- **Back.** A chevron plus the previous screen's name, with plain "Back" on deep links. Calm, and a 44pt hit area.
- **Not-found.** "There's nothing at this address." and "Go to Shots" are plain and don't blame the person.
- **Sample banner.** "it's Sun, Nov 15 in here" explains why "Friday" and Nov 20 are not the real calendar. A visitor on Nov 28 sees dates in the past, so the banner is needed.
- **Sample data.** Weekdays are right: Nov 20 is Friday, Nov 21 is Saturday, Dec 4 is Friday. "Saturday dinner" matches. No stray "Friday dinner" remains in src.
- **About.** The close control is present. The credit line is plain.
- **Today hero.** "3 for today" and the "Wrong? Fix it" link match PRO-BAR. The caption sits right under the button.
