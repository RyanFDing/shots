# Email and Google sign-in on top of anonymous accounts (design note, not built)

Status: proposal, 2026-11-28. HANDOFF D5/D10: "Next". Convex Auth v1, `@convex-dev/auth` 0.0.98, providers `Anonymous` and `recovery` (`convex/auth.ts`).

## How linking works in 0.0.98 (read from `node_modules/@convex-dev/auth/dist/server/`)
- `implementation/users.js`, `defaultCreateOrUpdateUser`: receives the current `sessionId` but only logs it. It links to an existing user only when that user has a **verified** email (or phone) equal to the profile's. A signed-in anonymous user is not looked at. So by default, signing in with email creates a **new** user and the anonymous library is stranded.
- Same file: a custom `callbacks.createOrUpdateUser` replaces all of this (`types.d.ts` line ~146). The file's own comment on `createOrUpdateAccount` says an account can be re-pointed to another user "for manual linking via custom `createOrUpdateUser`".
- `implementation/mutations/createAccountFromCredentials.js` and `verifyCodeAndSignIn.js` pass `getAuthSessionId(ctx)` into that path, so the caller's session exists when the callback runs.
- `verifyCodeAndSignIn.js` ends by `createNewAndDeleteExistingSession`: the session is replaced, the user id stays.
- Gotcha: when `createOrUpdateUser` is set, `afterUserCreatedOrUpdated` is not called (`types.d.ts` ~214). Our `plan: "free"` and `createdAt` initialisation in `convex/auth.ts` must move into the new callback.

## Recommended linking
A custom `createOrUpdateUser` that, for `type` email/verification (and Google later), calls `getAuthUserId(ctx)`. If the caller is a signed-in anonymous user and no other user owns that verified email, patch the profile (`email`, `emailVerificationTime`, `isAnonymous: false`) onto **that** user and return its id. Same `userId`, so screenshots, reminders and plan stay. Everything else (no session, anonymous or recovery sign-ins) keeps the default path.
Unverified: whether `getAuthUserId` works inside that callback. It should (same `auth:store` mutation, caller's identity), but test it with `convex-test` before trusting it.
Conflict: the email already belongs to another user. Options: refuse, or sign in as that user and drop the anonymous library. Recommend: sign in as the existing one only after a plain confirm that says the current library on this device stays behind. Never merge silently.

## Which method
- **Email code (OTP), recommended.** A magic link must be opened in the browser that asked for it (`verifier` check in `verifyCodeAndSignIn.js`), which fails across Safari and a Home Screen app. An 8-digit code typed in place avoids that. Use the `Email` provider with `generateVerificationToken`.
- **Google:** a web redirect flow, fine on the web, awkward in the native app (needs a browser session). Not in the smallest slice.

## Sender
`@auth/core/providers/resend` and `/google` are already installed. Resend (or Postmark/Brevo) is needed to deliver mail. Resend's free tier and its limits are from memory and unchecked here (network policy blocks vendor sites). It needs a verified sending domain, e.g. `rding.dev`, via DNS records.

## Recovery link
Keep it. It needs nothing external and serves people who never add an email. Show "Add an email" as the main way and the link as "no email" fallback. Retire only if the link is never used; its table and rate limit are cheap. `signOutOthers` in `convex/recovery.ts` already works for any user.

## Privacy copy (rule 9)
Allowed: screenshots go to our server and an AI model; we don't sell your data; delete everything anytime. A sentence like "we only use your email to sign you in" is a new claim, so it is not shipped without Ryan's approval. Button text only: "Add an email to open Shots on any device". "Delete everything" must also delete the email account (`authAccounts`, `authVerificationCodes`); verify before launch.

## Smallest slice
Web only. Settings row "Add an email", a code input, the `Email` provider with Resend, the linking callback, tests: link keeps userId, taken email, wrong code, rate limit. No Google.

## Needs Ryan
- Create the Resend account and verify a domain (DNS); set `AUTH_RESEND_KEY` and the from-address with `npx convex env set`.
- Google later: a Google Cloud project, OAuth consent screen, a client id and secret, redirect URI on the Convex site URL.
- Approve any email sentence in the privacy copy.
- Decide the "email already used" behavior.
