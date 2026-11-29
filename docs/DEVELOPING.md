# Developing Shots

Expo SDK 58 (React Native 0.88, expo-router) and Convex. App code is in `src/`, the backend in `convex/`.

Read `AGENTS.md` before touching Expo APIs: they change every SDK release.

## Commands

```sh
npm ci                 # install
npm test               # vitest: backend (convex-test) and pure app logic
npm run typecheck      # app and backend
npx expo lint          # lint
npx expo-doctor        # dependency and config checks
npx expo export --platform ios --output-dir /tmp/shots-export   # proves the production bundle builds
```

CI runs the first five on every pull request (`.github/workflows/ci.yml`).

Web smoke test (sample mode, not in CI because Playwright isn't a project dependency): build with `EXPO_BASE_URL=/shots npm run build:web`, serve `dist/` under `/shots` with any static server, then `npm run smoke:web -- http://localhost:4173/shots`. It opens every main screen at phone size and fails on a page or console error, a missing key line, a forbidden phrase ("never leaves your phone", "Reminder set", Pay/Send/Book buttons), or an Ask suggestion with no answer.

## Layout

- `src/app/`: expo-router screens. Every file here is a route, so components and tests live elsewhere.
  - `_layout.tsx`: Convex provider, silent anonymous sign-in, the root stack.
  - `(tabs)/`: Today, Rooms, Ask. Notes and You exist but are hidden from the tab bar.
  - `welcome`, `priming`, `bring`, `import`, `keepers-card`: first run.
  - `shot/[id]`, `room/[key]`, `album/[id]`, `remind/[id]`, `act/[id]`: detail screens and sheets.
  - `settings`, `privacy`, `about`, `siri`, `upgrade`.
  - Demo-only and developer-only routes are wrapped in `onlyWhen(...)` and redirect home in other builds.
  - **Web versions** sit beside their iPhone versions as `*.web.tsx` (Metro picks them for the web build): `index`, `welcome`, `bring` (Choose screenshots), `recover`, `settings`, `privacy`, `remind/[id]`, `(tabs)/_layout`. Same for `src/lib/*.web.ts` (`kv`, `sync`, `sample-mode`, `shared-files`, `download`, `route-focus`). Anything else is shared; keep web differences in these files or behind `process.env.EXPO_OS === "web"`.
- `src/components/`: UI, grouped by screen.
- `src/design/psst/`: the design system in use (tokens, keepers, buttons). `src/design/` at the top level is the older one, still used by `upgrade.tsx` and the `/design` sheet.
- `src/lib/`: app logic. Files named `*-plan.ts` are pure and unit tested; their neighbours wrap native modules.
- `convex/`: the backend. `schema.ts` has every table. `lib/` holds helpers and pure logic.
- `demo-screenshots/`: the sample screenshots used by demo builds, web sample mode and tests.
- `public/`: copied into the web build as is (icons, `sw.js` for Android's Share → Shots). `scripts/web-postbuild.mjs` writes the web manifest and the home-screen tags after `expo export`.

## Build flags

Set at bundle time. `EXPO_PUBLIC_*` values are inlined into the JS, so a change needs a rebuild.

| Flag | Effect |
|---|---|
| `EXPO_PUBLIC_CONVEX_URL` | The Convex deployment the app talks to. Comes from `.env` unless set. |
| `EXPO_PUBLIC_CONVEX_SITE_URL` | Web only: the deployment's HTTP address (`https://<name>.convex.site`) shown in the Shortcut steps in Settings. Derived from `EXPO_PUBLIC_CONVEX_URL` when unset. |
| `EXPO_PUBLIC_DEV_TOOLS=1` | **Demo build.** Sample screenshots when the library is empty or the server can't be reached, scripted "act" flows, the developer panel (long press at the top, or Settings → Developer), and the fixture-only screens. Never set it for a build that goes to real users. |
| `EXPO_PUBLIC_READ_ALL_PHOTOS=1` | Import reads every photo, not only screenshots. Needed on simulators. Ignored unless the build is a debug build or has `DEV_TOOLS`. |
| `EXPO_PUBLIC_SIRI_SHORTCUT_URL` | An iCloud link to a ready-made "Ask Shots" Shortcut. When set, the Siri screen offers it instead of the build-it-yourself steps. |

A build with none of these shows real data only. If the server can't be reached it shows a retry screen, never sample data.

The web build adds two: `EXPO_BASE_URL` (the path the site is served under, `/shots` on GitHub Pages; read by `app.config.js`) and an empty `EXPO_PUBLIC_CONVEX_URL`, which makes a sample-only site. On the web, **sample mode** (`src/lib/sample-mode.web.ts`) runs the whole app on the sample screenshots with no server at all; it is chosen per page load and never mixes with a real library.

## Accounts

Convex Auth **v1** (`@convex-dev/auth@0.0.98`) with the `Anonymous` provider. v2 has no anonymous sign-in, so don't upgrade. The first launch creates an anonymous user; the session lives in the keychain and lasts ten years (`convex/auth.ts`). On the iPhone there is no way to sign back in, so losing the session means losing the library, and reinstalling creates a new user. On the web the session lives in `localStorage`, the account is made only when someone chooses their own screenshots, and a one-time **recovery link** (Settings → Open Shots on another device; `convex/recovery.ts` and the `recovery` provider in `convex/auth.ts`) signs another browser in as the same user.

Every function gets the current user through `requireUserId(ctx)` (`convex/lib/auth.ts`) and checks that a row belongs to that user before reading or changing it.

## The backend

### Deployments

The production deployment is `wandering-salamander-695` on Ryan's Convex account; `.env` and every EAS profile point at it. Every push to `finish` deploys `convex/` to it (`.github/workflows/web.yml`), so keep typecheck green and schema changes additive. The old shared dev deployment `frugal-grasshopper-744` is disabled.

- `npx convex deploy -y` typechecks, regenerates `convex/_generated`, and pushes **every** function and the schema. Deploy only from an up-to-date `finish` (the branch `web.yml` deploys), or you push an older backend over someone else's.
- Keep schema changes additive. A removed or tightened field fails validation against existing rows.
- Commit `convex/_generated`.

### Testing against a local backend

You can run a real Convex backend on your own machine, with no account and without touching the shared deployment:

```sh
CONVEX_AGENT_MODE=anonymous npx convex dev
```

It serves the client API at `http://127.0.0.1:3210` and HTTP routes at `:3211`, and writes `.env.local` (ignored by git), which overrides `EXPO_PUBLIC_CONVEX_URL` for local builds. Delete `.env.local` to point local builds back at the shared deployment. Sign-in needs `JWT_PRIVATE_KEY` and `JWKS` set on it (`npx @convex-dev/auth` does it; `SITE_URL` is only used by OAuth and email sign-in, which Shots does not have); any freshly generated key pair works locally.

### Environment variables (set with `npx convex env set NAME -- value`)

| Name | Needed for | Notes |
|---|---|---|
| `JWT_PRIVATE_KEY`, `JWKS` | Sign-in | Set by `npx @convex-dev/auth --prod`. Regenerating them on a deployment signs everyone out, and an anonymous user cannot sign back in. `SITE_URL` is only read by OAuth and email sign-in, which Shots doesn't have. |
| `OPENAI_API_KEY` | Reading screenshots, Ask, album sorting | |
| `OPENAI_VISION_MODEL`, `OPENAI_ASK_MODEL` | Optional | Model names. Unset means `gpt-6.1-terra` (`convex/lib/openai.ts`), the name of the original Azure deployment: set it for any other provider. |
| `OPENAI_BASE_URL` | Optional | Any OpenAI-compatible endpoint with the Responses API, such as an Azure resource's `/openai/v1`. Unset means OpenAI. |
| `SUPERMEMORY_API_KEY` | Optional | Ask's memory. Without it, Ask uses Convex full-text search over the stored text. One namespace per user id. |
| `SHOTS_FIRST_IMPORT_CAP`, `SHOTS_DAILY_CAP` | Optional | Screenshots a person may add: in the first 24 hours (150), then per 24 hours (20). |
| `SHOTS_GLOBAL_DAILY_CAP` | Optional | Reads per UTC day for the whole deployment (1000). Over it, reading waits for the next day. |
| `SHOTS_DAILY_QUESTIONS`, `SHOTS_GLOBAL_DAILY_QUESTIONS` | Optional | Ask questions per person (50) and for everyone (2000) per 24 hours. |
| `SHOTS_DAILY_RETRIES`, `SHOTS_HOURLY_ALBUM_SORTS` | Optional | Failed screenshots a person may send back for reading per 24 hours (30); album sorts a person may start per hour (10). Both are paid model calls. |
| `SHOTS_GLOBAL_DAILY_ALBUM_SORTS` | Optional | Album sorts for everyone per 24 hours (100), the circuit breaker for album sorting. |
| `SHOTS_HOURLY_SIGNUPS` | Optional | New accounts the whole deployment accepts per hour (200). Past it, sign-in shows "Shots is busy right now. Try again in a few minutes." |
| `SHOTS_NEWCOMER_PERCENT` | Optional | Share of each for-everyone daily cap (reads, questions, album sorts) that accounts in their first 24 hours can use between them (50), so a sign-up script can't use up the day for everyone (`convex/lib/newcomers.ts`). |
| `SHOTS_CLIENT_IP_ENTRY` | Optional | `last` makes the per-IP limits on `/upload` and `/siri/ask` use the last `X-Forwarded-For` entry instead of the first (`convex/lib/http.ts`). See `docs/lanes/S1.md` for the check before switching. |
| `SHOTS_ANON_RETENTION_DAYS` | Optional | Days of no use after which an anonymous, unpaid account's screenshots and readings are deleted by a daily job (30). 0, blank or not a number means 30. |
| `SHOTS_ANON_ERASE_ACCOUNT` | Optional | `1` makes the retention sweep delete the whole account (sign-in records and user row), not only its screenshots and readings. |
| `WHOP_API_KEY`, `WHOP_ACCOUNT_ID`, `WHOP_WEBHOOK_SECRET` | Optional: Upgrade | Without them there is no upgrade (`plan.upgradeAvailable`). |
| `WHOP_ENVIRONMENT` | Upgrade | Must be `sandbox` or `production`. Unset or anything else turns checkout off. |
| `DEV_UNLIMITED_IMPORT=1` | Testing | Lifts the free plan's import limits for everyone on the deployment. |

The Whop webhook (`POST /whop`) must be subscribed to `payment.succeeded`, `refund.created` and `refund.updated`.

### After deploying these changes for the first time

```sh
npx convex run textMigration:run   # moves existing screenshots' text into screenshotTexts
npx convex run siri:revokeAll      # ends the hand-made Siri keys from the hackathon
```

Both are safe to run more than once.

### Things worth knowing

- **Screenshot text** is stored in `screenshotTexts`, not on the screenshot, so that listing screenshots does not read it (`convex/lib/shotText.ts`).
- **Removed screenshots** are remembered in `removedAssets`, so a sync does not bring them back. "Delete everything" clears that list.
- **Delete everything** runs in passes of 200 (`convex/shots.ts`).
- **Reminders** are local notifications. The server holds the reminder; the phone schedules the notification and re-syncs the two each time the app opens (`src/lib/notifications.ts`).
- **Reading** runs at most 10 screenshots at a time for the whole deployment, shared out between users in turns (`convex/extract.ts`).
- **Free plan**: the app offers the newest 50 screenshots; the server allows 150 imports in the first 24 hours, then 20 per 24 hours (`convex/lib/importPlan.ts`).

## Running on a device or simulator

### Real iPhone from your Mac (free Apple ID, no paid account)

You need Xcode from the App Store, opened once, with your Apple ID added in Xcode → Settings → Accounts. You also need Node 22.13+ or 24.3+.

1. On the iPhone, turn on Settings → Privacy & Security → Developer Mode and restart it. Connect it to the Mac by cable and tap **Trust**.
2. Get the code and install dependencies:
   ```sh
   git clone https://github.com/RyanFDing/shots && cd shots
   npm ci
   ```
3. Build and install a standalone Release build, which bundles the JS so no dev server is needed:
   ```sh
   npx expo run:ios --device --configuration Release
   ```
   Pick your iPhone. When asked for a development team, pick your **Personal Team**.
4. On the iPhone, open Settings → General → VPN & Device Management, then trust your Apple ID's developer app. Open **Shots**.

If signing fails in step 3, open `ios/Shots.xcworkspace` in Xcode. Under the Shots target → Signing & Capabilities, set Team to your Personal Team. If Xcode says the bundle identifier is taken, change `ios.bundleIdentifier` in `app.json` to something unique and rerun step 3.

Notes:
- A free-team install expires after 7 days; rerun step 3 to refresh it.
- The app uses local notifications only, so it has no push entitlement and needs no paid account.
- A plain Release build has no sample data and no developer panel. To get both, build with `EXPO_PUBLIC_DEV_TOOLS=1` (see the developer guide).
- The backend URL comes from `.env`, which is committed and points at the production deployment.

### Revyl cloud iPhone

Revyl cloud iPhone (simulator build, no signing). This is the recipe from the hackathon; it has not been re-run since the app was renamed:

```
tools.mobile.build({ action: "start", platform: "ios", app: "cmhackathon", source: { type: "workspace", path: "cmhackathon", commands: [
  "npm ci",
  "npx expo prebuild --platform ios --clean",
  "set -o pipefail && EXPO_PUBLIC_CONVEX_URL=https://wandering-salamander-695.convex.cloud EXPO_PUBLIC_DEV_TOOLS=1 EXPO_PUBLIC_READ_ALL_PHOTOS=1 xcodebuild -workspace ios/Shots.xcworkspace -scheme Shots -configuration Release -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' -derivedDataPath ios/build CODE_SIGN_IDENTITY=- | tail -200"
], output_path: "ios/build/Build/Products/Release-iphonesimulator/Shots.app" } })
```

- `CODE_SIGN_IDENTITY=-` ad-hoc signs the simulator app. An unsigned app has no keychain entitlement, so secure storage fails and sign-in hangs.
- A simulator has no screenshots: saved images lack the screenshot subtype. Use `EXPO_PUBLIC_READ_ALL_PHOTOS=1` with `EXPO_PUBLIC_DEV_TOOLS=1`.
- The app has no push-notification entitlement, so free signing works. Don't add remote push without a paid Apple developer account.
