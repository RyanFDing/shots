# Shots on the web: spec

A decision record, not instructions. Written 2026-11-28 by the app session from `HANDOFF.md` (D1–D10), `docs/AUDIT.md` and `docs/PSYCH-RESEARCH.md`. Each decision says why, so it can be overturned on purpose.

## Thesis

Anyone with a phone can open one link, hand Shots their screenshots, and get back the few that matter today, with the date, price or place pulled out and the source screenshot one tap away, without installing an app or making an account.

## Principles

1. **The link is the product.** Everything a friend needs works from `https://www.rding.dev/shots/` in iPhone Safari. The native iPhone build keeps compiling from the same code; web differences live in `*.web.ts(x)` files or `Platform.OS` checks.
2. **Value before asking.** The first screen offers sample screenshots before it asks for anything of yours. Real mode asks only for screenshots you pick yourself.
3. **Real data never claims what it didn't do** (HANDOFF rule 8). On your screenshots, Shots never says it sent, ordered, checked or filed something it did not. Anything that sends opens your own Messages, Mail or Calendar with a draft, after a tap. Scripted flows exist only in sample mode.
4. **Sample mode is a separate world.** A plain "Sample screenshots" label on every sample screen. Sample mode never reads, writes or shows a real library, and leaving it reloads the app.
5. **Ryan pays for every read**, so the backend runs on one model key, caps every user and the whole deployment, and degrades to "come back tomorrow" rather than to a bill.
6. **Smallest change that fully works** (HANDOFF rule 14). Reuse the existing sample fixtures, Siri key pattern, Convex Auth and import counters rather than adding services.

## The central contract: a reading

Every screenshot, real or sample, becomes one reading. The backend already stores it (`convex/schema.ts`, table `screenshots` + `screenshotTexts`); sample mode builds the same shape from `demo-screenshots/manifest.json` (`src/lib/fixtures.ts`).

| Field | Type | Meaning | Rule |
|---|---|---|---|
| `title` | string | 2–5 words a person would say ("Pottery night") | Never invented beyond what is on the screenshot. |
| `text` | string | Everything readable on it | Kept in `screenshotTexts`, never in list queries. |
| `room` (`category`) | `deadlines` \| `chats` \| `money` \| `ideas` \| `unsorted` | Which keeper looks after it | `unsorted` when unreadable; the person decides. |
| `dates` | `{ when, what, confident }[]` | Every date with what happens then | `confident: false` when the year or day is a guess; the UI says "looks like". |
| `importance` | 1–5 | How much it matters soon | Drives Today's handful (at most 3). |
| `reason` | string | Why it matters, in a few words | Shown as the small line under a card. |

Sources: every Ask answer lists the screenshot ids it used; the app shows those screenshots, never an answer without one.

## First run: sample mode

1. Link opens on **Welcome (web)** (docs/PRO-BAR.md order 2, B3): the four keepers, the lead "Shots reads your screenshots and brings back what's due: deadlines, bills, replies you owe.", the four rooms as tinted pills, one sample Today card (the pottery flyer) that is one tap target into sample Today with a live "See it work" button, then **Try it with sample screenshots** and **Use my own screenshots** (max 400 px wide on desktop). With no backend, only the sample choice shows.
2. Sample → **Today** for the demo day, at most three things in all (PRO-BAR order 4, M2): Tock's card for the pottery sign-up and the two drafts ("Ready for you"), urgent items first; "N more due this week · rooms →" under them. A thin banner above every screen: "Sample screenshots · it's Sun, Nov 15 in here", and "Use your own" (opens the import step) when a backend exists.
3. **Rooms** shows the four rooms from 24 fictional screenshots. **Ask** answers any question from a local index of the sample readings (`src/components/ask/sampleSearch.ts`), with the source screenshot; a question the samples can't answer says "That isn't in these sample screenshots. Try one of these:" with questions that work. No model call, no network.
4. The two scripted flows (Mom's pizza text, flight NW 88 and the EU261 claim) play end to end; at the end they say what would have happened ("Sample: … Nothing was sent / ordered or paid"), never that it happened.
5. Today in sample mode ends with one guided next step: an Ask suggestion ("Ask: When does the pottery sign-up close?"), and Ask ends with "Try it on your own screenshots" (the bridge; F4 says taps on it are the measure of sample mode).
6. Sample visitors never see the Add to Home Screen card; it comes after a person's first real read (PRO-BAR B2).

## First run: real mode

1. **Use my own screenshots** (or the banner's "Use your own") goes straight to the hand-over screen. When Shots is opened from the Home Screen with no account yet, it lands there too, with "You're set." in front of the title.
   (Earlier versions asked for Add to Home Screen before the first import; PRO-BAR B2 moved it to after the first read, so nothing stands between the link and the first value.)
2. The hand-over screen (PRO-BAR, "What the plan was missing"): "Pick 5 screenshots you saved for a reason", "A ticket, a bill, a chat.", the allowance once fewer than 20 are left ("You can bring in N more for now."), on iPhone "In the picker: Albums → Screenshots.", on desktop drop and paste, and above the button the three privacy lines as plain text, the last of which deletes everything (ask, then confirm). Then the picker, which is the only way in on the web (M5: no "last 30 days").
3. The anonymous account is created only now (not for sample visitors).
4. Picked images are resized in the browser (long side ≤ 1280 px, WebP or JPEG, aim < 150 KB), hashed (SHA-256 of the original file), and skipped if that hash is already in Shots or was removed. The hash is the screenshot's `deviceAssetId` (`web:<hash>`), so the server's existing de-dup and "removed" list work unchanged.
5. If more were picked than the allowance, the newest by the file's date are read and the page says so: "That's all N for now. X you picked won't be read (from … to …). You can bring them in after …". The batch is never rejected. The count shows the moment the files arrive.
6. **Reading** screen: the existing reveal (`src/app/import.tsx`) with a live count. Then Today. When nothing is due, Today says "Nothing due today." with "Bring in screenshots" one tap away; it never replays past-due items.
7. After the first real read, one card on Today, once (PRO-BAR B2): in iPhone Safari "Add Shots to your Home Screen so Safari keeps your screenshots here. Share → Add to Home Screen." [Show me how] [Not now]; elsewhere "Keep a way back to your screenshots" with [Make a link]. Untouched anonymous accounts are deleted after 30 days (`convex/retention.ts`).
8. **Settings** has: Choose more screenshots, **Open Shots on another device** (D5), **Send screenshots from your iPhone** (the Shortcut key, D4), Delete everything, Privacy.

## Slices

| Slice | What ships | Check |
|---|---|---|
| 1. The link opens | `build:web` (static, `single` output), `EXPO_BASE_URL` base path, `vercel.json`, PWA manifest + icons + Apple meta, sample mode, web tab bar, web storage for the session | `npm run build:web`; the site served from `/shots` loads Today, Rooms, Ask in sample mode at 390×844 with no console errors; Pages workflow green |
| 2. Real mode | Picker, resize, hash de-dup, upload, reading, Today, Ask with source, delete everything; backend: `OPENAI_BASE_URL`, optional Supermemory (Convex search fallback), optional Whop, caps, global cap, rate limits, upload HTTP endpoint, recovery link | `convex-test` tests with a mocked model: caps, no-Supermemory Ask, recovery flow, upload key check |
| 3. Acting and reminders | `sms:` / `mailto:` with drafts, `.ics` download and Google Calendar link for reminders and events, all after a tap. On the web "Remind me …" becomes **"Add to Calendar · Thu 9:00 AM"** with "The event goes on the real date. Calendar app alerts you Thu 9:00 AM, the day before." (the event sits at the real date; the .ics carries the alert, a Google link uses Google's own); after the tap it says "Opened in Calendar", never "Reminder set"; in sample mode "This is a sample, so nothing was added. With your own screenshot you'd get the event here." (PSYCH-AUDIT-SPEC B1, rule 8) | Unit tests for the link and `.ics` builders |
| 4. Looks | Web equivalents for SF Symbols, glass and the tab bar; desktop centred layout; Reduce Motion; contrast | Screenshots of every screen at 390×844 and 1280×800, light and dark, in `docs/screens/`; critic and psychologist reviews |

## Accounts (D5)

- Anonymous sign-in stays. On web the session token lives in `localStorage` (`expo-secure-store` has no web implementation, `docs/AUDIT.md` W4).
- **Recovery link.** Settings → "Open Shots on another device" makes a one-time-use link `…/shots/recover#<code>` (the code is in the fragment, so it never reaches a server log). Opening it signs that browser in as the same account through a Convex Auth credentials provider (`recovery`). Only a SHA-256 hash of the code is stored; making a new link ends the old one, and the screen says so before and after: "Only your newest link works. Making a new one turns the old one off." Using a link ends it; the new device's Settings offers a fresh one. A dead link opens a page that says "This link has already been used or replaced" and what to do. Attempts are rate-limited. (PSYCH-AUDIT-SPEC M3.)
- Email or Google sign-in: **Next** (needs accounts only Ryan can create).

## iPhone "send to Shots" (D4)

`POST /upload` on the Convex site URL: the image as the body (or multipart field `image`), the key in `Authorization: Bearer <key>`. The key is the same per-person Shortcut key the Siri route already uses (`convex/siri.ts`): one key, two uses, shown once, replaceable, revocable. Limits: 10 MB body, image types only, rate-limited per key and per IP, and the same per-user and global caps. Steps for building the Shortcut are in `docs/SHORTCUT.md`; building and sharing the actual Shortcut link needs an iPhone (Needs Ryan).

## Costs and caps (D6)

- Per user: **150 reads in the first 24 hours after the first import, then 20 per rolling 24 hours.** Convex env vars `SHOTS_FIRST_IMPORT_CAP` (150), `SHOTS_DAILY_CAP` (20).
- Whole deployment: `SHOTS_GLOBAL_DAILY_CAP` (default 1,000 reads per UTC day). Over it, new uploads wait with the message "Shots has read all it can for today. Yours will be read after 4:00 PM." (the reset time shown in the person's own time zone, since the day ends at UTC midnight; never worded as her fault). No screenshot is lost: it stays `uploaded` and the queue picks it up the next day.
- Model: `OPENAI_API_KEY`, optional `OPENAI_BASE_URL` (any OpenAI-compatible endpoint with the Responses API), `OPENAI_VISION_MODEL`, `OPENAI_ASK_MODEL`.
- Supermemory and Whop are optional. Without `SUPERMEMORY_API_KEY`, Ask uses a Convex full-text search index over the stored text. Without Whop keys, there is no upgrade screen.
- Numbers per screenshot and per 10 / 100 friends: `docs/COSTS.md`.
- **Biggest risk:** a link shared beyond friends draws strangers who each import 150 screenshots. The global cap bounds the daily bill; the per-IP rate limit on endpoints bounds scripted abuse. What is not bounded is storage growth, which is small (≈150 KB per screenshot) but never shrinks unless people delete.

## Privacy claims (rule 9, the only ones allowed)

Worded as PRO-BAR M3, plain text with no check marks, on the import screen and in Settings:

- "Screenshots go to our server and an AI model to be read."
- "We don't sell your data."
- "Delete everything anytime." (the line itself is the delete: ask, then confirm "Delete all your screenshots and readings? This can't be undone.")

The iPhone app's "We only read your Screenshots album" stays native-only. "We read only the screenshots you choose" is not used (PRO-BAR M3: outside the allowed claims).

Calendar events (`.ics` and Google Calendar) are seen on lock screens, so their title is the screenshot's title with money amounts removed, a Chats screenshot is titled "A message to answer", and the event body carries no screenshot text and no link (a link would open Safari, which on iPhone may not share the home-screen app's storage; PSYCH-AUDIT-SPEC M2).

No provider names, retention or training claims, and no "securely" (not a rule 9 fact; `src/content/lines.json` `priming.body` is changed). Never "never leaves your phone". `.ics` and calendar titles carry the screenshot's title only, never amounts or chat text.

## Not building now

Native share extension, widgets, Live Activities, merchant or airline integrations, web push, email or Google sign-in, payments, Android native build, App Store work (D10). Also not now: offline-first sync of a real library, multi-device live merge beyond the recovery link.

## Keeper voice

The keepers joke about filing and success, never about reading the person's private chats or about reminders that will not happen (PSYCH-RESEARCH F5). Lines `chats_01`, `chats_02`, `chats_05`, `deadlines_05`, `deadlines_06` in `src/content/lines.json` are rewritten. Privacy, money and time use the plain lines.

## Open questions

- **OPEN:** whether `gpt-6.1-terra` (the default model name in `convex/lib/openai.ts:4`) is what Ryan's key can call; the deployment sets `OPENAI_VISION_MODEL` anyway.
- **OPEN (Ryan):** the honest answer to "can Ryan see my screenshots?" Today: whoever runs the Convex deployment can read stored files in the Convex dashboard. Copy says nothing about it until Ryan decides (`docs/DECISIONS.md`).
- **OPEN (Ryan, device):** whether iOS 26 still separates Safari and home-screen storage, and whether Safari's 7-day rule clears the session. The design assumes yes for both.
- **OPEN:** whether the shared Shortcut key for Siri and upload should split into two keys later (one leak exposes both uses).

## Decision log

| Date | Decision | Why | Reverse by |
|---|---|---|---|
| 11-28 | Static `single` web output via `app.config.js` | Pages and Vercel serve files; no API routes exist | Set `web.output` back in `app.config.js` |
| 11-28 | Sample mode = the existing "offline fixtures" path, entered on purpose and persisted per browser | Reuses `useSafeQuery` fixtures that already render every screen | `src/lib/offline.ts` |
| 11-28 | Sample visitors get no account | No cost, no empty users, no mixing | — |
| 11-28 | Web dedup key = SHA-256 of the original file, as `deviceAssetId` | Reuses server de-dup and the removed list | `src/lib/web-import.ts` |
| 11-28 | One Shortcut key for Siri ask and upload | Same trust level, half the UI | Split the table later |
| 11-28 | Recovery via a Convex Auth credentials provider and a one-time link | No external service, no key from Ryan | Remove the provider in `convex/auth.ts` |
| 11-28 | Kept D6's caps (150 first day, then 20 a day) rather than PSYCH-RESEARCH's "first batch 20, allowance accrues to 150" | HANDOFF rule 4: D6 is worded; the alternative is logged for Ryan | `convex/lib/importPlan.ts` |
| 11-28 | Add to Home Screen hint before the first real import (superseded the same day by PRO-BAR B2: after the first read) | F1: storage may not carry from Safari into a home-screen app | `src/components/today/WayBack.web.tsx` |
| 11-28 | Spec audit (`docs/PSYCH-AUDIT-SPEC.md`, CHANGES 8): acted on B1 and M2–M6 above; M6's "hold over-allowance screenshots and read 20 a day" logged for Ryan instead | Keeps D6 simple; dropping costs Ryan nothing | — |
| 11-28 | docs/PRO-BAR.md Part 1 adopted: welcome sample card, deep links pre-rendered (200), Today ≤ 3 with urgent first, verbs that never promise Pay/Send/Book, privacy lines as M3 words them, Add to Home Screen after the first read, 30-day cleanup of untouched anonymous accounts, desktop centring only, no swipe | Ryan's audited brief wins over earlier psychologist choices where they differ | `docs/PRO-BAR.md` |
| 11-28 | Caps counted when a screenshot is accepted, not when read | Every accepted screenshot is read; counting earlier means a refused upload costs nothing | `convex/lib/importPlan.ts` |
