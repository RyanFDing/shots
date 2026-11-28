# Decisions

Kept by the app session (see `HANDOFF.md`). Product decisions D1 to D10 live in `HANDOFF.md`; the decision log for the build is in `docs/SPEC.md`.

## Could not be done as worded

- 2026-11-28 03:50 PST: `docs.expo.dev` (and `openai.com`, `convex.dev`) are blocked by this cloud session's network policy, so the versioned Expo docs (`AGENTS.md`, HANDOFF rule 12) cannot be fetched. Instead the installed SDK 58 package source and type definitions in `node_modules/` are read before touching an Expo API, and each such place is named in the commit or code comment.
- 2026-11-28 03:50 PST: the `psychologist` agent (`.claude/agents/psychologist.md`) is not registered as an agent type in this cloud session, and its frontmatter says `model: fable`, which HANDOFF rule 11 forbids. It is run as a general-purpose subagent that reads that file as its full brief, on `opus` (hard judgment) or `sonnet` (ticket reviews). Its "vault copy" step writes to `~/vault`, which does not exist here; reports go to `docs/` instead.

## For Ryan to review

(Defaults taken while Ryan was away. Each is easy to reverse.)

- **The iPhone Home Screen card now leads with the private link** (`WayBack.web.tsx`), because a Home Screen app likely has its own storage and would start empty. Check on an iPhone whether the icon shares Safari's library.
- **Abandoned anonymous libraries are cleared after 30 days** (`convex/retention.ts`, daily cron; env `SHOTS_ANON_RETENTION_DAYS`). Anonymous, unpaid accounts with no open, upload, question or sign-in for that long lose their screenshots and readings, as PRO-BAR B2 words it; the account and its session stay, so a returning device is told "Your screenshots were cleared because Shots wasn't opened for a while." `SHOTS_ANON_ERASE_ACCOUNT=1` also deletes the account itself. Not asked of Ryan. Reverse: remove the cron in `convex/crons.ts`. On the iPhone, one month without opening the app clears the library and the next automatic sync reads (and pays for) the newest screenshots again (`docs/REVIEW.md` M2).
- **Pre-rendered = the app shell per route with its own title, not server-rendered content, because Expo's static output fails for this app. That `foo.html` is served at `/foo` (200) on GitHub Pages is from memory (docs were blocked here); check `curl -o /dev/null -w '%{http_code}'` on `/shots/today` after the first deploy. `web-postbuild.mjs` also writes `foo/index.html` as a fallback.
- **Sample mode is decided per page load** (`src/lib/sample-mode.web.ts`): on with no backend, or after "Try it with sample screenshots" (stored in `localStorage`, key `shots.sample`). Entering or leaving reloads the page, so sample data and a real library never share a page. Reverse: delete the key, or remove `SAMPLE_MODE` from `src/lib/fixtures.ts`.
- **Web tab bar is a bottom bar** (`src/app/(tabs)/_layout.web.tsx`, Expo Router JS tabs) instead of NativeTabs' top pill row on the web. The iPhone keeps NativeTabs.
- **Caps kept as D6 words them** (150 in the first day, then 20 a day). The psychologist suggested a first batch of about 20 with the daily allowance accruing to 150 (`docs/PSYCH-RESEARCH.md` F2); not adopted because D6 is worded. It is a one-function change in `convex/lib/importPlan.ts` if Ryan prefers it.
- **Add to Home Screen hint comes before the first real import** on iPhone Safari, not after two sample screens, because a home-screen app may not share storage with Safari (F1). Sample visitors never see it.
- **"In the picker, tap Collections or Albums, then Screenshots."** D4 says "Albums → Screenshots"; iOS 18 moved Screenshots under Collections, so the line names both.
- **Ask questions have caps too** (`SHOTS_DAILY_QUESTIONS` 50 per person, `SHOTS_GLOBAL_DAILY_QUESTIONS` 2000 for everyone, per 24 hours). D6 named only reads, but `docs/COSTS.md` found questions were the one uncapped cost.
- **One Shortcut key for Siri and for sending screenshots** (`siriKeys`), shown in web Settings as "Make a Shortcut key". Split later if one leak exposing both matters.
- **`.env` and `eas.json` now point at `wandering-salamander-695`**, the deployment Ryan's local session created. An empty `EXPO_PUBLIC_CONVEX_URL` still means a sample-only web build.
- **Screenshots over the day's allowance are left out, not held.** The spec audit suggested keeping up to 150 waiting and reading 20 a day (`docs/PSYCH-AUDIT-SPEC.md` M6). Not built: it costs storage and a second queue. The page names how many were left out, their dates, and when to choose them again.

## Needs Ryan

(Things that cannot be done from the cloud.)

- **Decide the honest answer to "can Ryan see my screenshots?"** Whoever runs the Convex deployment can open stored files from the Convex dashboard. Copy says nothing about it until you decide what to say (`docs/PSYCH-RESEARCH.md` F3).
- **Pages deploys get cancelled while both cloud sessions push often.** `web.yml` has `concurrency: { group: pages, cancel-in-progress: true }`, so a newer push cancels a run, possibly in the middle of `npx convex deploy`. Exact change, if you want every backend deploy to finish: in `.github/workflows/web.yml` set `cancel-in-progress: false`. (Rule 6: not edited by the cloud session.)
- **After this deploy, once:** `npx convex run --prod screenshots:sweepUploads '{"from":0}'` deletes uploaded files no screenshot uses (from before the security fix). The 30-minute cron (`convex/crons.ts`) handles new ones. Harmless to skip if nobody used the site before 04:30 PST 11-28.
- **Security Mediums left open** (`docs/SECURITY.md` M1–M7), each with a smallest fix there. The one worth a decision: per-person caps can be bypassed by making many anonymous accounts (M2). Sign-ups are now bounded: at most `SHOTS_HOURLY_SIGNUPS` new accounts an hour for the whole deployment (default 200; past it, sign-in says "Shots is busy right now. Try again in a few minutes."), and the global daily cap is what bounds the bill.
- **Check the live deep links after the next green deploy:** `for r in today ask settings room/money shot/demo-01 welcome; do curl -s -o /dev/null -w "$r %{http_code}\n" https://www.rding.dev/shots/$r; done` should print 200 for each. This sandbox can't reach rding.dev.
- **Safari's 7-day storage rule (PRO-BAR B2), what could be checked from here** (webkit.org itself is blocked in this sandbox; checked through search results on 2026-11-28): WebKit's 2020 policy deletes a site's script-writable storage (localStorage, IndexedDB, service worker registrations) after 7 days of Safari use without interaction with that site; WebKit's John Wilander clarified that Home Screen web apps "are not part of Safari" and have their own days-of-use counter, reset by using the app ([WebKit bug 237350 thread](https://lists.webkit.org/pipermail/webkit-unassigned/2022-March/1025616.html), [Apple forums 710157](https://developer.apple.com/forums/thread/710157), [itnews](https://www.itnews.com.au/news/apple-cops-flak-for-deleting-local-browser-storage-after-7-days-539833)). Shots keeps its session in localStorage, not cookies, so the separate 7-day cap on script-set cookies does not apply. Sources are from 2020–2022; current behaviour needs the iPhone check below.
- **A contact route that doesn't need a GitHub account.** "Report a problem" (Settings) and "Ask a question" (Privacy) open the public GitHub issues page (QA-2 #16). A friend without GitHub can't use it. Give a support address or form to put there; it can't be your personal email in a public repo.
- **Three real-mode gaps from `docs/REVIEW-3.md` that need a device or a product call:**
  - **L4:** a device signed out by "Sign out other devices" quietly becomes a new empty library. Should it say "This device was signed out" and offer Paste link / Start fresh?
  - **L5:** a calendar event's "Open in Shots" link opened in a browser without the session lands on Welcome.
  - **L9:** on iPhone Safari the .ics download may save to Files instead of opening Add to Calendar. Check it. If it does, serve the .ics from a Convex HTTP action with `Content-Type: text/calendar`.
- **Check on a real iPhone (iOS 26):** import in Safari, Add to Home Screen, open the icon: is the library there? The design assumes it is not (F1).
