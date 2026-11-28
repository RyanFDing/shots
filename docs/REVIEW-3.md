# REVIEW-3: real-mode web journey, read through (2026-11-28)

Scope: a real first-time person on the web with a reachable Convex backend: welcome → bring → import → extraction → Today
→ calendar / done / Move / Ask / recovery link / Settings → next-day return and retention. No backend could be run, so
this is a code read of client and server. `npm run typecheck` passes; `npm test` passes (82 files, 688 tests).

## What holds up

- **Account only when screenshots are chosen.** `AnonymousSession` (src/app/_layout.tsx:47-54) defers sign-in while
  `importStarted` is false. `bringIn()` (src/app/bring.web.tsx:207-214) queues the picks, marks started, and only then does
  the effect at _layout.tsx:63-71 call `signIn("anonymous")`. `/recover` signs in with the recovery provider instead. One
  sign-in at a time is enforced by `signingIn`.
- **No query before auth.** bring (`isAuthenticated ? {} : "skip"`), import (`live`), settings (`RealSettings` only when
  authenticated) and the upload queue (`await whenAuthReady()` in src/lib/sync.web.ts:176) all wait. Library routes are
  redirected or held on "Getting things ready…" until the session exists.
- **Session persistence.** 10-year session and inactivity limits (convex/auth.ts:31); token in localStorage through
  `secureStorage` → kv.web.ts.
- **lastOpenedAt and retention.** `AppLifecycle` calls `today.appOpened` on mount and on every return to a visible tab
  (src/lib/lifecycle.tsx:164-173). `retention.lastTouched` takes the latest of lastOpenedAt, the newest screenshot, the newest
  question and the newest session, and `startErase` checks again before deleting. An active user is never touched.
- **The Ask caps show.** Over the per-person or global cap, `answerQuestion` returns `TOO_MANY_QUESTIONS` as the answer, and
  `NoMatch` prints it (convex/ask.ts:30-33, src/components/ask/AnswerBlock.tsx:207).
- **`clock` in shot/[id].tsx.** `undefined` falls through to the default `new Date()` in `defaultReminder` and
  `daysFromToday`, so real mode uses the real clock. The problem in that block is which date it picks (M4), not `clock`.
- **Real-mode drafts** (src/lib/act/detect.ts) all say "Shots can't send it yet" / "Nothing was sent". The web remind sheet
  never calls the reminder mutation, so Today can't claim a reminder was sent.

## High

### H1. The global daily cap is never explained to a new person; they see "Usually a few seconds" until UTC midnight
- Where: src/app/bring.web.tsx:137 and :267 (`globalPaused` comes from `importInfo`, which is skipped before an account
  exists), src/app/import.tsx:131-135, src/components/today/States.tsx:32-36, src/app/(tabs)/today.tsx:217-221.
- Scenario: the deployment has started 1,000 reads today. A friend opens the link and picks 5. Bring shows no notice because
  they have no account yet. The uploads succeed, and `extract.kick` leaves the rows `uploaded` until after UTC midnight
  (convex/extract.ts:95-109). Import says "Reading your screenshots. 0 of 5 read." indefinitely. "Skip to Today" says
  "Reading 5 new screenshots. Usually a few seconds." until the next UTC day. Nothing on the page is true or actionable.
- Fix: return `globalPaused` (and `resetsAt = nextUtcMidnight`) from `sync.progress` and `today.get` (or have import and Today
  query `importInfo`, both run after auth). When paused and `pending > 0`, show "Shots has read all it can for today. Yours
  are saved and will be read after {time}." On bring before an account exists, read the pause from a public, unauthenticated
  query (e.g. `sync.globalStatus`), so the person is warned before choosing.

### H2. On the web, one screenshot can't be deleted, and "Delete from Shots" is a dead button
- Where: src/app/(tabs)/today.tsx:162-180 (`confirmRemove` and `menu` use `Alert.alert`, which react-native-web implements as
  an empty function: node_modules/react-native-web/dist/exports/Alert/index.js), :258 (the RememberCard's "Delete from Shots"),
  :236-237 (the comment says the shot page can remove; src/app/shot/[id].tsx has no remove at all). `api.shots.remove` is
  used only in today.tsx.
- Scenario: someone uploads a screenshot by mistake (a bank page, someone else's chat). "Wrong? Fix it" opens the shot page,
  which offers Move, Albums, Share and Mark as done, but no Remove. A "Remember this?" card appears on day 1 for any Ideas
  screenshot whose file is more than 2 days old (desktop files keep their real `lastModified`). Its "Delete from Shots" does
  nothing. The only way out is "Delete everything", which contradicts the privacy promise of per-item control.
- Fix: add "Remove from Shots" to shot/[id].tsx, confirmed with `window.confirm` on web (as settings.web.tsx:90 and
  recover.web.tsx:39 already do) or with an inline two-step confirm like PrivacyLines. Make `confirmRemove` web-aware
  (`Platform.OS === "web" ? window.confirm(...) : Alert.alert(...)`). Grep for the other `Alert.alert` calls reachable on web.

### H3. The calendar event goes in at the reminder time under the thing's own name, so the calendar shows the wrong time
- Where: src/app/remind/[id].web.tsx:35-42 (event start = `plan.dueAt`, title = `safeEventTitle(shot.title)`, notes are only
  the link), src/components/remind/plan.ts:64-68 → convex/lib/time.ts:67-76 (`computeDueAt`: 9:00 the day before, an hour
  before, or now + 1 minute).
- Scenario: "Dentist appointment, Mon Nov 30 10:00". Calendar app or Google Calendar creates a 15-minute event titled
  "Dentist appointment" on **Sun Nov 29 at 9:00 AM**. At 3 PM, a sign-up that closes tomorrow becomes an event titled
  "Pottery night sign-up" at **3:01 PM today**. Weeks later the person's own calendar says the appointment is a day early,
  and nothing in the event says when it really is.
- Fix (either):
  - Put the event at the real date and time (all-day when the reading has no time) and use the reminder as the alarm in the
    .ics (`TRIGGER:-PT…M` / `-P1D`).
  - Keep the reminder-time event but title it "Reminder: {title}, {Mon Nov 30, 10:00 AM}" and put the real date first in
    DESCRIPTION/details. This is the only option for Google's template link, which can't set an alarm.
  Add a unit test that the event text contains the real date.

### H4. iPhone: "Add to Home Screen … from now on" leads the person into an empty, second library
- Where: src/components/today/WayBack.web.tsx:50-58 ("so Safari keeps your screenshots here", step 3 "Open Shots from your
  Home Screen from now on"), src/app/index.web.tsx:14 and src/app/bring.web.tsx:264 (standalone with no library goes to "You're
  set. Pick 5 screenshots"). docs/DECISIONS.md:19 and docs/PSYCH-RESEARCH.md:27 already record that a Home Screen app may not
  share storage with Safari (F1).
- Scenario: the session and `psst.importStarted` live in Safari's localStorage. The Home Screen app starts with its own empty
  storage (very likely on current iOS; confirm on a device). The person follows the card, opens the icon, and lands on "You're
  set. Pick 5 screenshots". Picking creates a **new** anonymous account. The first library sits unreachable in Safari and is
  swept after 30 days. Nothing ever points them to the recovery link.
- Fix: in the iPhone card, make the private link first ("Make my link", copied to the clipboard), then give the Home Screen
  steps, then "Open the icon and paste your link". In standalone with no library, bring.web.tsx should show a prominent
  "Already started in Safari? Paste your link" that goes to /recover, ahead of the picker. Verify on an iPhone and record the
  result in docs/DECISIONS.md.

## Medium

### M1. Failed reads are counted as "filed"
- Where: src/app/keepers-card.tsx:32 and :61 (`total = progress.total`, which includes `failed`, then "`total - unsorted`
  filed"), src/app/import.tsx:66 and :131 (done when `pending === 0`, so failed reads count as "in"), import.tsx:159-160 and
  src/app/room/[key].tsx:110 (Unsorted is described as "couldn't be read", but Unsorted holds screenshots that *were* read; the
  failed ones are in no room).
- Scenario: OpenAI returns a 500 or `insufficient_quota` for 2 of 5. Import says "5 screenshots in. Meet your keepers." The
  card says "5 screenshots brought in · 5 filed" while the keeper counts add up to 3. The only mention of the 2 is a caption at
  the bottom of Today.
- Fix: `filed = ready - unsorted`; show "{failed} couldn't be read. [Try again]" on import and the card when
  `progress.failed > 0`. Change the Unsorted copy to "didn't fit a room" (roomHeadline already says that).

### M2. A browser that once tried the sample can't open a recovery link
- Where: src/app/recover.web.tsx:53 (no `SAMPLE_MODE` handling), src/lib/sample-mode.web.ts:199 (`shots.sample` persists in
  localStorage), src/lib/convex.ts:392 (`SilentSocket` in sample mode).
- Scenario: someone tries "See it work" on their laptop, later makes a link on their phone, and opens it on the laptop. The
  page loads in sample mode, `signIn("recovery")` goes into a socket that never opens, and after 20 seconds they see "Couldn't
  reach Shots. Check your connection…". The code was already stripped from the address bar (line 25). The banner's "Use your
  own" goes to /bring, not back to the link.
- Fix: in recover.web.tsx, when `SAMPLE_MODE` is on and there is a code, clear `shots.sample` and reload to the same
  `/recover#code` before showing the page. Or have `leaveSampleMode(target)` accept a target and keep the hash.

### M3. Rooms date a screenshot by its first listed date, not its next one
- Where: convex/rooms.ts:57-59 and :72-75 (`dates.find(d => d.confident)`), used by src/components/rooms/roomGroups.ts:33-38
  and format.ts `roomLine`.
- Scenario: a flyer read as [{event starts, Dec 12}, {RSVP deadline, Dec 1}]. Today (`nextConfidentDate`) says RSVP Dec 1,
  but Deadlines files it under "Coming up · Dec 12" and the room line's "next deadline" skips it. A bill read as [{statement,
  Nov 1}, {payment due, Dec 5}] goes under Money's "Earlier".
- Fix: on the server, choose the date the way `lib/handful.nextConfidentDate` does (the soonest confident future date, else
  the latest past one) for both `date` and `dateWhat`. Add a rooms-paging test with two dates out of order.

### M4. The shot page can disable "Add to Calendar" for a date that Today offers
- Where: src/app/shot/[id].tsx:182 and :193. `primary = dates.find(defaultReminder) ?? dates[0]`, and `defaultReminder` is
  null once 9:00 the day before has passed.
- Scenario: 3 PM on Nov 28, a return window that closes Nov 29, read after an earlier Nov 28 delivery date. Today's card shows
  "Add to Calendar". Tapping into the screenshot shows a disabled "Date has passed" (or "Nothing to add" if dates[0] is a
  record).
- Fix: choose `primary` with the same `nextConfidentDate` the remind sheet uses (src/components/remind/plan.ts:51); fall back
  to dates[0] only when there is no future date. Make `calendarable` mean "the remind sheet will have a plan":
  `defaultReminder(...)` from plan.ts returns non-null.

### M5. `isRecordWhat` treats deadlines as records
- Where: src/components/rooms/format.ts:86-87.
- Scenario: model labels such as "must be completed by", "rent to be paid by", "card will be charged" (a free trial ending),
  and "auto-renews and is charged" all match `completed|paid|charged` with no "due". The shot page then shows a disabled
  "Nothing to add" / "This is a record" (shot/[id].tsx:354-375) on exactly the reminders that save money. Today still offers
  "Add to Calendar" for the same item.
- Fix: don't call it a record when the label also has `by|before|until|will|must|to be|renew|trial`, or when the date is in the
  future. Add these labels to format.test.ts. Related Low: `DEADLINE` matches "Registration opens" and "Sign-up opens"
  (they read as "due") and misses "RSVP by". Add `rsvp` and exclude `opens`.

### M6. A capped or duplicate pick still ends on "N screenshots in. Meet your keepers."
- Where: src/app/import.tsx:66 and :111 (`empty` only when the whole library is 0), src/lib/sync.web.ts:163 and :189 (a
  capped `create` returns null and counts as `skipped`, which nothing shows).
- Scenario: on day 2, someone with 18 in their library picks 5 they already brought in, or more than the server will take
  because the bring estimate was stale (a second tab, or `info` still loading at bring.web.tsx:160). Import shows "18
  screenshots in. Meet your keepers." although nothing was added.
- Fix: decide from `result`: `uploaded === 0` → "No screenshots were added" with the reason ("already in Shots" vs "that's
  all for today, more after {resetsAt}"). Have `screenshots.create` return the `capped` kind and `resetsAt` so the client
  can say it.

### M7. A retry over the 30-a-day limit does nothing, with no message
- Where: convex/extract.ts:224-240 (`retry` returns nothing when `allowRetry` fails; `retryAllFailed` stops quietly),
  src/app/(tabs)/today.tsx:263, src/app/shot/[id].tsx:209 (errors swallowed).
- Scenario: after an OpenAI outage someone has 40 failed. "Try again" re-queues 30. The remaining 10 stay "Couldn't read 10
  new screenshots. [Try again]", and tapping it changes nothing.
- Fix: return `{ queued, limited, resetsAt }` and show "That's all the retries for today. Try again after {time}."

## Low

- **L1. Section change on tab return.** src/lib/lifecycle.tsx:164-172 with convex/today.ts:33-37. `appOpened` runs on every
  return to the tab, which moves `lastOpenedAt` past every `readAt`. Opening Google Calendar in a new tab and coming back
  empties "Just in". Cards then come from the one-per-room handful pick, so a second deadline from the same room drops off
  Today and the headline changes from "filed a sign-up that closes Friday" to "found your…". Fix: on web, update
  `lastOpenedAt` only after the tab has been hidden for some minutes (or once per page load), or keep `justIn` for the day.
- **L2. Wrong saved dates on iPhone.** src/lib/web-import.ts:15. `takenAt = file.lastModified`. In iPhone Safari's photo picker
  this is likely the moment of picking (check on a device), so every screenshot reads "Saved today", the newest-first order
  and the left-out range ("Nov 28 to Nov 28") mean nothing, and `todayPhrase` relative dates count from today. Desktop files
  keep real dates, which is what lets H2's "Remember this?" card appear on day 1. Fix: if `lastModified` is within a minute of
  pick time, treat it as unknown (use the upload time and hide "Saved …").
- **L3. HEIC fails forever as a "connection" problem.** web-import.ts:7 accepts .heic, and `decode` (:20-33) throws on
  Chrome, Firefox and Windows. The pick then fails on every retry under "Couldn't bring in 1 screenshot. Check your
  connection" (import.tsx:100-101). Fix: catch decode failures per file, drop them from the queue, and say "1 couldn't be
  opened in this browser".
- **L4. Signed-out devices lose their library silently.** src/app/_layout.tsx:63-71. A device signed out by "Sign out other
  devices" (or by a retention erase) loses its session, and since `started` is true it silently signs in as a new empty
  anonymous user. Today then says "Nothing due today" with no word that this device was signed out. Fix: when a refresh
  token existed and auth drops, show "This device was signed out of that library" with Paste link / Start fresh, instead of
  auto-signing in.
- **L5. Calendar link opened in another browser.** The event's "Open in Shots" link (remind/[id].web.tsx:40) opened in a
  browser without the session redirects to the marketing Welcome (_layout.tsx:88). docs/PSYCH-AUDIT-SPEC.md:45 asks for "This
  is saved in Shots on your Home Screen / another browser". Not implemented.
- **L6. Bad id in an address.** `/shot/<bad id>` (an edited or truncated link) fails `v.id` validation and lands on
  OfflineBoundary's "Something went wrong" loop (shot/[id].tsx:99). Use `isConvexId(id) ? {...} : "skip"` and show "can't find
  that screenshot". In remind/[id].web.tsx:27-29 a non-Convex id in real mode stays on "Opening your screenshot." forever.
- **L7. Reason after Move.** shot/[id].tsx:251 shows the model's reason after a Move ("Filed in Chats · Bill with a due
  date."), because `reason` wins over `userMoved`. Prefer "Moved by you." when `userMoved`.
- **L8. Picks lost on a closed tab.** If the tab is closed between "Read 5 screenshots" and the end of the upload, the queue
  (memory only) is lost but `psst.importStarted` stays true. The next visit makes the account and shows an empty Today with
  no mention of the lost picks. Mark started only after the first `screenshots.create` succeeds, or say on the empty Today
  "Your last pick didn't finish uploading. Choose them again."
- **L9. Calendar file on iPhone.** The .ics is downloaded from a blob with `a.download` (src/lib/download.web.ts). In iPhone
  Safari this usually saves to Files rather than opening Add to Calendar, and in a Home Screen app it may do nothing. "Open
  it, then tap Add" may not match. Check on a device; if needed, serve the .ics from an HTTP action with
  `Content-Type: text/calendar` and navigate to it.

## Status (07:40 PST)

Fixed: H1–H4, M1–M7, L6, L7 (commits 8598c4a, ddeb639, b44abf0). L1–L3 and L8 are in progress. L4, L5 and L9 need a device or a product call and are listed under Needs Ryan in `docs/DECISIONS.md`.
