# Web push for reminders (design note, not built)

Status: proposal, 2026-11-28. HANDOFF D7 and D10 put web push in "Next". Today a web user gets "Add to Calendar" (.ics), and native reminders are local notifications (`src/lib/notifications.ts`, `src/lib/notification-plan.ts`).

## Verified from code
- `public/sw.js` has only a `fetch` handler for the Android share target. No `push` or `notificationclick` handler. It is registered in `src/lib/shared-files.web.ts` with scope `${BASE}/`.
- `scripts/web-postbuild.mjs` already writes `display: "standalone"`, which iOS needs for push.
- `convex/reminders.ts`: `set` inserts a `reminders` row and schedules `internal.reminders.fire` at `dueAt`. `fire` only marks the row `sent`. Nothing is delivered from the server; the phone schedules its own notification.
- `users.pushToken` exists in `convex/schema.ts` and nothing reads or writes it.
- The native notification text (`convex/lib/notificationText.ts`) appends an amount for money items (`tail`) and uses the screenshot title. That already conflicts with rule 9 ("never amounts or chat content"). Fix it before any push copy is shared with it.

## Options
1. **Web Push + VAPID, sent from Convex.** Free, no third party, works on iPhone Home Screen installs, Android and desktop.
2. **OneSignal/FCM wrappers.** Faster dashboard, but another account, another processor of reminder data, and a privacy claim we cannot make under rule 9.
3. **Stay on calendar hand-off.** Works everywhere, no keys, but no reminder from Shots itself.

Recommendation: option 1.

## Design
- **Table** `pushSubscriptions`: `userId`, `endpoint`, `p256dh`, `auth`, `createdAt`, `lastOkAt`; index by user and by endpoint. Additive schema change, so the deploy stays safe.
- **Client:** a "Remind me on this device" button in Settings or on the remind sheet. On tap (iOS requires a user gesture) call `Notification.requestPermission()`, then `registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey })`, then a mutation stores the subscription. The public VAPID key ships in the bundle as an `EXPO_PUBLIC_` variable.
- **Service worker:** add `push` (always call `showNotification`; iOS revokes subscriptions that receive a push without showing one) and `notificationclick` (open `${BASE}/shot/<id>`).
- **Sender:** `fire` stays a mutation and additionally schedules `internal.push.send` for that user. `send` is an action in a `"use node"` file using the `web-push` npm package, which does the VAPID signature and payload encryption. Delete the subscription on HTTP 404 or 410. Hand-rolling in the default runtime is possible only for payload-less pushes (VAPID JWT with `crypto.subtle`); not worth it.
- **Send no payload.** The worker shows a fixed line, e.g. "Psst: something is due. Want to see it?", and the tap opens Today. Nothing about the screenshot crosses the push service, so rule 9 holds by construction. This also drops the encryption code.

## Platforms
- **iPhone:** iOS 16.4 or later, only for a site added to the Home Screen and opened from that icon. Not in Safari tabs. Permission only after a tap. If the Home Screen app does not share storage with Safari (open question F1), the subscription must be made inside the installed app. Needs a device to confirm.
- **Android and desktop:** Chrome and Firefox work in the browser with no install. Needs a device.
- Notifications are per origin and scope (`/shots/` on `www.rding.dev`).

## Cost
Push services are free. A Convex action runs per reminder, so the cost is Convex function usage, small at friend scale. Current Convex pricing is not checked: `convex.dev` is blocked in this session.

## Smallest slice
Table, subscribe button, `push`/`notificationclick` handlers, one `send` action for reminders due, copy fixed as above, a unit test for the plan (which subscriptions, what text) with `convex-test`. Delivery itself cannot be tested without a device.

## Verified vs needs a device
Verified from code: everything under "Verified from code". Needs a device: permission prompt on iOS, Home Screen requirement, delivery, tap-through, stale-subscription cleanup.

## Needs Ryan
- Generate the VAPID pair (`npx web-push generate-vapid-keys`); set `VAPID_PRIVATE_KEY`, `VAPID_PUBLIC_KEY` and `VAPID_SUBJECT` (a `mailto:` he is willing to expose to push services) with `npx convex env set`; put the public key in the web build env (repo variable).
- Test on a real iPhone (Home Screen install) and an Android phone.
- Choose the fixed notification line.
