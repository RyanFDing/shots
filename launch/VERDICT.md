# The verdict: would the finished Shots have won?

Written 2026-11-28 by the launch session for Ryan. Blunt on purpose.

**How to read this.** Every **fact** carries its source. "Day, bullet N" means `HANDOFF-LAUNCH.md` → "What we know about the day", bullet N (1 = the event, 2 = Shots, 3 = Terrarium, 4 = Dreamsy, 5 = "the ranking came from the judges", 6 = Ryan's lessons, 7 = lessons from the winners). Everything else is marked *judgment*. We know nothing about the judges' rubric, the other screenshot apps, or Terrarium's and Dreamsy's code beyond those bullets, and this file says nothing about them.

## Verdict

**No. The finished Shots would probably have placed, but it would not have won.** *(judgment)*

- It fixes the mistakes we know the submission made (no live link, a wordless film; Day, bullet 2) and adds a narrated demo that says the name and the verb, an honest money slide and the numbers up front. Those were exactly Dreamsy's strengths, so a finished Shots competes with Dreamsy for a placing. *(judgment; Dreamsy's strengths: Day, bullet 4)*
- Terrarium won first without a live link, numbers or a business model, and with no AI in the app (Day, bullet 3). So the things the finished version adds were not what decided first place. *(judgment drawn from that fact)*
- What Terrarium had was taste, one cause-and-effect moment that worked on a real phone, and a feeling (Day, bullet 3). It was also social: friends appear live on a shared island (Day, bullet 3). The finished Shots gets closer on the first three. It has nothing for the fourth. It is still a single-player organizer, in a field with three screenshot apps (Day, bullet 2). *(judgment)*

Completeness is not what won. The finished Shots is a better product and a better pitch, and it would still lose to a smaller, stranger, more social idea that made a room feel something. *(judgment)*

## The scorecard

Ratings: ●●● strong · ●●○ mixed · ●○○ weak · ○○○ absent · ? not known. Every rating is *judgment*; the notes say what it rests on.

| Criterion | Shots, as submitted | Shots, finished | Terrarium (won) | Dreamsy (placed) |
|---|---|---|---|---|
| **The feeling** | ●○○ The keepers carried warmth, but the 49-second film was wordless, with captions (Day, bullet 2), and in Ryan's words the demo undersold the build (Day, bullet 6). | ●●○ It opens on a feeling everyone has had: "I know I screenshotted that." It has not been tested on anyone (`launch/POSITIONING.md`). | ●●● Selling a feeling was its strength (Day, bullet 3). | ? Not described (Day, bullet 4). |
| **The demo moment** | ●○○ No narration, and no moment a judge could try for themselves (Day, bullets 2, 6). | ●●● Ask a question and get the answer with its source screenshot; Mom's text turns into a drafted reply that opens in Messages; a second phone opens the same link (`launch/DEMO.md`). | ●●● One cause-and-effect moment that worked on a real phone (Day, bullet 3). | ●●○ A narrated 80-second video that said the name and the verb in the first two seconds (Day, bullet 4). |
| **A live link** | ○○○ The "Live app" link pointed at GitHub, so judges had nothing to open (Day, bullet 2). | ●●● `rding.dev/shots`: sample mode with no account; real mode on your own screenshots (`HANDOFF.md` D1 to D5, `docs/SPEC.md`). | ○○○ None (Day, bullet 3). | ●●● Yes, with guest access (Day, bullet 4). |
| **Polish** | ●●○ The native build was reviewed hard: a critic flagged 44 of about 275 screen mockups and every one was rewritten (README at `c8c3612`). It was still a one-day build, and the name changed an hour before the deadline (Day, bullet 6). | ●●○ Pending. The web build swaps iPhone-only pieces (SF Symbols, glass, native tabs) for web equivalents (`docs/AUDIT.md` W7 to W9); `docs/screens/` will show whether it still looks intentional. *Risk:* on the web it can feel less native than the hackathon build did. | ●●● "Taste" (Day, bullet 3). | ? Not described. |
| **Numbers** | ●○○ 108 merged PRs, 474 tests and about 20k lines existed (Day, bullet 2). Nothing we know says the submission led with them. | ●●○ It leads with build numbers and says plainly that it has no user numbers yet (deck slide 7). | ○○○ None (Day, bullet 3). | ●●● 36 games live, about 490 tests (Day, bullet 4). "36 live" is an output number; Shots has nothing like it. |
| **Money** | ●○○ Whop was in the stack (`HANDOFF.md` "Where things stand"). Nothing we know says it was pitched. | ●○○ Free with caps; `docs/COSTS.md` estimates about $0.004 to read one screenshot; the paid tier has no price; payments are not built (D10). It is honest, and it is thin. | ○○○ No business model (Day, bullet 3). | ●●● A money loop (Day, bullet 4). |
| **Originality** (three screenshot apps in the field, Day, bullet 2) | ●○○ "Organize your screenshots" was one of three screenshot apps in the field. The four keepers were the original part (Day, bullet 2). | ●○○ Same category. It adds answers with their source, drafts behind a confirm tap and an honesty rule. Those are real differences, but a judge has to be told them; a judge does not see them in two seconds. | ●●● Nothing else in the field was described like it (Day, bullets 2 to 4). | ●●○ "Roblox where the studio is AI": a known shape with a new engine (Day, bullet 4). |
| **Social** (added: it is the most visible difference from the winner) | ○○○ Single-player. | ○○○ Still single-player. Sharing is a link to the app, not something you do with friends inside it. | ●●● Friends appear live on a shared island (Day, bullet 3). | ? A platform for games (Day, bullet 4); not described further. |
| **Community votes** (not the ranking, Day, bullet 5) | **7**, the most of the three (Day, bullets 2 to 4). | — | 3 (Day, bullet 3). | 6 (Day, bullet 4). |

The vote row matters more than it looks. More people in the room liked Shots than either winner, but the judges ranked it lower (Day, bullets 2 to 5). The problem was not that nobody wanted Shots. The judges were looking for something Shots did not show them. *(judgment)*

## What would still not have been enough

1. **Finishing it.** Every row where the finished version improves that Terrarium lacked (link, numbers, money) is a row Terrarium scored zero on and still won. The finished Shots makes the hackathon entry respectable. It does not change what kind of entry it is. *(judgment)*
2. **The category.** With two other screenshot apps in the field (Day, bullet 2), "it reads your screenshots" was not new to the judges. Answers with sources and the confirm tap are better versions of the same promise, not a different promise. *(judgment)*
3. **The magic moved.** The hackathon iPhone build read the Screenshots album by itself, with auto-read on by default (README at `c8c3612`). The finished web version asks you to choose your screenshots (`HANDOFF.md` D4). That trade makes it easier to try and less magical to watch. A judge's first question about the web version is "so I have to pick them?" *(judgment)*
4. **No users.** "Not tested with real users yet" is honest (README at `c8c3612`, "What we learned"). It is also the first thing a YC judge discounts. One week of ten friends' real numbers (how many screenshots read, how often it filed one wrong, how many came back on day 3) would beat every build number on slide 7. *(judgment)*
5. **Return without a nudge.** Today's handful is a good reason to open the app, but nothing reminds you to open it: web push is "Next" (`HANDOFF.md` D7, D10). A judge who asks "why do they come back?" gets a weaker answer than a social app gets for free. *(judgment)*

## The one change that would have mattered most

**The demo.** *(judgment)* Spend two of the day's last hours on a narrated 90-second video and a live link instead of more PRs. The video says "This is Shots. You screenshot it, Shots remembers it." in the first two seconds, then shows one wordless moment: Mom's text, screenshotted and forgotten, comes back as a drafted reply. The link lets a judge try it on their own phone.

Why that one: Ryan's own first lesson is that the demo and the write-up mattered most and got too little time (Day, bullet 6). The winner's strengths were a feeling and one moment that worked on a real phone (Day, bullet 3). Shots already had the build. 108 PRs did not show up in a 49-second wordless film (Day, bullet 2). The pitch is where Shots lost the most ground, and it was the cheapest thing to fix. *(judgment)*

**If the question is the product, not the pitch:** make it social. *(judgment, speculative)* The narrow first user runs their life out of group chats (`launch/POSITIONING.md`). A shared room for one group chat (the trip, the house, the party), where everyone's screenshots of the same plan land in one place and Tock reminds the whole group, is a different promise from the other two screenshot apps. It also answers "why do they come back": because your friends' screenshots arrive. It is not built, not specced and not in D1 to D10. It is the idea most likely to have changed the ranking, and the least proven.

## What this means for the next hackathon

- Budget real time for the demo, the write-up and a live link (Day, bullet 6).
- Pick the idea for the feeling it gives and whether it is social before picking it for how much can be built (Day, bullet 3). *(judgment)*
- Check the field. If two other teams are building the same category, the pitch has to say what is different in the first ten seconds, or the idea has to change. *(judgment)*
- Keep the honesty rules. They cost nothing on stage and they are why the scripts in this kit can show sample flows without anyone feeling tricked (`HANDOFF.md` rule 8). *(judgment)*
