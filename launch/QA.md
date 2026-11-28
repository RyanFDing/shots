# Shots: the 15 hardest judge questions

Two sentences each, then the source the answer rests on. Answers stay inside `HANDOFF.md` rules 8 and 9: no claim that Shots did something it did not do, and on privacy only the allowed facts. Where an honest answer depends on a decision Ryan has not made yet, the answer says so.

**1. How is this different from Apple Photos search?**
Search in a photo app finds a screenshot when you already know what to type *(judgment)*. Shots reads each one, files it with what matters in it (the date, the amount, the place), puts the few that matter today on one screen, and answers questions in a sentence with the screenshot attached.
*Source: `HANDOFF.md` "Where things stand"; `docs/SPEC.md` "The central contract".*


**2. There's already an app for this: Captr, 4.8 stars from 156 ratings, "Your screenshots, now today's list". How is Shots different?**
On that promise, honestly, not by much: Captr's headline is close to our Today, and Captr has 156 App Store ratings while we have no users yet. What we can show you is Ask, which answers in a sentence with the screenshot it came from attached, and a link that opens in a phone's browser with sample screenshots and no sign-up.
*Source: Captr facts only from `docs/PRO-BAR.md` line 11; Shots facts from `HANDOFF.md` D1 to D3 and `docs/SPEC.md`. We say nothing else about Captr, and never that it lacks something.*

**3. There are two other screenshot apps here today. Why yours?**
We can't speak for theirs; what's different about ours is that answers show the screenshot they came from, and anything that would send a message waits for your tap. And you can try it right now on your phone at rding.dev/shots, without an account.
*Source: `HANDOFF-LAUNCH.md` "What we know about the day" (we know nothing about the other two, so we say nothing about them); `HANDOFF.md` rule 8, D1 to D3.*


**4. Why not just use a notes app?**
A notes app only works if you stop and type the note, and the people we built this for screenshot instead *(judgment)*. Shots starts from the screenshot they already took.
*Source: `launch/POSITIONING.md` "The narrow first user".*


**5. What happens to my screenshots? Where do they go?**
Your screenshots go to our server and an AI model to be read. We don't sell your data, and you can delete everything anytime.
*Source: `HANDOFF.md` rule 9 (these are the only privacy facts we state).*


**6. Can you, the team, see my screenshots?**
Pending Ryan's decision, and say so plainly: "I can't give you a clean answer yet. It's the one privacy question still open on our list, and it's Ryan's call."
*Source: `docs/DECISIONS.md` "Needs Ryan" and `docs/SPEC.md` "Open questions": whoever runs the Convex deployment can open stored files, and the copy says nothing about it until Ryan decides.*


**7. What does a user cost you?**
By our estimate from list prices, about $0.004 to read one screenshot and about $0.005 per question, so ten light users cost about $7.50 in model fees in their first month. That's an estimate we still have to check against a real bill, so we cap it: 150 screenshots read in your first day, then 20 a day, plus daily caps across all users on reads, questions and album sorts, which hold even a worst-case month, every cap hit every day, to about $630 to $990.
*Source: `docs/COSTS.md` (prices from search summaries, marked "re-check"; worst case on its "every global cap hit" row); `HANDOFF.md` D6; `docs/SPEC.md` "Costs and caps"; global caps in `convex/lib/importPlan.ts` (1,000 reads), `convex/askData.ts` (2,000 questions), `convex/albums.ts` (100 sorts).*


**8. Why would anyone come back tomorrow?**
Today's handful: the few things that matter today, each with its next step, built from whatever you've added. To be honest, nothing nudges you yet: "Add to Calendar" hands a date to your calendar, and web push comes next.
*Source: `HANDOFF.md` "Where things stand", D7, D10.*


**9. What is real and what is scripted?**
Everything on your own screenshots is real: reading, filing, Today, Ask with sources, and drafts written for you to send. In sample mode, two flows are scripted to show where this goes (Mom's pizza order and the flight-delay claim); sample mode is labelled on every screen and nothing in it is ordered, paid or sent.
*Source: `HANDOFF.md` rule 8, D3; `docs/SPEC.md` "First run: sample mode"; `launch/DEMO.md` claim C8.*


**10. How accurate is it? What happens when it reads a screenshot wrong?**
We don't have an accuracy number yet, because it hasn't been tested on real people's screenshots; that is the first thing we'll measure. When it can't read one, it goes to Unsorted and you decide, and a date it isn't sure of is left out rather than guessed.
*Source: README at `c8c3612` ("We haven't tested it on real users yet"); `docs/SPEC.md` "The central contract" (`unsorted`); `src/app/shot/[id].tsx` filters out unsure dates.*


**11. This is a mobile hackathon. Why is it a website?**
Because the hackathon entry had no link a judge could open: it only installed from a Mac with Xcode or through Expo Go. The same code still builds the iPhone app; the web version is how a friend is using it seconds after the link lands, with no App Store in the way.
*Source: `HANDOFF-LAUNCH.md` "What we know about the day" bullet 2; `HANDOFF.md` "Where things stand", D1.*


**12. So I have to pick my screenshots by hand?**
On the web, yes: no browser can see your photo library, so you choose them, newest first, up to 150 on the first day. The iPhone app reads the Screenshots album by itself; a TestFlight build of it is a later option that needs a paid Apple account, and it isn't built now.
*Source: `HANDOFF.md` D1, D4, D10; `docs/SPEC.md` "First run: real mode"; README at `c8c3612` (the hackathon iPhone build read the album).*


**13. Why can't a bigger company copy this in a week?**
They can copy the features; Apple could ship screenshot search tomorrow. What's harder to copy is the stance, a choice an engagement-driven product is unlikely to make: a short list, every answer with its source, nothing sent without your tap, and four characters of our own.
*Source: README at `c8c3612` ("What we learned"); `HANDOFF.md` rule 8. Judgment, and said as one.*


**14. Who pays, and why would they?**
Nobody yet: everyone is free under a cap, and a paid tier for people who screenshot a lot is an idea, not a decision; nothing is priced or built. We won't charge before we've measured what a read really costs us.
*Source: `HANDOFF.md` D6, D10; deck slide 9.*


**15. What did you actually build in one day, and what did you add after?**
In one day, three of us built the iPhone app: reading, the four rooms, Today, Ask with sources and drafts behind a confirm tap, with 108 merged PRs and 474 tests. Afterwards we made it a web app anyone can open, with sample mode, bring-your-own screenshots, caps so it can't run up a bill, and a private link to move to a new phone.
*Source: `HANDOFF-LAUNCH.md` "What we know about the day" bullet 2; `HANDOFF.md` D1 to D6; `docs/SPEC.md` "Slices". Check slice status in `HANDOFF.md` Progress before saying the second sentence in the past tense.*
