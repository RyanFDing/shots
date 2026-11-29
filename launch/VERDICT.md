# The verdict: would the finished Shots have won?

Written 2026-11-28 by the launch session for Ryan. Draft 4: a third `opus` critic (about 16:05) found the verdict right, and six lines were fixed (listed in `HANDOFF-LAUNCH.md` Progress). Draft 3: an `opus` critic's attack on draft 1 as too generous; draft 3 adds Captr, the direct competitor found in Ryan's teardown (`docs/PRO-BAR.md`). Blunt on purpose.

## Verdict

**No. Ryan asked whether it would have dominated. It would not have. It would not have won, and nothing we know says it would even have placed: it still trails Dreamsy, the one entry we know placed.** *(judgment)*

- The finished version fixes one of the two mistakes we know the submission made, the missing live link, and scripts a narrated demo to replace the wordless film, which is written but not filmed (Day, bullet 2). It adds numbers and a money slide. Those were Dreamsy's strengths (Day, bullet 4). But on Dreamsy's own terms the finished Shots still trails. It has no output number like Dreamsy's "36 games live", and free caps with no paid tier are thinner than Dreamsy's money loop. *(judgment)*
- Terrarium won first with no live link, no numbers, no business model and no AI in the app (Day, bullet 3). So the things finishing adds were not what decided first place. *(judgment drawn from that fact)*
- Terrarium's strengths were taste, one cause-and-effect moment that worked on a real phone, and selling a feeling (Day, bullet 3). The finished Shots gets closer on all three, on paper. It is still a single-player organizer, one of three screenshot apps in the field (Day, bullet 2). *(judgment)*
- **Outside the room, a close promise is already on the App Store.** Captr, a screenshot organiser rated 4.8 from 156 App Store ratings, has the store headline "Your screenshots, now today's list" (`docs/PRO-BAR.md`, line 11). That is close to Shots' Today. The difference is thin there. What Shots can show is Ask, which answers with the source screenshot attached, plus a link that opens with no install. Whether that is enough to matter, nobody has tested. Captr has 156 App Store ratings; Shots has no users yet. *(judgment, except the three Captr facts)*
- "Given enough time" helps every team, not just Shots. A finished Shots would have faced a finished Terrarium and a finished Dreamsy. *(judgment)*

Completeness is not what won. The finished Shots is a better product and a better pitch, and it would still lose to a stranger idea that made a room feel something. *(judgment)*

**How to read this.** Every **fact** carries its source. "Day, bullet N" means `HANDOFF-LAUNCH.md` → "What we know about the day", bullet N (1 = the event, 2 = Shots, 3 = Terrarium, 4 = Dreamsy, 5 = "the ranking came from the judges", 6 = Ryan's lessons, 7 = lessons from the winners). A few facts come from `HANDOFF.md` or the hackathon README on Ryan's old `main` (`c8c3612`) and are cited that way. Everything else is marked *judgment*. We know nothing about the judges' rubric, how many places there were, the other two screenshot apps, or Terrarium's and Dreamsy's demos beyond those bullets.

## The scorecard

Ratings: ●●● strong · ●●○ mixed · ●○○ weak · ○○○ absent · ? not known. Every rating is *judgment*; the notes say what it rests on.

| Criterion | Shots, as submitted | Shots, finished | Terrarium (won) | Dreamsy (placed) |
|---|---|---|---|---|
| **The feeling** | ●○○ The keepers carried warmth, but the 49-second film was wordless, with captions (Day, bullet 2), and in Ryan's words the demo undersold the build (Day, bullet 6). | ●●○ It opens on a feeling most people know: "I know I screenshotted that." It has not been tested on anyone (`launch/POSITIONING.md`). | ●●● Selling a feeling was its strength (Day, bullet 3). | ? Not described (Day, bullet 4). |
| **The demo moment** | ●○○ No narration, and no moment a judge could try for themselves (Day, bullets 2, 6). | ●●○ Strong on paper (the Ask answer with its source, a second phone opening the link; `launch/DEMO.md`), but the narrated video is not filmed; a silent capture of the sample beats exists. The capture of the live site failed on Ask's own suggestion (`docs/PRO-BAR.md` gap 1); a local build (latest checked: `57ea36d`) answers it and free-form questions, but the live site is unchecked. | ●●● One cause-and-effect moment that worked on a real phone (Day, bullet 3). | ●●○ A narrated 80-second video that said the name and the verb in the first two seconds (Day, bullet 4). |
| **A live link** | ○○○ The "Live app" link pointed at GitHub, so judges had nothing to open (Day, bullet 2). | ●●○ `rding.dev/shots`: sample mode opens with no account (`HANDOFF.md` D1 to D3). Real mode is proven only by tests so far, and nobody has opened the live site from here (`HANDOFF.md` and `HANDOFF-LAUNCH.md` Progress). | ○○○ None (Day, bullet 3). | ●●● Yes, with guest access (Day, bullet 4). |
| **Polish** | ●●○ The native build was reviewed hard: a critic flagged 44 of about 275 screen mockups against our privacy rules and every one was rewritten (README at `c8c3612`). It was still a one-day build, and the name changed an hour before the deadline (Day, bullet 6). | ●●○ The web build swaps iPhone-only pieces for web equivalents (`docs/AUDIT.md` W7 to W9; screens in `docs/screens/`). Risk: on the web it can feel less native than the hackathon build. | ●●● "Taste" (Day, bullet 3). | ? Not described. |
| **Numbers** | ●○○ 108 merged PRs, 474 tests and about 20k lines existed (Day, bullet 2). Nothing we know says the submission led with them. | ●●○ It leads with one build number (deck slide 7, video 1:18) and says plainly that it has no user numbers yet. | ○○○ None (Day, bullet 3). | ●●● 36 games live, about 490 tests (Day, bullet 4). "36 live" is an output number; Shots has nothing like it. |
| **Money** | ●○○ Whop was in the stack (`HANDOFF.md` "Where things stand"). Nothing we know says it was pitched. | ●○○ Free with caps. `docs/COSTS.md` estimates about $0.004 to read one screenshot; a paid tier is not decided and payments are not switched on (D10; the hackathon's Whop checkout needs keys, `docs/SPEC.md`). It is honest, and it is thin. | ○○○ No business model (Day, bullet 3). | ●●● A money loop (Day, bullet 4). |
| **Originality** (Day, bullet 2: three screenshot apps in the field) | ●○○ One of three screenshot apps in the field. The four keepers were the original part (Day, bullet 2). | ●○○ Same category, and Captr (4.8 from 156 App Store ratings), already headlines "Your screenshots, now today's list" (`docs/PRO-BAR.md`). What Shots can show (answers with their source, drafts behind a confirm tap, an honesty rule) has to be told to a judge. | ? Only three entries are described at all (Day, bullets 2 to 4). *Judgment:* the most unusual of those three. | ●●○ "Roblox where the studio is AI": a known shape with a new engine (Day, bullet 4). |
| **Social** (added by us; *inference* that it mattered) | ○○○ Single-player. | ○○○ Still single-player. Sharing is a link to the app, not something you do with friends inside it. | ●●● Friends appear live on a shared island (Day, bullet 3). | ? A platform for games (Day, bullet 4); not described further. |
| **Community votes** (not the ranking, Day, bullet 5) | **7**, the most of the three (Day, bullets 2 to 4). | — | 3 (Day, bullet 3). | 6 (Day, bullet 4). |

**The vote row.** Shots got the most votes of the three (7, against 3 and 6) and did not win; the ranking came from the judges (Day, bullets 2 to 5). We don't know who cast the 7 votes, so they prove nothing about demand. They prove only that the room's preference did not decide the ranking. *(judgment)*


## What still would not have been enough

1. **Finishing it.** Two rows the finished version improves (link, numbers) are rows Terrarium scored zero on, and it still won (Day, bullet 3). Finishing makes the entry respectable. It does not change what kind of entry it is. *(judgment)*
2. **The category.** It was one of three screenshot apps in the field (Day, bullet 2). We don't know what the other two did. But "it reads your screenshots" was not the only such pitch the judges heard. Beyond the hackathon, Captr, with 156 App Store ratings, already headlines "Your screenshots, now today's list" (`docs/PRO-BAR.md`). On the Today promise, Shots' difference is thin; Ask with the source is what Shots can show, unproven with users. *(judgment)*
3. **The magic moved.** The hackathon iPhone build read the Screenshots album by itself, with auto-read on by default (README at `c8c3612`). The finished web version asks you to choose your screenshots (`HANDOFF.md` D4). That is easier to try and less magical to watch. *(judgment)*
4. **A web app at a mobile hackathon.** A link fixes "nothing to open". It may also cost points at an event called Consumer *Mobile*, where a native app on a real phone is the expected form. *(inference)*
5. **No users.** "Not tested with real users yet" is honest (README at `c8c3612`, "What we learned"). It is also exactly the gap a YC-style judge is likely to probe. A week of ten friends' real numbers would beat the one build number on slide 7. *(judgment)*
6. **Return without a nudge.** Today's handful is a reason to open the app, but nothing calls you back: "Add to Calendar" hands reminding to your calendar, and web push is "Next" (`HANDOFF.md` D7, D10). *(judgment)*
7. **The live demo's weakest point.** When the live site was captured, Ask failed on its own suggested question and Today showed 8 items (`docs/PRO-BAR.md` gaps 1 and 2). A local build (latest checked: `57ea36d`) fixes both, and `launch/tools/dryrun.js` passes every scripted sample beat on it; until the live site is checked, it is the single biggest live risk. *(judgment)*
8. **The film still isn't made, and "why can't someone copy it?" has a bet for an answer, not a moat.** The narrated video is written, not filmed; only a silent 48-second capture of the sample beats exists (`HANDOFF-LAUNCH.md` Progress). The judges ask "why can't someone copy it?" (Day, bullet 7); `launch/QA.md` 13 admits the features can be copied and bets on a habit (a library that gets more useful the longer you keep it, a cast people remember), unproven until month-one retention is measured: honest, and thin, with Captr already on the App Store. *(judgment)*

## The one change that would have mattered most

**The idea: make it social.** *(inference, unproven)* By this verdict's own argument, completeness did not decide first place, and Terrarium, the one entry that beat everything, was the social one (Day, bullet 3). The narrow first user runs their life out of group chats (`launch/POSITIONING.md`). Picture a shared room for one group chat (the trip, the house, the party). Everyone's screenshots of the same plan land in one place, and Tock reminds the whole group. Nothing we know says the other two screenshot apps were social. It also answers "why come back": your friends' screenshots arrive. It also shows your screenshots to friends, the very fear `docs/PRO-BAR.md` names, and group reminders need web push and sign-in, both Next (`HANDOFF.md` D7, D10). *(judgment)* It is not built, not specced and not in D1 to D10. It is the change most likely to have moved the ranking, and the least proven.

**The cheapest fix: the demo.** *(judgment)* Spend two of the day's last hours on a narrated 90-second video and a live link, instead of more PRs. Ryan's own first lesson is that the demo and the write-up mattered most and got too little time (Day, bullet 6). 108 merged PRs between 10:00 and 18:30 (Day, bullets 1 and 2) is about one every five minutes, and none of it showed in a 49-second wordless film. Shots had a build the judges never saw, so on the day it counted for nothing. *(judgment)* This fix closes the gap to Dreamsy on the demo and the link, not on numbers or money. On its own, it does not beat Terrarium. *(judgment)*

## Also weighed

- **The name.** It changed an hour before the deadline (Day, bullet 6), against the first lesson from the winners: say the name and what it does in the first two seconds (Day, bullet 7). *(judgment)*
- **Sponsors.** Capy, Revyl and Convex were required (Day, bullet 1). Shots used all three: agents on Capy, cloud-iPhone checks on Revyl, the whole backend on Convex (README at `c8c3612`). Nothing we know says this was scored.
- **Why this team** (the prize was a YC interview, Day, bullet 1). Three people built a working app in a day, with the honesty rules written down first (README at `c8c3612`). That is the strongest answer to "why you". The deck gives it one slide (slide 10). *(judgment)*

## What this means for the next hackathon

- Budget real time for the demo, the write-up and a live link (Day, bullet 6).
- Choose the idea for the feeling it gives and whether it is social before choosing it for how much can be built (Day, bullet 3). *(judgment)*
- Check the field. If two other teams are in your category, say what is different in the first ten seconds, or change the idea. *(judgment)*
- Don't rename in the last hour unless the new name says what the product does. *(judgment)*
- Keep the honesty rules because they are right. We don't know what they cost or earned on stage. *(judgment)*
