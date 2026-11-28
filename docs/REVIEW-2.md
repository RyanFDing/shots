# Second review of `finish` against `8320280`

Reviewed 2026-11-28. Scope: `git diff 8320280..HEAD -- src convex scripts public` (docs/ and PNGs ignored). This is a read-only correctness review: no source file was changed. Findings already in docs/REVIEW.md are not repeated.

`npm run typecheck` passes. `npm test` passes (81 files, 660 tests).

Result: no crashes and no React hook-rule violations. One High finding: the new "due vs coming up" logic works only on sample data. One Medium finding is a hard-rule (d) breach in calendar titles.

## High

### H1. Real rooms never get `dateWhat`, so "Coming up", records under "Earlier" and "The next deadline" work only in the sample

`convex/rooms.ts:70-78` (`shape`), used by `rooms.page` (`convex/rooms.ts:101-114`). Consumers: `src/app/room/[key].tsx:96, 106, 141`, `src/components/rooms/roomGroups.ts:39`, `src/components/rooms/format.ts:99`.

`dateWhat` was added only to `rooms.all` (`convex/rooms.ts:59`), which feeds the ungrouped All screen and does not use it. Single rooms load through `useRoomPage` → `api.rooms.page` → `shape()`, and `shape()` has no `dateWhat`. In real mode every item therefore has `dateWhat === undefined`. Then `isDeadline(undefined)` is `true` and `isRecord` is `false`.

**Failure scenario:** a real user's Deadlines room has a flight boarding in 3 days and a dinner tomorrow. Both show under "Due soon", not "Coming up". A Money receipt or refund dated today shows under "Due soon", not "Earlier". The header says "The next deadline is …" for the dinner. The sample (built from `demoRoom`, which carries `dates`) behaves correctly, so the screenshots and the tests hide the gap.

**Fix:** add `dateWhat: (r.dates ?? []).find((d) => d.confident)?.what ?? null` to `shape()`. Also add a `convex/rooms` test that checks `page` returns it.

## Medium

### M1. Calendar event titles leak amounts written in common non-US formats (rule d)

`src/lib/calendar-links.ts:69-75` (`safeEventTitle`), used for the `.ics` SUMMARY, the VALARM DESCRIPTION and the Google `text` at `src/app/remind/[id].web.tsx:41`. The event description is clean: it holds only the "Open in Shots" link.

The `MONEY` pattern only strips `$ € £ ¥` placed before the number, or the codes USD, EUR, GBP, CAD and AUD.

**Failure scenario:** a bill screenshot read as "Electricity bill 84,20 €", "Phone bill ₹1,299", "Parking fine CHF 120" or "Owe Sam 40 dollars" goes into the calendar unchanged. The alert then shows the amount on the lock screen. Some titles are only partly cleaned: "Tuition $12 500" becomes "Tuition 500", and "Rent $1.2k" becomes "Rent k". All of these were checked against the current regex.

**Fix:** when `room === "money"`, drop every token that contains a digit next to a currency sign or word (`\p{Sc}`, the ISO codes, and words such as dollars, euros, rupees). Simpler and safer: use a fixed title for the money room, as chats already does (for example "A bill to look at"). Add tests for symbols placed after the number, thin-space grouping and currency words.

### M2. A receipt or refund in Money is treated as a bill on the screenshot page

`src/app/shot/[id].tsx:176-182, 332` (and the pre-existing label at :315-316).

`isBill = category === "money" && !!primary`. `primary` falls back to `dates[0]` even when that date is past or is a record.

**Failure scenario:** open the sample "Bramble & Bean purchase" or "Cloudstep lamp refund completed", or any real receipt. The keeper says "I'll keep this one in view until it's due." On the web there is also an "Open the bill" button, and the filled button reads "Add due date to Calendar". That button then opens a sheet saying there is no upcoming date. A receipt is never due, and this contradicts the roomGroups rule that a receipt is not due.

**Fix:** set `isBill` only when `primary` is a deadline that is still ahead: `isDeadline(primary.what)`, not a record, and `daysFromToday(primary.when) >= 0`. Export `isRecord` from roomGroups or format for this. When that is false, use the plain keeper line and disable the calendar button.

### M3. Pizza: "Preview the order" actually places the (demo) order, and the screen-reader text says "Order placed" even in web sample mode

`src/components/act/PizzaOrderFlow.tsx:72, 130, 162`; `src/lib/act/scenarios/pizza.ts:29, 32`.

The button was renamed from "Place order" to "Preview the order · $41.75", but tapping it still calls `place()`. Outside SAMPLE_MODE (FIXTURES demo builds), the header then turns to "Order placed" and a delivery tracker starts. The confirm title in the scenario still asks "Place this order?". In SAMPLE_MODE the header correctly says "Sample order. Nothing was ordered or paid.", but `announceForAccessibility` at :130 always says "Order placed. … Arrives around …".

**Failure scenario:** someone taps what is labelled a preview, and Shots then says an order was placed. VoiceOver users of the public web sample are told an order was placed.

**Fix:** label the button for what the tap leads to, for example "Show the demo order", and make the `placed` header and the announcement say it is a demo. Make line 130 depend on `SAMPLE_MODE` the same way the header does. Bring the "Place this order?" title in line with the button.

## Low

- **L1. A future-dated record goes under "Earlier".** `src/components/rooms/roomGroups.ts:7-8, 39`. `d < 0 || isRecord(i) ? 3`: a record is sent to "Earlier" whatever its date. A bill whose `what` is "Amount to be paid by Dec 1" or "Renewal charged Dec 3" (both match `paid`/`charged` and lack `due`) is in the future but is labelled "Earlier", which reads as already past. This is latent until H1 is fixed. **Fix:** `d < 0 || (d === 0 && isRecord(i)) ? 3 : …`, and let a future record take the normal path (or "Coming up").
- **L2. The Rooms tile's "N due soon" disagrees with the room's "Due soon".** `src/components/rooms/filed.ts:34-43` counts every dated card within 3 days, including flights, deliveries and dinners. The room page now files those under "Coming up". The Deadlines tile can say "2 due soon" while the room shows one item or none under "Due soon". **Fix:** apply `isDeadline` (and the record check) in `dueSoon`. The cards need `date.what`, which Today items already carry.
- **L3. Moving an Unsorted item from the room fails silently.** `src/app/room/[key].tsx:142-150`. In the sample (`demo`), choosing a room and tapping "Move to Money" closes the sheet and nothing happens, with no message. In real mode a failed `move` is swallowed (`.catch(() => undefined)`). **Fix:** in the sample, show a note such as "This is a sample, so it stays put." In real mode, show "That didn't save. Try again in a moment.", as `shot/[id].tsx:359` does.
- **L4. The done screen's "Back to {room}" is a dead end on a cold link.** `src/app/shot/[id].tsx:295-300` calls `router.back()` with no fallback. The header Back now handles a cold link, but this button does nothing when the shot was opened from a calendar link or after a refresh. It also names the screenshot's room even when the person came from Today. **Fix:** `router.canGoBack() ? router.back() : router.replace("/today")`, and label it "Done" (or use the name `BackButton` works out).
- **L5. The screenshot page ignores the sample clock.** `src/app/shot/[id].tsx:168-169`. `defaultReminder(d.when)` uses the wall clock. Rooms (`room/[key].tsx:108`) and the remind sheet (`demoNow`) use Sun, Nov 15. Today is past Nov 15 2026, so every sample date counts as past on this page. iOS shows "Remind me" with no time, and the web caption drops "Reminder Thu 9:00 AM…", while the remind sheet still offers that time. **Fix:** pass `new Date(previewToday(...).now)` when `isDemo`.
- **L6. Extra blank space under the screenshot page.** `src/app/shot/[id].tsx:200`. The footer is a flex sibling below the ScrollView, not an overlay, so `paddingBottom: footerH + space.l` adds a footer-height gap after the last row. `footerH` also stays set after the footer unmounts. **Fix:** go back to `paddingBottom: space.xxl`, or make the footer absolutely positioned.
- **L7. "Due to Calendar" is cut off in the row chip.** `src/components/today/HandfulRows.tsx:12` together with `src/components/today/Buttons.tsx:32` (`maxWidth: 104`, `numberOfLines={1}`). The label is about 100 px at 13 px semibold, plus 24 px of padding, so on the web every bill row shows "Due to Ca…". **Fix:** use a shorter word ("Calendar") or raise `maxWidth` to about 132.
- **L8. Today lost the sample's "moved your reminder" line and its Undo.** `src/components/act/ActCards.tsx:76-88`. The first draft used to render `ActCard`, which showed `didOnOwn` or "Tock moved your reminder from … to …" with Undo. Now every draft is an `ActRow`, and `moved` (`:43-46`) excludes drafts still in the list, so a change Shots made on its own isn't shown until the act is opened. This is sample-only (`pages.ts:7`). **Fix:** show `reminderCopy(...).done` and Undo under the row (or as its subtitle) when the scenario has a reminder step.
- **L9. Unguarded `in` check on the room name.** `src/components/BackButton.tsx:31`. `key in ROOM_LABEL` is true for `constructor`, `toString` and other inherited names. A shot opened from `/room/constructor` (which renders as Unsorted) would set the label to a function, so the Back text would be empty. **Fix:** `Object.hasOwn(ROOM_LABEL, key)`.

## Checked, no defect found

- **BackButton.** `useRoute` and `useNavigation` work inside `headerLeft`, because both native-stack views wrap the header in `NavigationProvider`. Every hook is called unconditionally. A cold `/shot/…` or `/room/…` has no route behind it (there is no `initialRouteName`), so `canGoBack()` is false and the button goes to `/today` or `/rooms`. Without an account on the web, `/today` then redirects to `/welcome`. Room names cover Deadlines, Chats, Money, Ideas and Unsorted, with "Back" for All, Ask and anything else.
- **_layout LIBRARY_PATH.** The routes now outside both sets (`activity`, `notifications`, `keepers*`, `keeper/[id]`, `kit`, `design`, `dev`, `priming`) are `onlyWhen` dev-gated or run no queries, so dropping the catch-all redirect does not expose a query that needs a session. Unknown paths reach `+not-found`.
- **room/[key].tsx hooks.** `moving` and `move` are declared before any early return. The sample clock is used only when `demo`, and web SAMPLE_MODE does reach `demo` (offline gives `items = []` and `list = []`). Real rooms use the wall clock. The Move pill is passed only when `category === "unsorted"`.
- **remind/[id].web.tsx.** The sample/real split (`isConvexId && !SAMPLE_MODE`) is unchanged, and sample taps only set the sample note. The event description and notes hold only the Shots link. Chats get a generic title. The amount gaps are in M1.
- **Copy rules.** Act chips come from the first word of the cta: every cta starts with "Review" or "Draft", so no chip says Pay, Send or Book. Real detected drafts still say "Shots can't send it yet." `/privacy` on the web renders exactly `PRIVACY_FACTS`. "Ask a question" links to the public issues page and makes no data claim.
- **Platform splits.** Every new `WEB` branch (about, page, shot "Open the bill", `CountLine`) leaves the iOS path as it was, or only drops web-only UI. `localDay` imported from `convex/lib/time` is pure.

## Status (06:50 PST)

H1, M1–M3 and L1–L7, L9 fixed (commits 2a15d10 and the next). L8 left as is: the sample's "moved your reminder" line now shows when the act is opened, not on Today's row. It is sample-only and the critic asked for one hero on Today.
