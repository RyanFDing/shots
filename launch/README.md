# Shots launch kit

What the finished Shots would have shown at the YC Consumer Mobile Hackathon, and an honest look at whether it would have won. Made by the launch session on 2026-11-28 from `HANDOFF-LAUNCH.md`. Published at **https://www.rding.dev/shots/launch/** by `.github/workflows/web.yml` (it copies `launch/site/` into the Pages build).

## Before you show this to anyone (60 seconds)

This session could not open the live site, so these three are unchecked there. They passed on a local build of the same code, and the Pages deploy succeeded; see the gate in [`DEMO.md`](DEMO.md).

1. Links: each must print `200`.
   ```sh
   for p in "" today ask welcome launch/ launch/deck/; do curl -s -o /dev/null -w "%{http_code} /shots/$p\n" "https://www.rding.dev/shots/$p"; done
   ```
2. On a phone, open `rding.dev/shots`, tap **See it work**, go to Ask and tap **When does the pottery sign-up close?** It must answer "Pottery class sign-up closes Fri, Nov 20." with the flyer under it.
3. Back on Today, count the cards under "3 for today": it must be 3, not 8.

If any fails, don't share the link or scan the QR; show deck slide 4 instead.

Or run every scripted beat in one go from a laptop: `node launch/tools/dryrun.js` (needs Playwright). It opens the live site in sample mode, checks each link returns 200, walks the 90-second script's sample beats (Ask, Today, Rooms, the calendar sheet, the pizza flow) for every string the scripts quote, and confirms nothing tried to open Messages or Mail. It ends with "all ok" or the list of misses. It passed against a local build of `bf5ec5c`.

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
| The 90-second demo as a self-playing storyboard film (lane S6; real app screens, captions, no sound; "not a recording") | `site/film/` |
| Demo storyboard, 11 frames, and a 48-second silent capture of the sample beats from the real app | `site/walkthrough/` · video: `site/walkthrough/media/sample-run.mp4` |
| The verdict | `site/verdict/` |

## Rebuild

Run from the repo root.

```sh
python3 launch/tools/build-deck.py       # both decks from their index.src.html (QR code and screenshot wall inlined)
python3 launch/tools/build-verdict.py    # verdict page from verdict.tpl.html and the scorecard data in the script
node launch/tools/keepers-svg.mjs        # keeper SVGs from src/design/keepers-v2/keeperArt.ts
node launch/tools/render-extras.js       # og.png link preview and the deck PDF (needs Playwright)
python3 launch/tools/qr.py <url>         # prints an inline SVG QR code (needs: python3 -m pip install qrcode)
sh launch/tools/crops.sh                 # the deck's crops, from the 2x captures in site/assets/screens/ (ImageMagick)
node launch/tools/dryrun.js [base-url]   # checks every scripted sample beat on the live site (default) or a local build
node launch/tools/serve.js <dir> 8787    # serves a local web build the way GitHub Pages does (usage in its first lines)
node launch/tools/recapture.js [base]    # recaptures the app pictures in site/assets/screens/ from that build
node launch/tools/film/film.js <outdir>  # re-records the silent sample capture (see the comments in it)
```

Edit `site/deck/index.src.html`, not `index.html`. The 60-second deck takes its styles from the 12-slide deck; edit only its `<main>`. App pictures live in `site/assets/screens/`: 2x captures from a local build of the app (see the README there).

## Rules this kit follows

From `HANDOFF.md`: rule 8 (real data never claims what it didn't do; scripted flows only in sample mode, announced before they play) and rule 9 (the only privacy facts, word for word: screenshots go to our server and an AI model to be read; we don't sell your data; delete everything anytime). From `HANDOFF-LAUNCH.md`: facts about the day only from "What we know about the day", and nothing negative about other teams. The positioning, deck, scripts, landing page, posts, write-up, Q&A and storyboard were reviewed by the psychologist agent; the deck was attacked by tired-judge critics (twice) and the verdict by three critics; the whole kit was fact-checked four times. See Progress in `HANDOFF-LAUNCH.md`.
