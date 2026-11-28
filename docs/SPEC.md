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

1. Link opens on **Welcome (web)**: the four keepers, one line ("Shots reads your screenshots, files them into four rooms, and brings back the few that matter today."), and both choices on this first screen: **Try it with sample screenshots** (primary) and **Use my own screenshots**. With no backend configured, only the first is shown, with "Sample screenshots only for now. Nothing of yours is read." (PSYCH-RESEARCH journey step 2.) Below them, one quiet link: "Used Shots before? Open it with your link" (F1).
2. Sample → **Today** for the demo day: Tock's card for the pottery sign-up, two more in the handful, "Ready for you" with the scripted flows. A thin banner above every screen: "Sample screenshots · it's Sun, Nov 15 in here", and "Use your own" when a backend exists (F4: the sample's dates are fixed on Nov 15 and would otherwise read as broken).
3. **Rooms** shows the four rooms from 24 fictional screenshots. **Ask** answers the starter questions from the manifest with the source screenshot attached, no model call.
4. The two scripted flows (Mom's pizza text, flight NW 88 and the EU261 claim) play end to end; each step that would send says "Sample: nothing was sent."
5. Today in sample mode ends with one guided next step: an Ask suggestion ("Ask: When does the pottery sign-up close?"), and Ask ends with "Try it on your own screenshots" (the bridge; F4 says taps on it are the measure of sample mode).
6. Sample visitors never see the Add to Home Screen hint: installing a sample is pointless, and the hint belongs before a real import (F1).

## First run: real mode

1. On iPhone Safari outside a home-screen install, **Use my own screenshots** first shows **Add Shots to your Home Screen first** with the two steps (Share, then Add to Home Screen) and why ("so your screenshots stay with you": a home-screen app keeps its own storage, and Safari may clear a site's storage after 7 days without a visit; PSYCH-RESEARCH F1). "Continue in Safari" is one tap away. Other browsers skip this step.
   When Shots is opened from the Home Screen with no account yet, it skips Welcome and lands here on Choose screenshots, with "You're set. Now choose your screenshots." (PSYCH-AUDIT-SPEC M4.)
2. A one-screen **Choose screenshots** page says, before the picker opens: "We read only the screenshots you choose." then the rule 9 facts word for word; the cap and order ("Up to 150 now, newest first, then 20 a day"; when someone returns: "You can add N more now. We skip ones already added."); the picker path ("In the picker, tap Collections or Albums, then Screenshots." — iOS 18 moved Screenshots under Collections, older iOS has Albums); and "Your phone may pause for a few seconds after you choose many." On desktop the page is also a drop zone and accepts paste.
3. The anonymous account is created only now (not for sample visitors).
4. Picked images are resized in the browser (long side ≤ 1280 px, WebP or JPEG, aim < 150 KB), hashed (SHA-256 of the original file), and skipped if that hash is already in Shots or was removed. The hash is the screenshot's `deviceAssetId` (`web:<hash>`), so the server's existing de-dup and "removed" list work unchanged.
5. If more were picked than the allowance, the newest by the file's date are kept and the page says how many were left out, which dates they span, and when more can be added ("12 older ones were left out, from Nov 2 to Nov 9. Choose them again after 9:14 AM tomorrow."). The count shows the moment the files arrive. (PSYCH-AUDIT-SPEC M6; holding them to read later is logged for Ryan.)
6. **Reading** screen: the existing reveal (`src/app/import.tsx`) with a live count. Then Today. If nothing in the first batch is due soon, Today's empty state shows how many went into each room and one Ask chip built from her newest screenshot's title (PSYCH-AUDIT-SPEC M5).
7. Right after the first import finishes: a one-time card "Keep a way back to your screenshots" offering the recovery link (F1).
8. **Settings** has: Choose more screenshots, **Open Shots on another device** (D5), **Send screenshots from your iPhone** (the Shortcut key, D4), Delete everything, Privacy.

## Slices

| Slice | What ships | Check |
|---|---|---|
| 1. The link opens | `build:web` (static, `single` output), `EXPO_BASE_URL` base path, `vercel.json`, PWA manifest + icons + Apple meta, sample mode, web tab bar, web storage for the session | `npm run build:web`; the site served from `/shots` loads Today, Rooms, Ask in sample mode at 390×844 with no console errors; Pages workflow green |
| 2. Real mode | Picker, resize, hash de-dup, upload, reading, Today, Ask with source, delete everything; backend: `OPENAI_BASE_URL`, optional Supermemory (Convex search fallback), optional Whop, caps, global cap, rate limits, upload HTTP endpoint, recovery link | `convex-test` tests with a mocked model: caps, no-Supermemory Ask, recovery flow, upload key check |
| 3. Acting and reminders | `sms:` / `mailto:` with drafts, `.ics` download and Google Calendar link for reminders and events, all after a tap. On the web "Remind me …" becomes **"Add to Calendar · Thu 9:00 AM"** with "Your calendar does the reminding."; after the tap it says "Opened in Calendar", never "Reminder set"; in sample mode "Sample: no reminder was made." (PSYCH-AUDIT-SPEC B1, rule 8) | Unit tests for the link and `.ics` builders |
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

- On the web, before them: "We read only the screenshots you choose." (true: the web cannot see any other photo). The iPhone app's "We only read your Screenshots album" stays native-only.
- "Screenshots are sent to our server and an AI model to be read."
- "We don't sell your data."
- "Delete everything anytime."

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
| 11-28 | Add to Home Screen hint before the first real import, not after two sample screens | F1: storage may not carry from Safari into a home-screen app | `src/app/bring.web.tsx` |
| 11-28 | Spec audit (`docs/PSYCH-AUDIT-SPEC.md`, CHANGES 8): acted on B1 and M2–M6 above; M6's "hold over-allowance screenshots and read 20 a day" logged for Ryan instead | Keeps D6 simple; dropping costs Ryan nothing | — |
| 11-28 | Caps counted when a screenshot is accepted, not when read | Every accepted screenshot is read; counting earlier means a refused upload costs nothing | `convex/lib/importPlan.ts` |
