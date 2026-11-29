# Launch kit in an hour: the template

How to make this same kit (positioning, deck, demo scripts, storyboard, verdict, Q&A, write-up, friend page, posts) for Ryan's next hackathon project. Written from what worked and what had to be redone for Shots on 2026-11-28. The Shots files in `launch/` are the worked example for every step.

## Before you start (5 minutes)

Gather, in one brief file like `HANDOFF-LAUNCH.md`:
- **The facts of the day**, as numbered bullets: the event, your entry (team size, what was built, the numbers, what was submitted, what judges could open, votes), each placed entry (what it did, what it lacked, votes), who decided the ranking, and your own lessons. Every comparison in the kit cites these bullets ("Day, bullet N"), so write only what you know.
- **The product's honesty and privacy rules**: what the product may claim, which privacy facts may be said word for word, and which flows are scripted.
- **Where the live app is** (URL), whether it has a guest or sample mode, and the app's real screens if they exist.

If any of these is missing, the kit will invent it. Stop and write it first.

## The order, with time boxes

| # | Make | Time | Copy from | The one rule that matters |
|---|---|---|---|---|
| 1 | `POSITIONING.md` | 8 min | `launch/POSITIONING.md` | Thesis in **one sentence** with no invented words. Tagline plus a subhead that makes it true. A "what we never say" list. |
| 2 | Psychologist audit of 1 | 3 min (agent) | — | Act on every BLOCKER and MAJOR before anything else uses the positioning. |
| 3 | Deck (12 slides) | 12 min | `launch/site/deck/index.src.html` + `launch/tools/build-deck.py` | One idea per slide. Order: name and verb · feeling · product in one picture · demo moment · how it works · it's live (QR) · numbers · why come back · money · why us/now · next · the ask. |
| 4 | `DEMO.md` | 8 min | `launch/DEMO.md` | Write the **claim map first**: every spoken line → what the app really does → source. Then the scripts. The honesty beat goes *before* any scripted flow. |
| 5 | Storyboard page | 5 min | `launch/site/walkthrough/index.html` | Replace the `FRAMES` array; use real screens, sketches only in dashed boxes. |
| 6 | `VERDICT.md` + page | 8 min | `launch/VERDICT.md`, `launch/tools/build-verdict.py` | Verdict first, in one line. Every fact cites a Day bullet; everything else is marked *judgment*. Include the vote-versus-ranking row if both exist. |
| 7 | `QA.md` | 4 min | `launch/QA.md` | The incumbent (what big app already does this), the look-alike teams, privacy, cost per user, why return, real vs scripted. If the honest answer is "undecided", say that. |
| 8 | `WRITEUP.md` | 3 min | `launch/WRITEUP.md` | Pitch + analogy, "try it in 60 seconds", numbers including the zero ones, "where we are", "what is scripted", sponsor sections. |
| 9 | Friend page | 2 min | `launch/site/index.html` | Sample button first. The exact privacy lines. One screen on a 390×844 phone. |
| 10 | `POSTS.md` | 2 min | `launch/POSTS.md` | Three posts (X ≤ 280 characters, LinkedIn) and one group-chat message a friend would forward. A list of banned hype words at the top. |

Then the review round (runs while you render):
- Psychologist review on the deck, the scripts and the friend page together.
- An `opus` critic playing "a tired judge on their 40th demo" on the deck, given the rendered PNGs, not just the HTML.
- A fresh fact-check subagent on all of `launch/` against the brief and the app's docs.

## Assets, reused

- Fonts: subset the app's own fonts to WOFF2 with `pyftsubset` (`python3 -m pip install fonttools brotli`), Latin plus arrows and €; about 65 KB for four faces. See `launch/site/assets/fonts/README.md`.
- Characters or logo art: generate standalone SVGs from the app's source, as `launch/tools/keepers-svg.mjs` does, rather than redrawing.
- QR code: `python3 launch/tools/qr.py <url>` prints an inline SVG; `build-deck.py` drops it into `{{QR}}`.
- Real screens: build the web app locally and capture them with Playwright at 390×844, `deviceScaleFactor: 2`. Shots' recipe:
  ```sh
  EXPO_BASE_URL=/shots npm run build:web          # the app's static build
  # serve dist/ at /shots and launch/site at /shots/launch (a 20-line node server; 404s fall back to /shots/404.html)
  # open /shots/today?sample=1 etc. and screenshot; keep them in launch/site/assets/screens/ with a README
  ```
  Using the real screens matters: shown a mock-up, a judge's first question is whether it is the real app.

## Render and check (10 minutes, scripted)

- Every slide and page at **390×844** and **1920×1080**, light and dark, with a script that flags any slide whose content is taller than the screen. Look at montages, not single shots.
- Projector test: body text at least about 2.8 vmin; nothing that carries honesty (the scripted line, privacy) in small grey type.
- On phones, hide the QR code (you can't scan your own screen) and show the URL as a button.
- Click the friend page's buttons against a local build of the app; check that each lands where its label says.

## Lessons from doing it for Shots

1. **Test the demo questions on the real build before writing them into scripts.** Shots' scripts first used questions that sample mode could not answer ("I can't reach your screenshots right now"). Only the app's built-in question worked.
2. **The tagline will overclaim.** "You screenshot it. Shots remembers it." implied auto-import, which the web version doesn't do. The fix was a subhead that always travels with it. Look for the gap between the slogan and the first tap.
3. **Sample flows that are scripted must be announced before they play**, with a caption over the whole beat. Saying it afterwards reads as being caught.
4. **Never quote a price or a cost before it's measured.** Write "pending COSTS.md" (or the project's cost doc) in the cell and say "being measured" out loud.
5. **The verdict is for the builder, not the audience.** Be blunt, put the verdict first, and separate facts (with their bullet numbers) from judgment on every line. For Shots, the most useful finding was in the data: Shots got the most votes of the three but did not win.
6. **Use agents by job:** `opus` for the psychologist and the judge critic, `sonnet` for fact-checking, `haiku` for mechanical reformatting. Never `fable`.
7. **Never let a time claim cover more than it should.** "Built in one day" was true of the hackathon numbers and false of the web app judges would open, and the repo history shows the difference. Say which numbers belong to the day and which came after ("the core in one day, the web app since").
8. **Copies of the app's pictures go stale.** The app re-rendered its sample screenshots (weekdays fixed) and the kit's copies kept the old ones, so a slide's "the screenshot it came from" didn't match the app. Regenerate copies from the app's source files on every sync and check for drift (Shots: `launch/tools/crops.sh`, plus a byte-compare of `assets/shots/` against `demo-screenshots/png/`).
9. **Show the proof at the size of the claim.** A slide that says "with the flyer right under it" needs the flyer big enough to read from the back of the room, not a thumbnail inside a phone picture.
10. **Script the dry run.** One command that walks every scripted beat against the live site and prints "all ok" or the misses (Shots: `launch/tools/dryrun.js`). It turns "re-check every claim before recording" from a chore nobody does into a minute, and it catches app changes between syncs.
11. **Check what a reviewer says before you apply it.** Reviewers are right most of the time and confidently wrong some of the time. For Shots, a critic said nothing answered "why can't someone copy it?" (Q&A 13 did), and a fact-check found "payments aren't built" when a checkout screen existed but was switched off. Open the file it cites before changing a line.
12. **Keep everything static and self-contained:** inline CSS and JS, assets beside the page, no CDN. It then deploys by copying `launch/site/` into the app's static site (see `.github/workflows/web.yml`).

## Checklist before sharing

- [ ] The live link opens on an iPhone in sample or guest mode.
- [ ] Every claim in the claim map has been checked against the live build that day.
- [ ] The fact-check found zero untraced claims.
- [ ] No price, user number or cost appears without a source.
- [ ] The privacy lines are exactly the allowed ones, on every page that asks for anything.
- [ ] Nothing negative about other teams beyond the facts in the brief.
