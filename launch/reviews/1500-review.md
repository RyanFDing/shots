FOR THE MAIN SESSION: read this and fix the BLOCKER and MAJOR findings.

# 1500 review: the tired judge and final QA (launch kit)

Relay session, slot 1500, run 2026-11-28 11:02–11:15 PST, on `finish` at `70ebd71` (the launch kit's latest commit, 29 minutes old, so the launch session is alive and this is a review only). No other file was changed.

## What was run

- `npm ci`; `npx vitest run`: **717 passed (717)**.
- `EXPO_BASE_URL=/shots npm run build:web` (no backend): exported; postbuild wrote 87 route pages.
- `dist/` served at `/shots/` with `launch/site/` at `/shots/launch/`, the way Pages does. Every launch page, the PDF, `og.png` and `/shots/today/`, `/ask/`, `/welcome/` returned 200.
- Headless Chromium at 390×844 and 1920×1080, light and dark: landing, verdict, storyboard, all 12 slides of the deck and all 3 of the 60-second deck (arrow keys). **No console errors, no failed requests, no horizontal overflow anywhere**; the slide counters advance 1/12 to 12/12.
- App walk at 390×844 from the landing page: "Try it with sample screenshots" lands on sample Today in 1.4 s. Today shows "3 for today" and "1 more due this week · Money →". Ask: the pottery starter answers "Pottery class sign-up closes Fri, Nov 20." with the Pottery night card and Add to Calendar. Free-form "What's the party address?" and "How much was the electric bill?" both answer with their screenshot. "best pizza place" gets "That isn't in these sample screenshots. Try one of these:". The pizza flow strings match DEMO.md C8 exactly ("Review text to Mom", "Draft a reply to Mom?", "Draft reply to Mom", "Sample: Mom would get this. Nothing was sent.", "Sample reply: a large pepperoni.", "Preview the order · $24.75").
- Pitch numbers checked against the repo. They hold: caps 150 / 20 / 1,000 (`convex/lib/importPlan.ts:7-9`), about $0.004 a read (`docs/COSTS.md:23`), "44 of about 275" (README at `c8c3612`, lines 76 and 80), 24 sample screenshots (Rooms 6+5+6+6 plus 1 Unsorted; Ask footer says 24), "See it work" (`src/app/welcome.web.tsx:43`), the deck QR encodes `https://www.rding.dev/shots/` (`launch/tools/build-deck.py:9`).
- GitHub Actions: "Web (GitHub Pages)" run #140 (`70ebd71`) and #142 (`79a970a`, 19:08 UTC) **succeeded**. So the current kit and app are deployed. Nobody has opened what was deployed (see M3).

## BLOCKER

None. Nothing in the kit is broken, and no claim I checked is false about the app.

## MAJOR

**M1. "Built in one day" sits on top of a product that was not built in one day.**
- Where: `launch/site/deck/index.src.html:334` (slide 7 headline "Built in one day. Not tested with real users yet."), `launch/site/deck/60/index.src.html:282`, `launch/DEMO.md:34, 55, 74` (spoken: "Three of us built it in one day"), `launch/site/walkthrough/index.html:259`.
- What a person sees: a judge opens the link from slide 6, uses the web app, sample mode, caps and recovery link, then hears "built it in one day" over it. They were not. All of that was built on Nov 28: 148 commits since `6239faf`, TypeScript grew from about 20k to 28.7k lines, and tests from 474 to 717. Anyone who checks the repo history finds this out. That breaks Ryan's own rule that a demo never claims what it did not do, and the kit's other honesty work loses credibility with it. The landing page already gets this right: "Built in a day … then finished so friends can use it" (`launch/site/index.html:182`).
- Smallest fix: say what the numbers are about. Slide 7: "Built in a day. Finished after. Not tested with real users yet." with "474 tests on the day · 717 now" (or keep 474 and add a line). Spoken: "Three of us built the core in one day: 108 pull requests, 474 tests. Then we finished it so anyone can open it." Do the same in the 60-second deck and the storyboard, and add a C9 row note in DEMO.md. POSTS.md lines 30 and 37 are about the hackathon day and are fine as they are.

**M2. The demo-moment slide hides the proof it talks about.**
- Where: `launch/site/deck/index.src.html:300-303` (slide 4). DEMO.md also names it as the fallback "if it fails live".
- What a person sees: at 1920×1080 the slide says "with the flyer right under it", but the flyer is a thumbnail about 70 px wide inside a phone picture about 380 px wide. From the back of a room you see a list row that says "Pottery night", not a flyer. DEMO.md's own direction for the video ("zoom 2× on the answer and the source card … so the source is the biggest thing on screen") is not followed on the slide that stands in for the video.
- Smallest fix: put `../assets/shots/01-pottery-flyer.jpg` on slide 4 as a large inset beside or overlapping the phone, with the close date visibly circled or marked, and let the phone picture shrink. At 390 px, keep the current layout.

**M3. "It's live. Open it now." is still unverified on the live site, and the kit never makes that gap impossible to miss.**
- Where: deck slides 6 and 12, the 60-second slide 3, `launch/WRITEUP.md:15`, `launch/site/index.html`, and the gate in `launch/DEMO.md:12-19`, which still quotes Ryan's capture (Ask failing, Today 8, deep links 404).
- What a person sees: if any of those three bugs are still live, the QR on the projector opens a broken demo. This sandbox cannot reach www.rding.dev (curl returns 000), so I could not check either. What is new since the gate was written: Pages runs #140 and #142 succeeded for `70ebd71` and `79a970a`, and the local build of that code passes all three checks (results above).
- Smallest fix: (a) in DEMO.md's gate, add the green Pages runs as evidence (still not proof); (b) put the three checks as the very first lines of `launch/README.md`, as a 60-second "before you show this to anyone" list with the exact `curl -o /dev/null -w '%{http_code}'` commands and "open on a phone → See it work → tap the pottery question → count Today". Ryan reads that file first.

## MINOR

1. **Slide 5's crops look cut off.** `launch/site/deck/index.src.html` slide 5 (the three `crops/*` images). At 1920 the "Lena" name is cut through at the top of step 1, a blue sliver shows at its bottom, Money and Ideas are cut through their keepers in step 2, and a pink button sliver shows under step 3. It reads as unfinished on a projector. Fix: recrop with clean margins, or end each crop at a whole element.
2. **The app pictures on slides 1 and 8 are too small to read when projected.** Their app text is about 10–13 px at 1920. Slide 8's claim ("shows the few things due soon first") depends on reading it. Fix: crop slide 8 to the Today card plus "Ready for you", like the tile crops on slide 3.
3. **A stale warning in DEMO.md.** `launch/DEMO.md:47` says "Do not tap through to the screenshot's own screen until its copy says Add to Calendar (`docs/screens/shot-*` still showed 'Remind me')". On the web the screenshot page now says "Add to Calendar" / "Add due date to Calendar" (`src/app/shot/[id].tsx:272-276`). "Remind me" is only in the native branch. Fix: delete the sentence. Tapping through to the flyer is a stronger 0:03 beat.
4. **The verdict page is about 13 phone screens long** (10,848 px at 390 px wide; 5,176 px at 1920). The verdict comes first, which is right, but the scorecard stacks into long cards. Fix: on narrow screens, put each scorecard row in a `<details>` with the dots in the summary.
5. **"474 tests passing" undersells the finished product** (slide 7, slide 10 "with 474 tests", WRITEUP "Numbers"). The repo has 717 passing tests now. This folds into M1's fix.
6. **For the app session (pass it on under Progress): the send step's button says "Draft".** In the sample pizza flow, the screen titled "Message, exactly as it will go" / "A text can't be unsent." has its confirm button labelled **Draft reply to Mom**, and the next screen says "Mom would get this". On stage the presenter says "It always stops and asks you first" while the driver taps a button that reads like it is only drafting. A confirm button should name the effect ("Send to Mom", with the sample note after).
7. **Not verified here:** whether the QR scans (no decoder in the sandbox; the encoded URL is correct in the build script), swipe navigation on the decks, and anything in real mode (no backend reachable). The rehearsal checklist in DEMO.md already covers scanning on three phones.

## The tired judge's one-line read

The kit is tidy, honest and consistent. Every number I checked traces to the repo. Two things would cost points in the room: the "one day" line, which a judge can disprove from the commit history, and a demo slide whose proof is a thumbnail. Fix those two and check the live link once.
