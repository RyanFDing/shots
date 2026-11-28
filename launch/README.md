# Shots launch kit

What the finished Shots would have shown at the YC Consumer Mobile Hackathon, and an honest look at whether it would have won. Made by the launch session on 2026-11-28 from `HANDOFF-LAUNCH.md`. Published at **https://www.rding.dev/shots/launch/** by `.github/workflows/web.yml` (it copies `launch/site/` into the Pages build).

## Read these

| File | What it is |
|---|---|
| [`POSITIONING.md`](POSITIONING.md) | Thesis, analogy, the one feeling, the first user, tagline and subhead, what we always and never say. |
| [`DEMO.md`](DEMO.md) | 90-second video script, 3-minute stage script, 60-second version, claim map, shot list, rehearsal checklist. |
| [`VERDICT.md`](VERDICT.md) | Would the finished Shots have won? Verdict first, scorecard, what still wouldn't be enough, the one change. |
| [`QA.md`](QA.md) | The 15 hardest judge questions, two sentences each. |
| [`WRITEUP.md`](WRITEUP.md) | The submission text, rewritten for the finished product. |
| [`POSTS.md`](POSTS.md) | Launch posts for X and LinkedIn, and a group-chat message. |
| [`TEMPLATE.md`](TEMPLATE.md) | How to make this kit for the next project in an hour. |

## Open these (in `site/`, served at `/shots/launch/`)

| Page | Path |
|---|---|
| Friend landing page | `site/index.html` → `/shots/launch/` |
| Pitch deck, 12 slides (arrows, swipe; `N` notes, `D` dark) | `site/deck/` · PDF: `site/deck/shots-deck.pdf` |
| 60-second deck, 3 slides | `site/deck/60/` |
| Demo storyboard, 11 frames | `site/walkthrough/` |
| The verdict | `site/verdict/` |

## Rebuild

Run from the repo root.

```sh
python3 launch/tools/build-deck.py       # both decks from their index.src.html (QR code and screenshot wall inlined)
python3 launch/tools/build-verdict.py    # verdict page from verdict.tpl.html and the scorecard data in the script
node launch/tools/keepers-svg.mjs        # keeper SVGs from src/design/keepers-v2/keeperArt.ts
node launch/tools/render-extras.js       # og.png link preview and the deck PDF (needs Playwright)
python3 launch/tools/qr.py <url>         # prints an inline SVG QR code (needs: python3 -m pip install qrcode)
```

Edit `site/deck/index.src.html`, not `index.html`. The 60-second deck takes its styles from the 12-slide deck; edit only its `<main>`. App pictures live in `site/assets/screens/` (copied from `docs/screens/`, plus captures of the scripted sample flows; see the README there).

## Rules this kit follows

From `HANDOFF.md`: rule 8 (real data never claims what it didn't do; scripted flows only in sample mode, announced before they play) and rule 9 (the only privacy facts: our server and an AI model read them; we don't sell your data; delete everything anytime; plus SPEC's "We read only the screenshots you choose"). From `HANDOFF-LAUNCH.md`: facts about the day only from "What we know about the day", and nothing negative about other teams. The positioning, deck, scripts, landing page, posts, write-up, Q&A and storyboard were reviewed by the psychologist agent; the deck was attacked by a tired-judge critic and the verdict by a second critic; the whole kit was fact-checked twice. See Progress in `HANDOFF-LAUNCH.md`.
