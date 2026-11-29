Psychologist review of the afternoon copy changes, project shots, for first-time iPhone friend and laptop judge.

VERDICT: CHANGES (3)

Not checked: docs/screens/*-desktop-*.png (item 5), the Can't-reach screen (item 2) and the hard rules on the Delete lines all read fine in code. Evidence labels: my inference throughout; no user testing.

1. MAJOR, loading screen: scripts/web-postbuild.mjs:119
   Feeling: a friend on a slow phone connection sees the same two words for up to 60 s and thinks it is frozen, then closes the tab. "Opening Shots…" is fine for 5 s and silent after that.
   Fix: keep the line, and add a second line that appears by CSS only after about 8 s (an animation delay, no script needed):
   `<p class="boot-line boot-slow">Still opening. A slow connection can take a minute.</p>`
   with `.boot-slow{opacity:0;animation:bootin .3s 8s forwards}@keyframes bootin{to{opacity:1}}` added to the style string on line 76.
   Test: throttle to slow 3G and ask five people at 20 s what they think is happening. Backfires for no one; the line says nothing false.

2. MAJOR, sample send button: src/components/act/pages.ts:58 (button `Reply to ${step.to}`), with src/components/act/PizzaOrderFlow.tsx:169 and pages.ts:87
   Feeling: a judge taps "Reply to Mom" and expects a reply to go or Messages to open. Nothing does, so it feels broken. The words "Mom would get this" also read like a send. The two sample lines disagree: one says Messages would open, the other says Mom would get it.
   Fix, sample mode only (real flows keep their label):
   - button: "Show the sample reply"
   - PizzaOrderFlow.tsx:169: `Sample: Messages would open with this reply for ${O.replyFrom}. Nothing was sent.`
   - FlowViews.tsx:170: "You can change the words. You send it yourself. Shots doesn't."
   Test: five people on the sample. Count how many say "it didn't work" after the tap. Backfires for a judge who wants to see an app open, so keep the "would open" wording.

3. MINOR, delete failure alert: src/lib/delete-everything.ts:12, with the alert title at src/app/privacy.tsx:42 (and settings.tsx)
   Feeling: "Couldn't save this" with "Shots is deleting everything, but…" is alarming and unclear about what failed. People will wonder whether their screenshots are gone.
   Fix: title "Deleting, but one setting didn't save". Body: "Your screenshots are being deleted. Automatic reading may turn back on after a restart. If it does, turn it off in Settings."
   Test: five people read it and say whether their data is being deleted. Backfires for no one; it is the same fact in plainer words.

Checked and OK:
- The web delete line (PrivacyLines.tsx:30) says "now" and "in the background", which is honest. The iPhone toast "Deleting everything now." is honest too.
- The Can't-reach copy is fine. "Nothing you chose was sent." shows only on Bring or Import.

## Status (17:03 PST)

All three applied as worded and checked in a browser: the loading screen adds the slow-connection line at 8 s; the sample button reads "Show the sample reply" and both sample lines say "Sample: Messages would open with this reply for Mom. Nothing was sent."; the iPhone alert is "Deleting, but one setting didn't save" with the new body.
