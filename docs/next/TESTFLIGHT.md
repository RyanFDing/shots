# Native iPhone build on TestFlight (checklist, not done)

Status: proposal, 2026-11-28. HANDOFF D1 keeps the native build compiling for this. `docs.expo.dev` and Apple/EAS docs are blocked in this session, and `eas-cli` is not installed here, so EAS and App Store rules below come from memory unless marked "read in node_modules". Check them before acting.

## Decision
One $99/year Apple Developer account, EAS cloud builds (no Mac needed), TestFlight for friends. Recommendation: internal testers first (no review), external testers once the review items below are fixed.

## 1. eas.json: add a production profile and submit block
The current file has `development` and `preview` only, with `appVersionSource: "remote"`. Add these keys inside the existing `build` object and at the top level:
```json
"production": {
  "distribution": "store",
  "autoIncrement": true,
  "ios": { "simulator": false },
  "env": { "EXPO_PUBLIC_CONVEX_URL": "https://wandering-salamander-695.convex.cloud" }
}
```
```json
"submit": { "production": { "ios": { "ascAppId": "REPLACE_WITH_APP_STORE_CONNECT_APP_ID" } } }
```
Never put `EXPO_PUBLIC_DEV_TOOLS` in this profile: it turns on sample data and the developer panel (`src/lib/dev-flags.ts`).

## 2. app.json
- `ios.bundleIdentifier` is `com.sunnidunni.cmhackathon.rooms`, a teammate's namespace. Pick one Ryan owns (for example `dev.rding.shots`). No release exists yet, so changing it costs nothing.
- Add `"ios": { "config": { "usesNonExemptEncryption": false } }` (key exists in `@expo/config-types`, read in node_modules). Answers export compliance for an app that uses only standard HTTPS.
- `slug` is still `cmhackathon`, and there is no `extra.eas.projectId`: `eas init` (Ryan's login) adds it. Keep or rename the slug before that.
- Icons present: `assets/images/psst-icon-v2-default.png`, `-dark`, `-tinted`, each 1024x1024 RGB with no alpha (checked), plus splash images.
- `NSPhotoLibraryUsageDescription` is the `photosPermission` text of the `expo-media-library` plugin: "We only read your Screenshots album. Screenshots are sent to our server and an AI model to be read. Your other photos stay on your phone." Consistent with rule 9.
- Calendar text is set (`expo-calendar` plugin, also the full-access key). Microphone is off.
- No `ios.privacyManifests` entry. Expo's own modules ship theirs; whether the app needs more is decided by the build's warning email from Apple. Not verifiable here.

## 3. Commands (Ryan's terminal)
```
npx eas-cli@latest login
npx eas-cli@latest init
npx eas-cli@latest build -p ios --profile production
npx eas-cli@latest submit -p ios --latest
```
EAS offers to create the distribution certificate and provisioning profile after Apple sign-in.

## 4. App Store Connect
Create the app record (name, bundle id, SKU, language). Fill App Privacy answers (photos and user content sent to our server; no tracking). Add a privacy policy URL (the app has `src/app/privacy.tsx`; a public page is needed). TestFlight tab: add internal testers (up to 100 account holders, no review). External testers: Beta App Review for the first build, then a public link. Builds expire after 90 days.

## 5. What must change before review
- **Sample data:** a production build has none (`docs/DEVELOPING.md`), so a reviewer opening it sees an empty library and no photos. Needs either review notes with demo steps or a plain sample mode on native (the web one is in `src/lib/sample-mode.web.ts`). Recommend review notes plus a test account only if sample mode on native is out of scope.
- **Whop upgrade:** `src/app/upgrade.tsx` sends the user to an outside payment page for a digital feature. Apple's rules generally require in-app purchase for that. Recommend hiding the upgrade entry on iOS (a client check; `plan.upgradeAvailable` is server-wide). Unverified against the current guidelines.
- **Anonymous account:** Apple expects account deletion in-app when accounts exist. "Delete everything" exists; confirm it removes the `users` row and auth rows.
- **AI disclosure:** Apple may expect naming the third-party AI service before sending data. Rule 9 forbids naming the provider. Conflict: Ryan decides.

## Needs Ryan
- Enroll ($99) and sign in to EAS/Apple; run `eas init`, build, submit.
- Choose the bundle id and the app name; create the App Store Connect record and give me the `ascAppId`.
- Host the privacy policy; resolve the AI-disclosure conflict; decide on Whop on iOS.
- Install via TestFlight and test on a real iPhone.
