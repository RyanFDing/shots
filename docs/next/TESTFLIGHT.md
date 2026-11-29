# Shots on TestFlight: the exact checklist

For the day Ryan pays for an Apple Developer account. Follow it top to bottom; each step says how to tell it worked.
Last checked 2026-11-28 by lane S5 (`docs/lanes/S5.md`).

**What was checked in the repo**, so you don't have to redo it:
- `npx expo export -p ios` builds the iPhone bundle (one Hermes file, 5.9 MB, plus 4.5 MB of assets). Typecheck, lint and tests pass.
- `npx expo prebuild -p ios`, run in a scratch copy, writes a clean Info.plist. The permission prompts are Photos, which reads the Screenshots album, and Calendar, which adds an event only after you confirm. `ITSAppUsesNonExemptEncryption` is `false`. There is no Face ID or Reminders prompt, no push entitlement and no background mode. Deployment target iOS 16.4, iPhone only.
- `eas.json` has `development`, `preview` and `production` build profiles plus `submit.production`. It validates against `@expo/eas-json` 27.11.0.
- The app icons (light, dark and tinted) are 1024×1024 RGB with no alpha channel.

**Not checked from the cloud:** `docs.expo.dev` and Apple's sites can't be reached from this sandbox, and `eas-cli` needs your login. Steps marked *(from memory)* follow how EAS and App Store Connect worked in 2026. Read the screen as you go, and if it disagrees, the screen is right.

---

## 0. Decide before you start (5 minutes)

| Decision | Recommended default | Where it goes |
|---|---|---|
| Bundle ID | `dev.rding.shots`. The current `com.sunnidunni.cmhackathon.rooms` is in a teammate's namespace. It can't be changed after the first upload. | `app.json` → `expo.ios.bundleIdentifier` |
| Expo slug | `shots` (now `cmhackathon`). Change it before `eas init`, because the slug names the EAS project. | `app.json` → `expo.slug` |
| App name on the Home Screen | `Shots` (already set) | `app.json` → `expo.name` |
| Store name | App Store names are unique across the store, and "Shots" is probably taken. Have a second choice ready, like "Shots: screenshot keeper". The Home Screen name can stay "Shots". | App Store Connect only |
| AI disclosure | See §6. Apple's rules on sending personal data to a third-party AI may need the provider named in the app. HANDOFF rule 9 says not to name it. Only you can settle this, and only for external testers. | — |

Leave `expo.scheme` (`cmhackathon`) alone unless you also update the Siri Shortcut steps and any saved links. Changing it is safe, but it's a separate change.

## 1. Accounts (20 minutes, plus Apple's approval wait)

1. Enroll in the Apple Developer Program as an individual at developer.apple.com/programs ($99 a year). **Worked when** developer.apple.com/account shows "Apple Developer Program" with a renewal date. Approval can take up to 48 hours.
2. Create a free Expo account at expo.dev, if you don't have one already.
3. Turn on two-factor authentication for your Apple ID, which Apple requires. EAS signs in with it in step 3.

## 2. Repo changes (10 minutes, one commit)

On a branch (not `main`):
```bash
# the bundle ID and slug from §0
node -e 'const f="app.json",j=require("./"+f);j.expo.ios.bundleIdentifier="dev.rding.shots";j.expo.slug="shots";require("fs").writeFileSync(f,JSON.stringify(j,null,2)+"\n")'
npm ci
npm run typecheck && npx expo lint --max-warnings 0 && npm test
npx expo export -p ios --output-dir /tmp/ios-check   # worked when it prints "Exported"
npx expo-doctor        # worked when all checks pass; 3 of its 20 checks need exp.host, so they couldn't run from the cloud
```

`eas.json` → `build.production` sends the live backend (`EXPO_PUBLIC_CONVEX_URL`) and nothing else. Never add `EXPO_PUBLIC_DEV_TOOLS` to it: that switches on sample data and the developer panel (`src/lib/dev-flags.ts`).

## 3. Link the project to EAS (5 minutes)

```bash
npx eas-cli@latest login
npx eas-cli@latest init
```
**Worked when** `app.json` gains `expo.extra.eas.projectId` and `expo.owner`. The repo also has `app.config.js`, so `eas init` may say it can't write a dynamic config *(from memory)*. If it does, copy the `projectId` it prints into `app.json` under `expo.extra.eas.projectId` yourself. `app.config.js` already spreads `app.json` in, so nothing else changes.

Commit `app.json`.

## 4. First build (about 20 minutes, in the cloud)

```bash
npx eas-cli@latest build -p ios --profile production
```
- When it asks to log in to your Apple account, say yes. Let EAS create the distribution certificate and the provisioning profile *(from memory: "Generate a new Apple Distribution Certificate?" → Y, "Generate a new Apple Provisioning Profile?" → Y)*.
- The build number comes from EAS (`appVersionSource: "remote"` with `autoIncrement`), so don't edit `ios.buildNumber`. The marketing version is `expo.version` (`1.0.0`). Raise it yourself for each App Store release. TestFlight builds can keep it.
- **Worked when** the build page on expo.dev shows "Finished" and offers an `.ipa`.
- *(From memory)* The Free EAS plan includes a limited number of iOS builds a month in a low-priority queue. Check the current numbers on expo.dev/pricing before you spend builds on experiments.

## 5. Send it to TestFlight (10 minutes, plus about 15 minutes of Apple processing)

```bash
npx eas-cli@latest submit -p ios --latest
```
- *(From memory)* With no `ascAppId` in `eas.json`, `submit` signs in with your Apple ID and creates the App Store Connect app record from the bundle ID and the name. If the name is taken it stops, so use your second choice from §0. Next time, put the numeric app ID it prints into `eas.json` → `submit.production.ios.ascAppId`, so later submits skip the prompt.
- Export compliance is already answered in the build (`ITSAppUsesNonExemptEncryption = false`), so the build shouldn't wait on "Missing Compliance".
- **Worked when** App Store Connect → your app → TestFlight lists build `1.0.0 (1)` as "Ready to Submit" or "Ready to Test". Apple emails you when processing ends. Read that email: Apple names any missing privacy-manifest reasons there (see §8).

## 6. Internal testing: you and up to 100 people on your team (no review)

1. App Store Connect → Users and Access: add each person by their Apple ID email. The Developer or Marketing role is enough.
2. TestFlight → Internal Testing → create a group (for example "Friends") → add those users → add the build.
3. Each tester installs **TestFlight** from the App Store, accepts the email invite and taps Install.
4. **Worked when** Shots opens on your iPhone, asks for Screenshots access, and reads a screenshot you just took (see "Real-phone check" below).

## 7. External testing: friends who aren't on your team (needs Beta App Review)

Up to 10,000 testers, through a public link. The first build of each version goes through a short review, usually about a day.

TestFlight → External Testing → new group → add the build → fill in **Test Information**:

- **Beta App Description** (testers see this):
  > Shots is in beta. It reads your screenshots, files each one into a room (dates, chats, money, ideas) and brings back the few that matter today, like an event or a bill that's due. Allow Photos access (or Limit Access and pick screenshots yourself). Shots reads only your Screenshots album. After you take a screenshot, open Shots and it reads the new one. Screenshots go to our server and an AI model to be read. We don't sell your data. Delete everything anytime in Settings.
- **What to Test**:
  > Take a screenshot of something with a date on it (an event, a bill, a message with a time), then open Shots. Does it show up on Today? Then try the Ask tab and ask about it. Tell us what confused you.
- **Feedback email:** yours.
- **Sign-in required:** No. Shots makes an anonymous account the first time it opens, so reviewers need no login.
- **Review notes** (for Apple):
  > No account or sign-in. On first open, iOS asks for Photos access (Allow Full Access or Limit Access). Shots reads only the Screenshots album. The test device probably has no screenshots, so take one of any screen with a date on it, for example a calendar or an email (on Face ID iPhones, press the side button and volume up), then come back to Shots. It reads new screenshots each time it opens or comes to the front, files each in a room and shows it on Today if something is due. Ask (bottom tab) answers questions about your screenshots and shows the source screenshot. Shots never sends anything itself: a reply or email opens in Messages or Mail with a draft for the user to send, and a Calendar event is added only after a confirm tap. Settings → Delete everything removes the user's screenshots, readings, reminders and questions from our server.
- **Privacy policy URL:** `https://www.rding.dev/shots/privacy`. The route exists in the web build (`src/app/privacy.web.tsx`). Open the link once to confirm it loads.

Then turn on **Public Link** for the group and share it. **Worked when** a friend with no developer account installs from the link.

### Before you submit for external review, settle these

- **AI disclosure (your call).** Since late 2025, App Review Guideline 5.1.2(i) *(from memory, check the current text)* asks apps to say clearly where personal data goes when it's shared with a third-party AI, and to get permission first. Shots already says "Screenshots are sent to our server and an AI model to be read" in the Photos prompt (`app.json`), on the screen just before that prompt (`src/app/priming.tsx`), in Settings and on the privacy screen, and no screenshot is read before Photos access is given. HANDOFF rule 9 forbids naming the provider. Recommended: submit as is, and if review asks for the name, add one line to the privacy screen. That changes rule 9, so it's your decision.
- **Payments.** On iPhone, the Upgrade row now shows only while Whop checkout is configured on the backend (`src/app/settings.tsx`, `api.plan.upgradeAvailable`). It isn't configured, so iPhone users never see it. If you ever turn Whop on, hide that row on iOS first: an outside checkout for a digital feature breaks Guideline 3.1.1.
- **Account deletion.** Settings → Delete everything deletes every screenshot, reading, reminder and question on the server (`convex/shots.ts` `startDeleteEverything`, tested in `convex/delete.test.ts`). The anonymous account row stays: `SHOTS_ANON_ERASE_ACCOUNT=1` erases whole accounts only in the 30-day sweep (`convex/retention.ts`), not when someone taps Delete everything. There's no sign-up, so Apple's account-deletion rule probably doesn't apply *(from memory)*. If review says it does, make Delete everything pass `eraseAccount: true` to `startDeleteEverything` (`convex/shots.ts`). That's a backend change. It also deletes the sign-in records the phone is using, so check that the app then starts a fresh anonymous account and doesn't get stuck signed out.

## 8. App Privacy answers (App Store Connect → App Privacy)

Needed before the App Store, and asked for during external TestFlight setup *(from memory)*. Answers that match the code:

| Data type | Collected? | Linked to the person? | Used for tracking? | Purpose |
|---|---|---|---|---|
| Photos or Videos (the screenshots Shots reads) | Yes | Yes (their anonymous account) | No | App Functionality |
| Other User Content (Ask questions, edited drafts) | Yes | Yes | No | App Functionality |
| User ID (the anonymous account ID) | Yes | Yes | No | App Functionality |
| Everything else (contacts, location, analytics, diagnostics, purchases) | No | | | |

No analytics or crash-reporting SDK is in `package.json`. Calendar events are written to the phone's own calendar, not collected.

**Privacy manifest:** the app sets no `ios.privacyManifests`. Expo and React Native pods ship their own. If Apple's processing email (§5) lists a missing "required reason API", add exactly what it names under `expo.ios.privacyManifests.NSPrivacyAccessedAPITypes` in `app.json` and build again.

## 9. Real-phone check (15 minutes, on your iPhone, from TestFlight)

1. First open: Welcome, then the Photos prompt shows the Screenshots-only text. Choose "Allow Full Access" or pick screenshots.
2. Take a screenshot of an email or event with a date, then open Shots. **Expect** it to be read within seconds and to appear in a room, and on Today if it's due soon.
3. Ask: "when is …" about that screenshot. **Expect** an answer with the screenshot attached.
4. Tap Remind or Add to Calendar. **Expect** the Calendar prompt with "Shots adds an event to your calendar only after you confirm it.", then a confirm step, then the event in Calendar.
5. Settings: no Upgrade row. "Ask with Siri" shows your key and the steps. Then open "Ask with Siri" and "What happens to your screenshots". **Expect** a × Close button top right on each, and no second back arrow beside it. Both open as their own modal on top of the Settings sheet.
5b. Sign out of Mail (or use a phone with no Mail account), open a drafted email and tap "Open in Mail". **Expect** your default mail app (for example Gmail) to open with the draft. With no mail app at all, expect "This iPhone has no app set up to open the draft."
6. Settings → Delete everything → confirm. **Expect** Today and Rooms to empty within a moment and "Read new screenshots automatically" to be off. Settings shows "Deleting everything now." (the privacy screen shows the same line).
7. Dark mode and Larger Text (Settings → Accessibility → Display & Text Size): nothing clipped on Today, Rooms, Ask or the screenshot page.
8. Write anything odd in `docs/DECISIONS.md` under "For Ryan to review".

## 10. Every later build

```bash
git pull && npm ci && npm run typecheck && npx expo export -p ios --output-dir /tmp/ios-check
npx eas-cli@latest build -p ios --profile production --auto-submit
```
Internal testers get it as soon as processing ends. External groups need a short review only when `expo.version` changes. Each TestFlight build expires after 90 days.

For changes that are only JavaScript, `eas update` can ship over the air without a new build. It needs `expo-updates`, which isn't installed. That's a separate decision; add it with `npx expo install expo-updates` only when you want it.
