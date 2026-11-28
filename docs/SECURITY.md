# Security and privacy review (HANDOFF step 9)

Reviewed 2026-11-28 on branch `finish`: every file in `convex/` (outside `_generated`), the web client pieces that hold secrets or data (`src/lib/kv.web.ts`, `secure-storage.ts`, `sample-mode.web.ts`, `convex.ts`, `recovery-link.ts`, `sync.web.ts`, `web-import.ts`, `shared-files.web.ts`, `src/app/_layout.tsx` AnonymousSession, `recover.web.tsx`, `settings.web.tsx`), `public/sw.js`, `scripts/web-postbuild.mjs`, `vercel.json`, and the git history for secrets.

## Summary

- **Access control holds.** Every public query, mutation and action calls `requireUserId` (or `getAuthUserId` and returns null), and every one that takes an id from the client checks `row.userId` against the caller before it reads or writes. `normalizeId` (`albums.get`, `askData.context`, `askData.toSources`, `plan.markPaid`) is always followed by an ownership or existence check. No endpoint returns another person's rows. Internal functions use `internal*`. The only public HTTP routes are `/siri/ask`, `/upload`, `/whop` (signature checked, 5-minute timestamp window, constant-time compare), `/whop/done` (static page) and the Convex Auth routes.
- **Keys and codes are handled well.** The Siri/Shortcut key and the recovery code each come from 32 random bytes made in an action, are shown once, are stored only as SHA-256, are found by an indexed hash lookup, are never read from the URL, and are replaced, revoked or used up as the spec says. "Delete everything" ends both.
- **No secrets in the repo.** `.env` holds only the public Convex URL. A search of the tree and full history for OpenAI, Supermemory, Whop, Convex deploy, AWS, GitHub and private-key patterns found only test fixtures (`ws_testsecret123`, and a key the tests make at run time).
- **Two High findings, both fixed:** storage could be filled without limit through upload addresses (H1), and a used recovery link gave a 10-year session that nothing could end (H2). No Critical findings.

## Critical

None.

## High

### H1. Storage fills without limit through upload addresses (FIXED)

`convex/screenshots.ts:17` (`generateUploadUrl`) and `:163` (`create`), before the fix.
**Exploit:** anyone can sign in anonymously at no cost, call `generateUploadUrl` in a loop and POST any bytes to each address: any size (as far as I know, Convex sets no per-file limit on an upload address; docs.convex.dev could not be reached from this session to re-check), any content type, and nothing ever calls `create`. Those files belonged to no screenshot, and nothing ever deleted them, so storage grew until the deployment hit its plan limit. That is how the hackathon deployment was shut down. Also, `create` accepted any file the client named, so (a) a `text/html` or 2 GB file became a "screenshot" whose public storage URL the owner could then read back, and (b) a person could point a screenshot of their own at another person's `storageId` and, by removing it, delete the other person's image (`deleteRow` deletes the file). Storage ids are hard to guess, which made (b) only a defence-in-depth problem.
**Fix (smallest):**
- `create` and `/upload` (shared `addScreenshot`) now refuse, and delete, an upload that does not exist, is over 10 MB, has a non-image content type, or is already used by a screenshot (`usableUpload`, `screenshots.ts:104`, new result `refused`). A refused upload does not count against the allowance.
- `generateUploadUrl` is limited to 600 a person an hour (`UPLOAD_URL_LIMIT`, through `rateLimit.ts`).
- New `screenshots.sweepUploads` (`screenshots.ts:34`) plus `convex/crons.ts`: every 30 minutes, it deletes files more than an hour old (an upload address lasts about an hour) that no screenshot uses. It looks back 3 hours and pages through big backlogs by itself. To clear files left before this fix, run once: `npx convex run screenshots:sweepUploads '{"from":0}'`.
- What is left: an attacker with many anonymous accounts can still hold files for about 1.5 hours before the sweep deletes them. Fully closing that needs an IP-aware limit on sign-in (M2).
**Tests:** `convex/security.test.ts`, "H1" block (7 tests).

### H2. A used recovery link signs a device in for 10 years, and nothing ends it (FIXED)

`convex/auth.ts:14` (`TEN_YEARS_MS` sessions), `convex/recovery.ts`, `src/app/settings.web.tsx`.
**Exploit:** if a link leaks (pasted into the wrong chat, seen over a shoulder, kept in a synced note), whoever opens it first gets a session that lasts 10 years and receives every future screenshot live. Making a new link, turning the key off and "Delete everything" all leave that session alone, and the person cannot see that it exists. The Settings note said "Anyone with this link can open your screenshots once", which made the exposure sound like a single view (rule 8).
**Fix:** `recovery.status` now also returns `otherDevices`, the number of this person's live sessions other than the current one. The new `recovery.signOutOthers` (`recovery.ts:69`) deletes those sessions and their refresh tokens, and ends the current link. Settings shows "Sign out other devices" (with the count, behind a confirm) when there are any. The note now reads "Anyone who opens this link first gets your screenshots on their device, until you sign other devices out." A token already issued to a signed-out device lasts until it expires (Convex Auth default, 1 hour). That is said in the success message. **New copy needs the psychologist review (rule 10).**
**Tests:** `convex/security.test.ts`, "H2" block. `convex/recovery.test.ts` was updated for the new `otherDevices` field.

## Medium (not fixed)

- **M1. Login CSRF through a recovery link.** `src/app/recover.web.tsx:60`. An attacker sends a friend a recovery link to an account the attacker controls ("try Shots"). The page says "Open your screenshots" and the friend taps it. The friend's own screenshots then go into the attacker's library, which the attacker sees live from their own device. Fix: before switching, show what the link opens (for example "a library with 0 screenshots, made today") and say "Only open a link you made yourself." Copy work for the lead and the psychologist.
- **M2. Per-person caps are bypassed by making new anonymous accounts.** `convex/auth.ts:30`. `signIn("anonymous")` is free and unlimited, and each new account gets 150 reads. Only `SHOTS_GLOBAL_DAILY_CAP` bounds the cost, and one script can use up that cap early every day, so real users wait until UTC midnight. Fix: move anonymous sign-in behind an HTTP route rate-limited per IP, or add a global limit on new users per hour (a `rateLimits` key in `afterUserCreatedOrUpdated`).
- **M3 (fixed after the review, `convex/extract.ts` `allowRetry`, SHOTS_DAILY_RETRIES 30/24 h, test in `convex/cost-caps.test.ts`). Retries skip the per-person cap.** `convex/extract.ts:217` (`retry`) and `:235` (`retryAllFailed`). Every retry is another paid vision call, counted only against the global cap. Someone with a screenshot that always fails can retry it without end and use up the global day. Fix: count a retry with `countImport`, or allow at most 3 manual retries per screenshot.
- **M4 (fixed after the review, `convex/albums.ts` `startSort`, SHOTS_HOURLY_ALBUM_SORTS 10/h, test in `convex/cost-caps.test.ts`). Album sorting has no cap.** `convex/albums.ts:179/191/203`. Each `create`, `update` or `resort` starts up to 20 model calls (500 screenshots in batches of 25), and none of them counts against any cap. A loop of `resort` calls can spend without limit. Fix: `checkRateLimit(ctx, "albumSort:"+userId, 10, HOUR)` in `startSort`'s three callers.
- **M5. The client IP is read from the first `X-Forwarded-For` entry.** `convex/lib/http.ts:7`. If Convex's edge appends the real IP instead of replacing the header, a caller can choose their own IP and get around the per-IP limits on `/upload` and `/siri/ask`. The per-key limits still hold. Fix: check what Convex's edge sends, then use the entry the proxy adds (the last one).
- **M6. On GitHub Pages, the session token sits in localStorage on a shared origin.** `src/lib/kv.web.ts`. localStorage is per origin, and `<user>.github.io` is one origin for every Pages project of that user. Script on any of them (or an XSS on any of them) can read the Shots token. Shots itself has no `dangerouslySetInnerHTML` or `eval`. localStorage is otherwise acceptable here. Fix: serve real mode from its own origin (Vercel or a custom domain), and add a CSP header there (`vercel.json` sets no headers).
- **M7 (fixed after the review: the recover page offers "Delete this browser's library, then open").** A library that a browser leaves behind cannot be deleted. `src/app/recover.web.tsx:60`. Opening a link on a browser that already has a library swaps that browser's session (Convex Auth deletes the old session). The old library stays on the server, and nobody can reach it, so "delete everything anytime" cannot be done for it. The page warns about this but offers no way out. Fix: offer "Delete this browser's library first" (call `shots.removeAll` before `signIn("recovery")`).

## Low (not fixed)

- **L1.** `convex/recovery.ts:23`. The recovery limit is one global bucket of 30 tries a minute, so anyone can stop everyone's links from working by sending 30 junk tries a minute. Guessing a code is hopeless either way (256 bits). Fix: an HTTP route that limits per IP.
- **L2.** Recovery codes never expire. A link saved in a note works years later. Fix: refuse codes older than, say, 7 days in `redeem`.
- **L3 (fixed after the review: the code leaves the address bar as soon as the page reads it).** `src/app/recover.web.tsx:19/34`. The code stays in the address bar and history until a sign-in succeeds, and forever if the person never taps. The fragment never reaches a server. Fix: `history.replaceState` straight after reading it.
- **L4.** `convex/upload.ts:59-72`. `/upload` trusts the declared content type and does not check magic bytes. The file is stored as `image/*`, so the browser will not run it as a page. The cost is one failed read. The size limit is applied before the read (Content-Length) and while reading.
- **L5.** `convex/shots.ts:226`. "Delete everything" deletes every screenshot (file, text, reminders, album entries, to-dos), album, question, to-do, daily pick, removed-asset row, the Siri key and the recovery code, plus Supermemory (the namespace sweep and forgetting by id, with retries). It keeps, on purpose, the user row (plan, time zone, push token, import counters), `payments`, and `rateLimits` counters (`ask:<userId>`, `uploadUrl:<userId>`). Deleting the counters would reset the caps. A question that an in-flight Ask saves after the delete starts survives it. The orphan files from H1 are now covered by the sweep.
- **L6.** No size limit on lists: manual to-dos (`convex/todos.ts:46`) and the `deviceAssetIds` array (`convex/screenshots.ts:77`) are not limited in number. This only grows the person's own database rows.
- **L7.** `public/sw.js:13`. Any site can POST a form to `/share-target` and put images into the share cache. Nothing is imported until the person taps on Choose screenshots, and the worker handles nothing else. Acceptable.
- **L8 (fixed after the review).** `src/content/lines.json:81` `priming.body` still says "Images are sent securely to be read". The spec says this was changed, and "securely" is not a rule 9 fact. It is used only by the native priming screen. Not edited: the file is outside this review's edit list.
- **L9.** `convex/whop.ts:18`. `createCheckout` accepts any `redirectUrl`, but only for the caller's own checkout. No impact.

Sample mode (`src/lib/convex.ts`) gives the client a socket that never opens, so no query, mutation or sign-in leaves the browser. Nothing in `src/` logs a key, code or token.

## Changed files

`convex/screenshots.ts`, `convex/upload.ts` (new `refused` case), `convex/crons.ts` (new), `convex/recovery.ts`, `src/app/settings.web.tsx`, `convex/security.test.ts` (new), `convex/recovery.test.ts` (one expectation). No schema change. Neither `src/app/bring.web.tsx` nor `src/components/` was touched.
