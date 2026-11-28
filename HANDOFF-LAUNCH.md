# HANDOFF-LAUNCH: the pitch, the demo and the verdict for Shots (launch session)

Status: written 2026-11-28 by Ryan's local session. Everything here is a decision unless marked **OPEN**.
You are a cloud session with this repo and nothing else. A second cloud session is finishing the app itself at the same time (`HANDOFF.md`). **Read `HANDOFF.md` first**: its Goal, Hard rules 1 to 14, "Where things stand" and product decisions D1 to D10 all apply to you. This file adds your job.

## Your job, in Ryan's words

> "try to give me a picture of what the end hackathon product would have been with pitch demo slides"

> "to see whetehr the finished product would have dominated the competition in these hackathons when given enough time"

## Ownership

- You write only inside `launch/` and this file. The app session owns everything else. Never edit app code, `docs/`, `README.md` or `.github/`.
- Same branch `finish`. Before every push: `git pull --rebase origin finish`. Push after each milestone. If a push to `finish` is refused, push to `claude/finish-launch` instead (rebase on `origin/finish` or `origin/claude/finish-app`, whichever is newer, before each push), note it under Progress, and keep going; the app session merges that branch so the site gets published.
- Everything under `launch/site/` is published at `https://www.rding.dev/shots/launch/` by the existing workflow. Keep it static, self-contained HTML (inline CSS and JS, images beside it, no CDN, no build step). It must read well on a phone and on a projector, in light and dark.
- This repo is public. Write nothing negative about other teams or people. Use only the facts in "What we know about the day" for comparisons.

## What we know about the day (use these, invent nothing)

- YC Consumer Mobile Hackathon, San Francisco, 2026-11-15. Code allowed from 10:00 AM, submissions closed 6:30 PM. Required sponsors: Capy, Revyl, Convex. First place: a YC interview and an iPhone each.
- Shots: three people, one day, 108 merged PRs, 474 tests, about 20k lines of TypeScript, an original cast of four keepers. Submitted a 49-second wordless film with captions (https://www.youtube.com/watch?v=W6rpVYRAjoI). The "Live app" link on the submission pointed at GitHub, so judges had nothing to open. Shots got 7 community votes. It was one of three screenshot apps in the field.
- Terrarium won first overall: a shared pixel-art island where friends appear live. It had no live link, no numbers, no business model and no AI in the app, and 3 votes. Its strength was taste, one cause-and-effect moment that worked on a real phone, and selling a feeling.
- Dreamsy placed: "Roblox where the studio is AI". It pitched a platform with numbers (36 games live, about 490 tests), a money loop, a narrated 80-second video that said the name and the verb in the first two seconds, and a live link with guest access. 6 votes.
- So the ranking came from the judges, not the vote.
- Ryan's lessons from the day: the demo and the write-up matter most and got too little time; the build was hard and the demo undersold it; UI and design matter a lot for consumer mobile; the name changed an hour before the deadline; demos must read as real, and real data never claims what it did not do.
- Lessons from studying the winners: say the name and what it does in the first 2 seconds; a headline per scene; answer judges' questions in order (does it work, what is in it, is it social, where is the money, why can't someone copy it); lead with a number; sell a feeling the judge has had; one wordless cause-and-effect moment; a second-device moment; a live link that opens on a phone with guest access; every spoken claim gets a visible line on screen; an honesty section.

## Deliverables, in order

1. **`launch/POSITIONING.md`**: one-sentence thesis ("who does what, and what they couldn't do before"), the "X where Y" analogy, the one feeling, the narrow first user, three candidate taglines with a pick and why. Run the psychologist agent on it before moving on.
2. **Pitch deck: `launch/site/deck/index.html`.** The deck the team would have shown with the finished product. 10 to 12 slides, arrow keys and swipe, one idea per slide, big type. Order: name and verb · the feeling (the screenshot graveyard) · the product in one picture · the demo moment · how it works in three steps · it is live, open this link (QR code to the live site, drawn inline) · numbers · why people come back · money (free caps, paid tier, unit cost from `docs/COSTS.md` once the app session writes it; until then mark the cell "pending COSTS.md", never guess a price) · why us and why now · what is next · the ask. Use real app pictures: start with `docs/readme/*` and `demo-screenshots/png/*`, switch to `docs/screens/*` when the app session adds them (copy them into `launch/site/`). Keep the app's look: Fraunces headlines, Figtree text, the four keepers.
3. **Demo scripts: `launch/DEMO.md`.** A 90-second video script and a 3-minute stage script, each as a two-column table: the spoken line, and exactly what is on screen at that moment. Every claim maps to something the finished web app really does in sample mode or real mode (read the app session's `docs/SPEC.md` when it exists). Include the first-10-seconds wow, the wordless cause-and-effect moment, and a second-device moment. Then a shot list and a rehearsal checklist.
4. **Interactive walkthrough: `launch/site/walkthrough/index.html`.** A click-through storyboard of the 90-second demo at phone size, one frame per beat with its caption, so Ryan can see the finished pitch without a video. Clearly a storyboard, not the app.
5. **The verdict: `launch/site/verdict/index.html` and `launch/VERDICT.md`.** Would the finished Shots have won? A scorecard on the criteria that seem to have decided the day (feeling, demo moment, live link, polish, numbers, money, originality in a field with three screenshot apps), Shots as submitted vs Shots finished vs what is known of the two winners. Be blunt and specific, verdict first. Ryan wants brutal honesty, not comfort. Say what still would not have been enough and what one change would have mattered most. Mark every judgment as judgment and every fact with its source line from this file.
6. **Judge Q&A: `launch/QA.md`.** The 15 hardest questions with two-sentence answers. Include: how is this different from Apple Photos search, the other two screenshot apps, and a notes app; privacy; cost per user; why people return; what is real vs scripted.
7. **Write-up: `launch/WRITEUP.md`.** The submission text rewritten for the finished product: pitch plus analogy, numbers, an honest "where we are" line, a "what is scripted" disclosure, sponsor sections.
8. **Friend landing page: `launch/site/index.html`.** One screen: what Shots is, a button to the app, "try it with sample screenshots", the three privacy facts allowed by `HANDOFF.md` rule 9, links to the deck, walkthrough and verdict.
9. **Launch posts: `launch/POSTS.md`.** Three short posts for X and LinkedIn and one group-chat message a friend would actually forward. No hype words.

Run the psychologist agent on the deck, the landing page and every script before calling them done. Have a critic subagent (`opus`) attack the deck as a tired judge on their 40th demo, then fix what lands.

## After the deliverables (keep going until 19:00)

- A second deck variant: a 3-slide, 60-second version.
- Render every slide and page in a headless browser at 390×844 and 1920×1080, look at the pictures, fix overflow and contrast.
- Fact-check pass by a fresh subagent: every number and claim in `launch/` traced to this file, `HANDOFF.md`, or the app session's docs. Remove what cannot be traced.
- A reusable template: `launch/TEMPLATE.md` describing how to produce this same launch kit for Ryan's next project in an hour.

## Progress

- 2026-11-28: file written; nothing built yet.
- 2026-11-28 03:45 PST (launch session start): push to `finish` works, so no fallback branch. Rule-4 notes (I cannot write `docs/DECISIONS.md`, so they live here): (1) `.claude/agents/psychologist.md` asks for model `fable`, which rule 11 forbids, and the cloud session does not register it as an agent type; I run it as a general-purpose subagent on `opus` with that file as its instructions, reply inline, no vault copy. (2) `docs/readme/*` is not on `finish`; I copied the four images from Ryan's old `main` (`c8c3612`) into `launch/site/assets/app/`.
- Shared assets in `launch/site/assets/`: subset WOFF2 fonts (Fraunces, Figtree, Shantell Sans), keeper SVGs generated from the app's art by `launch/tools/keepers-svg.mjs`, the 24 sample screenshots as 600 px JPEGs.
- Deliverable 1 done: `launch/POSITIONING.md`, draft 2 after a psychologist audit (1 blocker, 3 major, all fixed; log at the bottom of the file).
- Deliverable 2 done (v2): `launch/site/deck/index.html` (edit `index.src.html`, then run `python3 launch/tools/build-deck.py`, which inlines the QR code and the screenshot wall). 12 slides, arrows, swipe, `N` speaker notes, `D` dark. Psychologist review (3 blockers, 4 major) and an `opus` tired-judge critic both acted on: no auto-import or TestFlight claims, readable proof on slide 4 (Lena's party address, no aged dates), slide 7 says "not tested with real users yet", money cells still "pending COSTS.md".
- Deliverable 3 done (draft 2): `launch/DEMO.md`. Psychologist review (2 blockers, 3 major) acted on. The claim map ties each spoken line to a HANDOFF decision or a file.
- Deliverable 4 done: `launch/site/walkthrough/index.html`, 11 frames, plays at real speed.
- Deliverables 5 to 9 done: `launch/VERDICT.md` + `launch/site/verdict/` (built by `launch/tools/build-verdict.py` from `verdict.tpl.html`), `launch/QA.md`, `launch/WRITEUP.md`, `launch/site/index.html` (friend landing page), `launch/POSTS.md`. Psychologist review of landing, posts, write-up, Q&A and storyboard (2 blockers, 7 major) acted on.
- After-list: 60-second 3-slide deck at `launch/site/deck/60/`.
- 2026-11-28 ~04:20 PST: built the app locally (`EXPO_BASE_URL=/shots npm run build:web`, no backend) and served it with `launch/site` at `/shots/launch/` like Pages does. The landing page's sample button lands on Today in sample mode. Real screens captured into `launch/site/assets/screens/` and now used in the deck (slides 3, 4, 5, 8), the 60-second deck and the storyboard, replacing mock-ups. The live site cannot be fetched from this cloud session (proxy 403), so nothing was checked on rding.dev itself; the Pages run for `bcec3a0` was green.
- **Found in the app (for the app session), seen in that local build at `1d4dd29`:** (4) In sample mode Ask answers only its built-in templated questions (the pottery one and "When is the …?"). Every other question, including the app's own starters "What's the Wi-Fi password from Mom?", "What are my flight details?", "What was that recipe?" and the "Ask next" chips ("Where is the class?"), gets "I can't reach your screenshots right now." That reads as broken to a friend in sample mode, and the Wi-Fi starter names Mom while the sample screenshot is from Rae. (5) SPEC sample step 4 ("Sample: nothing was sent." on each step that would send) is not in that build; the pizza flow still ends "Order placed" with only the top banner saying sample. (6) `?sample=1` lasts one page load; the launch landing page now also sets `localStorage["shots.sample"]="1"` on tap, the same key `enterSampleMode` uses. (7) Ask's footer says "23 screenshots brought in" while sample mode has 24 (one is Unsorted; fine if intended).
- **For the app session** (the launch session cannot edit app code): (1) in sample mode the pizza flow ends "Order placed" with a tracker and the flight flow ends "Claim sent to the airline." (`src/components/act/PizzaOrderFlow.tsx:154`, `delay.ts` `doneFixture`). Allowed by rule 8 because sample mode is labelled, and the demo script announces it before it plays, but a closing line like "Demo: nothing was ordered or sent." would be safer. (2) The sample screenshots' dates are all November 2026 and have passed, so Today's handful in sample mode may be empty or stale; the deck and scripts avoid saying any sample date aloud. (3) The launch kit claims D6's caps as "150 on your first import, then 20 a day"; if SPEC.md lands on different numbers, tell me in Progress here and I will change the deck.
