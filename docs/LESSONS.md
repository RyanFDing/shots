# Lessons: from a one-day hackathon build to something friends can use

Shots was built in one day at the YC Consumer Mobile Hackathon (2026-11-15) and finished on 2026-11-28 so friends could open it from a link. This file records what that took: the decisions, the costs, what broke, and what a team in week one of a hackathon project should do differently.

**How to read it.** Every fact names its source: a commit hash, or a file in this repo. Lines marked *(judgment)* are opinion drawn from those facts. Times are Pacific. Written 2026-11-28 by lane S7 from the repo history and docs; nothing here was measured on a real phone or a live backend, because the cloud sessions that did the work could reach neither (see "Still unproven").

## The short version

For a team starting week one of a hackathon project, in order of what it would have saved us *(judgment, each point backed below)*:

1. **Ship a link someone can open on a phone, with guest access, on day one.** Our submission's "Live app" link pointed at GitHub. The finished version's first job was a web build with a sample mode.
2. **Make the demo work with no backend and no account.** Our free backend was disabled during the hackathon; a sample mode on bundled data can't be.
3. **Run the web build in CI from the start**, even for a "mobile" app. Seventeen things broke on the web when we finally tried it (`docs/AUDIT.md`).
4. **Put a cap on every path that costs money before the first stranger arrives**, plus one cap across all users. We found the uncapped paths one at a time.
5. **Decide the honesty rule for copy before writing copy.** "Sent", "Order placed" and "Pay" each had to be caught and rewritten later.
6. **Keep someone with a phone and the accounts on call.** The final list of things only a person could check is still open.

## 1. Where it started

- **The day.** Code allowed from 10:00 AM, submissions closed 6:30 PM; required sponsors Capy, Revyl and Convex (`HANDOFF-LAUNCH.md`, "What we know about the day").
- **The build.** Three people (Ryan Ding, Derek Sun, Bradley Tsou), 315 commits that day and 108 merged pull requests (#1 to #125), counted from `git log`. The team's own README reports 474 passing tests and about 20k lines of TypeScript (`c8c3612`); the test count was not re-run for this file. A static count of test cases at the day's last commit (`12097df`) gives 431, which undercounts parameterised tests.
- **What it did.** Read screenshots, filed each into one of four rooms looked after by a keeper, showed "Today's handful" of at most three, answered questions with the source screenshot attached, and prepared replies and events that went out only on a confirm tap (`HANDOFF.md`, "Where things stand").
- **How it was shipped.** An iPhone app that installed only from a Mac with Xcode (7-day free signing) or through Expo Go. The submission was a 49-second wordless film, and its "Live app" link pointed at GitHub, so judges had nothing to open (`HANDOFF-LAUNCH.md`).
- **The result.** Terrarium won; Dreamsy placed, with "a live link with guest access" and a narrated video. Shots got the most community votes of the three (7), but the ranking came from the judges (`HANDOFF-LAUNCH.md`). The launch session's verdict is that a finished Shots still would not have won (`launch/VERDICT.md`).
- **Ryan's own lessons from the day:** the demo undersold a hard build, there was no live link judges could open, and UI polish matters a lot for consumer mobile (`HANDOFF.md`).

## 2. What it took

| When | What happened | Source |
|---|---|---|
| 11-15 | Hackathon build: 315 commits, 108 PRs. Last merges at 23:40 and 23:44, after the deadline. | `git log`; `12097df`, `27d0e4f` |
| 11-16 to 11-17 | Teammates' cleanup, 31 commits: no sample data, dev panel or fake screens in builds for real users; data integrity; backend robustness; performance. | `fe6d066`, `644be46`, `c71d335`, `91572b8`; base of `finish` is `6239faf` |
| 11-17 to 11-28 | Nothing for 11 days. | `git log` |
| 11-28 03:36 | Ryan's local session writes the hand-off briefs, the psychologist agent and the deploy workflow, then leaves the work to cloud sessions. | `0206e32`; `HANDOFF.md` |
| 03:59 | Backend live again on a new Convex project, with Ryan's Azure model endpoint. | `7773448` |
| 03:50 to 04:30 | Audit, user research, spec, static web build with sample mode, real-mode import, acting on the web, README, first security pass. | `HANDOFF.md` Progress |
| 04:45 to 07:15 | A teardown of seven reference products (`docs/PRO-BAR.md`) becomes the polish checklist; four design-critic passes take the screens from 5.5 to 7.5 out of 10. | `998d315`; `docs/CRITIC.md` |
| 07:30 to 16:40 | Review after review: correctness 1 to 5, security 2 passes, iPhone regressions 3 passes, accessibility, QA 1 to 7, psychologist reviews of every screen's copy. | `docs/REVIEW*.md`, `docs/QA*.md`, `docs/SECURITY.md`, `docs/PSYCH-*.md` |
| 17:06 | Seven parallel lanes (backend, tests, accessibility, performance, native build, launch film, docs) until 19:00. | `HANDOFF.md`; `origin/relay:LANES.md` |

About 245 commits on 11-28 by 17:17, against 315 on the hackathon day (`git log`, counted by Pacific date). Tests went from 553 at the start of the day (`docs/AUDIT.md`) to 731 in 86 files by 16:36 (`HANDOFF.md`).

## 3. The decisions that shaped it

Each was a default taken while Ryan was away, written down so it is easy to reverse (`docs/DECISIONS.md`, "For Ryan to review").

- **A web app from a link, not an app store.** Same Expo code, exported as a static site, hosted free on GitHub Pages, with Vercel ready (`HANDOFF.md` D1, D2). The native iPhone build is kept compiling, because one $99/year Apple account would later cover TestFlight for every project. *Why:* "used by users without hassle and without downloading extra apps" (Ryan, `HANDOFF.md` Goal).
- **Sample mode.** 24 made-up screenshots with readings computed ahead of time, labelled as sample on every screen, with no backend or account needed (`HANDOFF.md` D3). Entering or leaving it reloads the page, so sample data and a real library never share one (`docs/DECISIONS.md`).
- **Hand-picked screenshots.** A web page has no Photos permission, so people choose screenshots in the picker; images are shrunk to 1280 px WebP or JPEG under about 150 KB and de-duplicated by hash before upload (`HANDOFF.md` D4). No "last 30 days" option: a web page can't select by date, and reading a batch nobody chose spends money (`docs/PRO-BAR.md` M5).
- **No sign-up wall.** Anonymous accounts, created only when someone chooses screenshots, plus a private one-time link to open the same library on another device (`HANDOFF.md` D5; `docs/REVIEW-3.md`). Email sign-in waits, because it needs accounts only Ryan can create (`docs/next/EMAIL-SIGNIN.md`).
- **Cost control in the backend.** One model key and nothing else required; Supermemory and Whop optional; any OpenAI-compatible endpoint; 150 reads on the first day then 20 a day per person; global daily caps on reads, questions and album sorts; at most 200 new accounts an hour (`HANDOFF.md` D6; `docs/DECISIONS.md`; `3e9222c`).
- **Reminders through the calendar.** On the web, "Add to Calendar" hands the date to the person's own calendar, because web push needs keys and on iPhone works only for Home Screen apps (`HANDOFF.md` D7; `docs/next/WEB-PUSH.md`).
- **At most three things on Today, and never hide something urgent.** Anything due within 48 hours takes a slot; if more are due, the screen says how many (`docs/PRO-BAR.md` M2; `src/components/today/budget.ts`).
- **No button verb that promises what Shots can't do.** No Pay, Send or Book; a bill gets "Add due date to Calendar" and "Open the bill" (`docs/PRO-BAR.md` B1).
- **Privacy copy says three things only:** screenshots go to our server and an AI model to be read; we don't sell your data; delete everything anytime (`HANDOFF.md` rule 9). The friend's real fear is that someone sees their screenshots (`docs/PRO-BAR.md` Part 1); the honest answer to "can Ryan see them?" is still Ryan's to decide (`docs/DECISIONS.md`, "Needs Ryan").
- **Abandoned anonymous libraries are cleared after 30 days**, so a person who loses their browser session doesn't leave screenshots on the server that they can no longer delete (`docs/PRO-BAR.md` B2; `convex/retention.ts`).
- **Not built:** web push, email sign-in, payments, widgets, real merchant or airline integrations, any App Store work (`HANDOFF.md` D10). Write-ups for the next step are in `docs/next/`.

## 4. What it costs

From `docs/COSTS.md`, at list prices found through search summaries (the provider pages were blocked from the cloud session), so re-check before relying on them.

| | Cost |
|---|---|
| Reading one screenshot | about $0.004 (about 2,300 tokens in, 350 out) |
| One Ask question | about $0.005 typical, $0.011 worst |
| Storing one screenshot | about 107 KB |
| 10 light friends, first month | about $7.50 in model cost, then about $1.50 a month; inside Convex's free plan |
| 100 light friends, first month | about $75, then about $15 a month; over the free plan's 1 GB of files |
| Worst case, every global cap hit every day | about $630 to $990 a month, mostly Ask |

Hosting the site is free (GitHub Pages or Vercel Hobby). From about 30 friends up, the model is the bigger bill (`docs/COSTS.md`). Lowering the global question cap to 300 a day would bring the worst case to about $375 to $430 (`docs/DECISIONS.md`).

**The lesson:** each paid path was found separately. Reads were capped first; then questions, once the cost doc showed they were the one uncapped cost (`b6492df`); then album sorts (`eff1ecf`); then sign-ups, because many anonymous accounts get around every per-person cap (`3e9222c`; `docs/SECURITY.md` M2). An early version of the cost doc said questions weren't capped after they were; a claims check against the code caught it (`HANDOFF.md`, 15:25).

## 5. What broke

| What we saw | Why | Fix | Source |
|---|---|---|---|
| The app hung on "Getting things ready…" | The teammate's free Convex deployment was disabled for plan limits during the hackathon. A later security review suspects unbounded uploads filled it; that is not proven. | A new Convex project deployed by CI; upload size limits, an hourly cap and a sweep of unused files. | `docs/AUDIT.md`; `HANDOFF.md`; `docs/SECURITY.md` H1 |
| The web export needed a Node server | `web.output` was `server` | A single-page static build (`npm run build:web`) | `docs/AUDIT.md` W2; `app.config.js` |
| A blank page with no backend URL | The Convex client threw on an empty URL | An empty URL means a sample-only build | `docs/AUDIT.md` W1 |
| A new empty library on every reload | `expo-secure-store` has no web version; the fallback kept the session in memory | The session lives in browser storage | `docs/AUDIT.md` W4 |
| Tab bar over the titles; icons drawn as nothing | iPhone-only tabs and SF Symbols have no web renderer | A web tab bar and web stand-ins | `docs/AUDIT.md` W7, W8 |
| Deep links answered 404 | GitHub Pages has no rewrites; Expo's full static output fails for this app (cause not recorded) | A page per route (87) written after the build | `976b254`; `scripts/web-postbuild.mjs` |
| 6.0 MB first load, uncompressed | A 976 KB icon font and the old design's fonts | Stand-ins and no old fonts on the web: 4.2 MB; later one file per weight and a subset font: 1.02 MB gzipped for Welcome | `docs/AUDIT.md` |
| About a minute of blank page on Slow 3G from an uncompressed local server (about 18 s estimated on the real, gzipped host) | 3.1 MB of JavaScript and nothing in the page HTML | A loading screen in the HTML | `docs/QA-6.md` M1; `851ff58` |
| Sample Ask failed on its own suggested question | The suggestions had no local answer, and one asked about the wrong person | A local index of the sample readings; a test runs every suggestion | `docs/QA.md` #1; `docs/PRO-BAR.md` row 1 |
| "Today's handful" showed 8 items | No single budget across the cards | One function, at most 3, urgent first, tested | `docs/PRO-BAR.md`; `src/components/today/budget.ts` |
| Ask and Rooms disagreed on the count | Two counting paths | One count function | `src/lib/library-counts.ts` |
| Sample flows said "Sent to Mom", "Order placed" | Copy from the scripted demo | Honest sample wording ("Show the sample reply") | `docs/QA.md` #6 |
| Sample dates were in the past | Pinned to 2026-11-15 against a real clock | One sample clock | `docs/PSYCH-RESEARCH.md`; `HANDOFF.md` 06:15 |
| Real rooms lost "Coming up" and "Due soon" | That logic only had sample data to work with | Real rooms get the date's meaning from the server | `docs/REVIEW-2.md`; `2a15d10` |
| Retention would have stopped for good | One transaction tried to clear every abandoned account at once | The sweep schedules one job per account | `docs/REVIEW.md` H1 |
| "Delete everything" left linked devices signed in | Other sessions weren't ended | Delete signs out other devices | `docs/reviews/1100-review.md` #1; `3e9222c` |
| Android "Share → Shots" broke | A new offline-page branch in the service worker caught the share's POST | That branch is GET only; each deploy stamps the worker | `docs/REVIEW-5.md` H1; `0359067` |
| Deploys cancelled mid-run | `cancel-in-progress: true` with many sessions pushing | Ryan set it to `false` (cloud sessions may not edit workflows) | `1530cf5` |
| Two different `docs/QA-6.md` files | Two sessions edited the app at once | One session per area; lanes own paths | `HANDOFF.md` 16:36; `origin/relay:LANES.md` |

Every review pass found at least one High or Major item: security H1 and H2, correctness reviews 1 to 5, the 11:00 relay review (`docs/SECURITY.md`, `docs/REVIEW*.md`, `docs/reviews/`). *(judgment)* Reviews were worth their cost every time, including late in the day: the Android share break was introduced and caught within hours.

## 6. How the work was organised

- **Briefs instead of chat.** Each cloud session started with only the repo: "no chat history, no local files, no secrets, no Ryan" (`HANDOFF.md`). `HANDOFF.md` carried the goal in Ryan's words, 14 hard rules, the product decisions, ordered steps and a progress log.
- **Never wait.** Ryan was asleep and then on a plane, so every choice that was his got the recommended default, built to be reversible and logged for him (`HANDOFF.md` rule 3; `docs/DECISIONS.md`).
- **Instructions as worded.** When a step couldn't be done as written, one line went into `docs/DECISIONS.md` first (`HANDOFF.md` rule 4). Two such lines: Expo's docs were blocked from the cloud, so the installed package source was read instead; and the psychologist agent was run as a general-purpose subagent (`docs/DECISIONS.md`, "Could not be done as worded").
- **Fixed review lenses.** A product psychologist before any user-facing text, a design critic scoring screenshots of every screen, opus reviewers for correctness and security, headless-browser QA at iPhone size, and an iPhone regression check after web changes (`HANDOFF.md` rules 10, 11; `docs/`).
- **One owner per path.** When two sessions edited the app at once they conflicted (`HANDOFF.md` 16:36). The last two hours ran as lanes, each owning its files (`origin/relay:LANES.md`).
- **What it couldn't reach.** The cloud sandbox couldn't open the live site, the backend, the Expo docs, the provider pricing pages or WebKit's site (`docs/DECISIONS.md`; `docs/COSTS.md`). Real mode was checked only by backend tests with a mocked model and by code reads, never by a person using it (`HANDOFF.md` step 5; `docs/REVIEW-3.md`).

## 7. What a week-one hackathon team should do differently

*(judgment, each tied to what happened here)*

**On the day**
- **A live link with guest access beats a better build nobody can open.** Ours pointed at GitHub; the team that placed had one (`HANDOFF-LAUNCH.md`).
- **Bundle demo data and a sample mode.** If the backend dies mid-demo, the demo still works. Ours died (`docs/AUDIT.md`).
- **Say the name and the verb out loud.** The wordless film undersold the build (Ryan's lesson, `HANDOFF.md`). Leave real time for the demo and write-up.
- **Keep sample and real data apart in code from the start.** The teammates had to strip sample data, the dev panel and fake screens out of real builds afterwards (`fe6d066`).

**Week one**
- **Build the web export in CI on day one.** `react-native-web` was already a dependency, and the web still had 17 problems to fix (`docs/AUDIT.md` W1 to W17). Put platform differences in `.web.tsx` and `.native.tsx` files as they come up.
- **Write the cost sheet before inviting anyone:** cost per read, per question, a month for 10 and 100 users, and the worst case with every cap hit (`docs/COSTS.md`). Then cap each paid path, plus one global cap, plus sign-ups.
- **Bound everything a stranger can create:** upload addresses, files, rate-limit rows, saved questions, to-dos (`docs/SECURITY.md` H1; `docs/reviews/1100-review.md` #2, #3).
- **Make "delete everything" real and plan for lost sessions.** Anonymous accounts in browser storage can be orphaned; retention has to run on its own (`docs/PRO-BAR.md` B2).
- **Write the honesty rule and the privacy facts first**, then check every verb against them (`HANDOFF.md` rules 8, 9; `docs/PRO-BAR.md` B1).
- **Decide the scary question before sharing.** "Can the person running this see my screenshots?" is what friends will ask (`docs/PSYCH-RESEARCH.md` F3). We still haven't answered it.
- **Test from the build you ship, on a real phone.** The critic's first captures came from four different builds (`docs/CRITIC.md`), and the device checks ended up on a list for Ryan (`docs/RYAN-CHECKS.md`).
- **Don't mistake green tests for a working product.** 731 tests passed while real mode had never run end to end in a browser (`docs/REVIEW-3.md`; `docs/AUDIT.md`, "Not measured").
- **One writer per file, and deploys that queue instead of cancel** (`HANDOFF.md` 16:36; `1530cf5`).

## 8. Still unproven

These need a person, a phone or the live site; the first four are in `docs/RYAN-CHECKS.md`:

- Real mode end to end: picking on an iPhone, the model reading real screenshots, how long until the first card appears (`docs/AUDIT.md` has it as unmeasured).
- Whether a Home Screen app on iPhone shares Safari's library (the design assumes it doesn't; `docs/DECISIONS.md` F1).
- Whether "Add to Calendar" on iPhone Safari opens the calendar or saves a file (`docs/DECISIONS.md` L9).
- That the deep links on the live site answer 200 (`docs/RYAN-CHECKS.md` step 1 checks eight).
- Prices, checked against the providers' own pages (`docs/COSTS.md`).
- Whether anyone comes back a week later. Shots has no users yet (`launch/VERDICT.md`).
