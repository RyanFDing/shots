VERDICT: CHANGES (4)

Reviewed as a first-time visitor on an iPhone, from the captures in docs/screens/ and the code. No hard rule is broken. No button says Pay, Send or Book. Real-screenshot copy claims nothing was sent, ordered or added. Privacy copy stays on set facts ("Shots never pays or moves money."). The sample honesty lines ("Would be: …", "In a real flight, Tock would…", "In a real order you'd see the tracking here.") read as plain and kind. Four things still mislead or confuse.

1. MAJOR. src/app/shot/[id].tsx:197. Reported: my inference from reading both surfaces.
   - Person's reaction: they tap "I already signed up" on Today and the card leaves. They open a screenshot, tap Mark as done, and are told "Today and the rooms stay as they are." The two screens contradict each other. They think the app is broken or lying.
   - Fix: replace with `This is a sample, so it's marked done in this demo only. Nothing is saved.` It makes no claim about Today or the rooms.
   - Test: five people do Done on Today and then on a screenshot page, and are asked "what happened to your list?". Pass is 4 of 5 describing it as a demo.

2. MAJOR. src/app/shot/[id].tsx:371-372, with the label at line 354. The disabled button covers two different cases, past date and record (isRecordWhat, line 193), but the caption always says "This date has passed".
   - A receipt dated in the future, or a refund, is told its date has passed, which is false.
   - An overdue bill reads "Nothing coming up", which sounds like good news.
   - Fix, by case:
     - Record: label "Nothing to add", caption `This is a record, so there's nothing to add to your calendar.`
     - Past bill: label "Date has passed", caption `That date has passed, so there's nothing to add to your calendar.`
   - Test: show a receipt and an overdue bill to five people and ask "what does this tell you?".

3. MINOR. src/components/act/FlightStatusView.tsx:85. "the next update is scripted" is engineer jargon. A visitor may read it as "this was written by someone", or as nothing at all.
   - Fix: `Sample status · this next update is made up for the demo`

4. MINOR. src/components/ask/sampleNext.ts:28. After "What's the Wi-Fi password?" the answer already quotes the screenshot text (see ask-answer-phone-light.png). Tapping "What else does it say?" can then repeat the same quote. It looks like Ask has nothing more to give.
   - Fix: when the screenshot text is already in the previous answer, or is under about 60 characters beyond it, answer `That's all of it. The screenshot only says what's above.`
   - Test: tap every chip across the 8 sample screenshots and count the repeats. The target is 0.

## Status (07:25 PST)

1–3 applied as worded. 4 left: the answer before a follow-up is a summary, not the quote, so "What else does it say?" doesn't repeat it in the sample today.
