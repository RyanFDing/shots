VERDICT: CHANGES (6)

Psychologist review of the PRO-BAR pass, 2026-11-28. Method: code read against PRO-BAR Part 1 and HANDOFF rules 8 and 9, plus today-phone-light and ask-notfound-phone-light. I did not run the app. I did not view every screenshot in docs/screens/. The ask-answer, rooms, room, shot and settings captures were not looked at, so those screens are judged from code only.

Checked and fine, no change needed:
- Welcome lead, card button "See it work" and the live card (welcome.web.tsx:23-43,73).
- The three privacy lines, verbatim, plain text, with the delete line as the button and the confirm and Keep wording (PrivacyLines.tsx:94-130). They sit above the picker on import (bring.web.tsx:147) and in Settings (settings.web.tsx:192-198).
- Today's budget logic and the "N due soon. Showing the first 3." line (budget.ts, today.tsx:235-240).
- Verbs: "Add to Calendar", "Add due date to Calendar", "Shots never pays or moves money."
- Sample done lines say "Nothing was sent / ordered" (pages.ts:84-88).
- Not-found is plain body text with the exact wording (sampleSearch.ts:64).
- Network error and Try again (AnswerBlock.tsx:239).

## MAJOR

**1. Shot page, failed read: "Your screenshot is still on your phone." (src/app/shot/[id].tsx:179)**
- Experience: a friend whose read failed has just learned that Shots uploads the image. This line says the opposite. It is the nearest thing in the product to "never leaves your phone", and it shows up when trust is lowest. On the web it is also not guaranteed true: the file may be a pasted or shared image.
- Evidence: rule 9; my inference on the reaction. The same file already has the right web wording at States.tsx:60: "Your originals are untouched."
- Fix: `WEB ? "Your original is untouched." : "Your screenshot is still on your phone."`
- Test: grep the web bundle for "on your phone" and expect zero hits on web-only paths. Add the string to the existing copy test.
- Backfires for: no one.

**2. Empty room on the web: false line plus a dead button (src/app/room/[key].tsx:22-25 and 153-165)**
- Experience: an empty Chats room says "New screenshots are read each time you open Shots." On the web nothing is read on open; only screenshots the person picked are read. Below it, the filled button "Check for new screenshots" calls runSync (sync.web.ts:72), which only uploads what was already queued. It does nothing visible. A friend taps it, sees "Checking", then the same empty page. That is a broken promise on the demo's own empty state. PRO-BAR's empty-state wording is "[Bring in screenshots]".
- Evidence: code, rule 8, PRO-BAR "Empty Today".
- Fix on the web: the body is "Bring in screenshots that belong here: {kind}." (use each room's existing first sentence, dropping the "New screenshots are read…" sentence). The button is "Bring in screenshots" and goes to /bring. Native keeps today's text.
- Test: on web, open /room/chats with no data and tap the button. Expect the import screen. Five people, 0 should be confused about what happened.
- Backfires for: no one.

**3. Ask, sample not-found: the sentence points at nothing (src/components/ask/AnswerBlock.tsx:171-197, composer chips in ask.tsx)**
- Experience (ask-notfound-phone-light.png): "That isn't in these sample screenshots. Try one of these:" is followed by about 500px of blank space. The suggestions are pinned above the keyboard, and the second chip is cut off at the right edge ("When…"). A person who types a real fear ("passport number") reads a colon with nothing after it. They may conclude it broke, or that the AI can't find their things, which is the failure PRO-BAR order item 1 exists to prevent.
- Evidence: screenshot, my inference on the reading.
- Fix: in sample not-found, render 3 starters from DEMO_STARTERS as full-width tappable rows directly under the sentence. Use `Ask: {question}` as the accessibility label. Hide the pinned chip row for that turn.
- Test: five people type an unanswerable question. Count how many tap a suggestion within 5 seconds. The goal is 4 of 5. Today I expect fewer, because they must hunt along the bottom edge.
- Backfires for: someone who wants to type again. The composer stays, so it does not.

## MINOR

**4. Native-only limited-access card says "Shots reads only the ones you picked." (src/components/rooms/RoomsParts.tsx:85)**
- PRO-BAR M3 puts "reads only the screenshots you choose" outside the allowed claims. This is the same claim. It is gated by `access === "limited"` (rooms.tsx:53), so web never shows it, but it is shared code.
- Fix: "You gave Shots some of your photos. Your rooms work with those." Keep the "Pick more screenshots" link.
- Test: copy grep for "only the ones you picked".

**5. Chats empty-room keeper line: "I'll never quote one back." (src/app/room/[key].tsx:23)**
- This is a privacy promise in a mascot voice, and Shots does quote chats back in Ask answers. It is in the keeper font, so it reads as a charming guarantee.
- Fix: "Nothing in Chats yet. Quiet in here."

**6. Import confirm: "The keepers read them in about a minute." (src/app/bring.web.tsx:138)**
- This is a time promise nobody has measured. HANDOFF requires the first-card time to be timed and recorded in docs/AUDIT.md. If I missed that figure it is still unchecked, and I did not find it. Five or more screenshots on a slow phone connection will miss "a minute", and the person has already been told a number.
- Fix: "The keepers read them and file each one into a room. You can look around while they work." Add the measured time once AUDIT.md has it.
- Related, no change: the headline asks for 5 while the line below says "You can bring in 150 screenshots." It follows the brief. It may read as "5 is the limit", but I have no evidence either way.

## Notes for the planner
- WayBack.web.tsx:74-76: "Show me how" and "Make a link" are both filled buttons. "Not now" is the outline one. The B2 spec names only [Show me how] [Not now]. I did not change it, but the dismissal is visually quieter than the two asks. The "dismiss once is final" flag lives in browser storage (WayBack.web.tsx:33), the same storage Safari may clear. That is acceptable, but note that the card can come back after a clear.
- Not reviewed in depth (time): room grid and headings, the shot page layout, and dark mode. No claim about them.
