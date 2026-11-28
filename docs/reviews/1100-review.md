FOR THE MAIN SESSION: read this and fix the BLOCKER and MAJOR findings.

# Fresh-eyes review, 11:00 PST (relay session): security and privacy

Reviewed on `finish` at `70ebd71` (2026-11-28 11:01 PST). The last app commit was 65 minutes old, so the main session counted as alive and this run is a review only. The only file changed is this one.

**What was run:** `npm ci`; `npx vitest run` passed (85 files, 717 tests). I also wrote a throwaway convex-test file (`convex/zz-relay1100.test.ts`, deleted again and not committed) whose three assertions show findings 1–3 below happen. All three passed, so all three are real. Secret scans: the working tree and every commit in `git log --all -p` for OpenAI/Supermemory/GitHub/AWS/Whop key shapes and private keys found nothing (only the test-generated keys in `convex/*.test.ts`). The tree has no personal email addresses and no real phone numbers. The 24 sample screenshots are all fictional (names, venues, addresses, the Wi-Fi password).

**What holds (checked, no finding):** every public query, mutation and action calls `requireUserId` and checks `row.userId` before it reads or writes an id the client sent (`shots.ts:15`, `reminders.ts:11`, `todos.ts` `mine`, `albums.ts` `ownAlbum`, `askData.ts:89` `toSources`, `askData.ts:45` hit ids). Ask builds its prompt only from the caller's rows. `/upload` and `/siri/ask` check the size, the key and the rate limit. Siri keys and recovery codes are 32 random bytes, stored only as SHA-256 hashes, and never read from the URL. The recovery code is in the URL fragment and is removed from the address bar. "Delete everything" deletes files, readings, reminders, albums, questions, to-dos, picks, the Siri key, the recovery code and Supermemory. The privacy copy (`src/components/PrivacyLines.tsx:10`, `rooms.tsx:73`, `today.tsx:215`, `priming.tsx:61`, `settings.tsx:25`) says only the three rule-9 facts. The launch kit makes no privacy claim beyond them.

## BLOCKER

None.

## MAJOR

### 1. "Delete everything" leaves every device opened with a link still signed in to the emptied library

- **Where:** `convex/shots.ts:239-249` (`startDeleteEverything`). It deletes `siriKeys` and `recoveryCodes` but not the other `authSessions`. Compare `convex/recovery.ts:107` (`signOutOthers`).
- **What a person sees:** Their private link leaked: they pasted it into the wrong chat, or a friend opened it on a shared laptop. They tap **Delete everything** to start clean. They see "Everything was deleted." and add new screenshots. The device that opened the old link is still signed in to the same account (sessions last 10 years, `auth.ts:14`) and gets every new screenshot live. Settings lists the other device only after a reload, and nothing in the delete flow mentions it. Confirmed by test: `recovery.status().otherDevices` is still 1 after `removeAll` and all its scheduled passes have run.
- **Smallest fix:** In `removeAll` only (not the retention path), also end the other sessions. Move the body of `signOutOthers` into a helper `endOtherSessions(ctx, userId)` (it uses `getAuthSessionId(ctx)` to keep the current one) and call it from `removeAll` before `startDeleteEverything`. Add one test to `convex/security.test.ts`: after `removeAll`, `otherDevices` is 0. The delete confirmation copy needs no change.

### 2. Unauthenticated callers can write as many `rateLimits` rows as they like, each with a key as long as they like

- **Where:** `convex/lib/http.ts:7` (`clientIp` uses the first `X-Forwarded-For` entry as is, with no length or format check). `convex/siri.ts:111` and `convex/upload.ts:44` call `rateLimit.hit` with `siri:ip:${clientIp(req)}` / `upload:ip:${…}` before any key check. `convex/rateLimit.ts:7-13` inserts a new row for every new key and never deletes old ones (a recorded shortcut).
- **What happens:** If Convex's edge passes a client-sent `X-Forwarded-For` through (open item M5 in `docs/SECURITY.md`, still unchecked), any script with no account and no key can `POST /siri/ask` with a random X-Forwarded-For of several KB. Each request gets a 401 and leaves one permanent row of that size. That makes the per-IP limit useless and fills the database, which is how the hackathon deployment got disabled. Confirmed by test: 5 such requests with a 4,000-character header left 5 rows, each key over 4,000 characters. Even if the edge does replace the header, the table still grows by one row per caller IP forever.
- **Smallest fix:** (a) In `clientIp`, keep the value only if it is at most 45 characters and matches `/^[0-9a-fA-F:.]+$/`, otherwise use `"unknown"`. This bounds the row size. (b) Add a daily cron `rateLimit.sweep` that deletes rows whose `windowStart` is more than 2 days old, 500 at a time (the longest window is 24 h). This bounds the row count. (c) Still open from M5: check what Convex sends, then take the entry the proxy adds.

### 3. One free account can write rows without limit: refused questions and to-dos

- **Where:** `convex/ask.ts:30-33`. When `allowQuestion` refuses, `answerQuestion` still inserts a `questions` row holding the full question (up to 1,000 characters, `MAX_QUESTION`). Nothing limits how often `ask.ask` can be called. Also `convex/todos.ts:46` (`add`, 200 characters, no count limit; this was already L6).
- **What happens:** An anonymous account, which is free to create, uses up its 50 questions and then calls `ask.ask` in a loop. Each refused call costs no model money but adds about 1 KB to the database forever, or until that account is deleted. Confirmed by test: 20 refused asks wrote 20 `questions` rows. This is the same unbounded-growth problem as H1 (fixed for files), still open for rows.
- **Smallest fix:** Don't save a refused question. Return `{ questionId: null, … }` (or save it only when the person's last saved question isn't already the same refusal) and let the client show the refusal without a history row. In `todos.add`, refuse once the person has, say, 500 to-dos (`by_user_createdAt` `.take(501)`). Test both.

### 4. The per-person caps still fall to a sign-up loop, and the link is about to be posted publicly

- **Where:** `convex/auth.ts:30-37`. `signIn("anonymous")` has no limit, and each new account gets 150 reads. This is M2 in `docs/SECURITY.md`, which `docs/DECISIONS.md:34` lists for Ryan to decide.
- **What happens:** The global caps (`SHOTS_GLOBAL_DAILY_CAP`, `GLOBAL_DAILY_QUESTIONS` 2000) keep the bill bounded. But once the launch kit's posts send strangers to the link, one script can spend the whole day's global budget early, and every friend then sees the reading pause until UTC midnight. Fixing this needs no account and no decision from Ryan.
- **Smallest fix:** In `afterUserCreatedOrUpdated` (`auth.ts:33`), when a new user is created, call `checkRateLimit(ctx, "signup:all", Number(process.env.SHOTS_HOURLY_SIGNUPS ?? 200), HOUR)` and throw a `ConvexError("Shots is busy right now. Try again in a few minutes.")` when it refuses. Test it. Keep the DECISIONS line, but say it is now bounded.

## MINOR

5. **No Content-Security-Policy, and the session token sits in localStorage on `www.rding.dev`, an origin Ryan plans to share with his other projects.** `src/lib/kv.web.ts`, `scripts/web-postbuild.mjs`. Every future project served under `rding.dev/<name>` can read the Shots token (`__convexAuthJWT_*` / refresh token), and so can an XSS in any of them. This is M6, but the origin is no longer `github.io`. GitHub Pages can't set headers, so the smallest fix is a `<meta http-equiv="Content-Security-Policy">` that the postbuild writes into the shell (`default-src 'self'; connect-src 'self' https://*.convex.cloud wss://*.convex.cloud https://*.convex.site; img-src 'self' data: blob: https://*.convex.cloud; font-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'`). Check it in the built site, since Expo's inline bootstrap may need a hash. Also add one line to `docs/DECISIONS.md` for Ryan: give real mode its own subdomain (`shots.rding.dev`) before he hosts a second app on `rding.dev`.
6. **"Everything was deleted." is shown when the first pass ends, not when the delete is done.** `src/components/PrivacyLines.tsx:27`, `convex/shots.ts:230`. A library over 200 screenshots is deleted in passes scheduled one after another, and Supermemory is cleared asynchronously. For a few seconds the claim is ahead of the facts. Smallest fix: "Deleting everything. It's gone from this screen now, and from our server within a minute."
7. **"Delete everything" keeps some data about the person, and nothing says so.** It keeps the user row (`pushToken`, `timeZone`, import counters), `payments`, and `rateLimits`. Questions saved by an Ask that was still running survive too (L5). None of it is screenshot content, and the copy only says "Delete all your screenshots and readings", which is accurate. Make no copy change. Add one sentence to `docs/SECURITY.md` L5 saying these rows remain on purpose, so the "delete everything" claim in the README and launch kit stays defensible.
8. **The `/whop` webhook reads an unlimited body with no rate limit before checking the signature.** `convex/whop.ts:50` (`request.text()`). Convex's own request limit bounds it, and the signature check is cheap, so this is low risk. Even so, the handoff's "every public HTTP endpoint is size-limited" isn't literally true. Smallest fix: `readLimited(request, 64 * 1024)` plus a per-IP `rateLimit.hit`, as on the other two routes.
9. **The Azure resource hostname is in the public repo.** `HANDOFF.md:105` (`ryanfding.openai.azure.com`). It is not a secret, since the key is what protects the resource, but it tells a scanner exactly where Ryan's paid endpoint is. Smallest fix: write `<resource>.openai.azure.com` there next time `HANDOFF.md` is edited. It stays in git history either way, so there is nothing to rotate.

## Not findings (checked)

- Real names: Ryan Ding, Derek Sun and Bradley Tsou appear only as team credit (`README.md`, `src/app/about.tsx`, `src/components/about/CreditsRoll.tsx`, `launch/`). That is intended, and the repo has no other personal data.
- `.env` holds only the public Convex URL, as the handoff says.
- Image URLs (`ctx.storage.getUrl`) are bearer URLs that never expire, but they go only to their owner (and to the model provider for reading). Real-mode Share never includes them (`src/app/shot/[id].tsx:403` passes `uri` only for the sample), and deleting a screenshot deletes its file, so the URL stops working.
- `public/sw.js` keeps only hashed static files. Shared images are deleted from the cache once they are read (`src/lib/shared-files.web.ts:20`). No screenshot or reading is cached in the browser.

## Status (11:09 PST, main session)

MAJOR 1–4 fixed with tests (convex/security.test.ts): Delete everything ends the other sessions; clientIp is bounded and a daily cron sweeps old rate-limit rows; refused questions aren't saved and to-dos stop at 500; sign-ups are capped at SHOTS_HOURLY_SIGNUPS (200 an hour). MINOR 6 and 9 fixed (79a970a). MINOR 5, 7, 8 left: a Content-Security-Policy and the shared rding.dev origin are for Ryan (logged in DECISIONS as M6); 7 needs no copy change; 8 is low risk behind the signature check.
