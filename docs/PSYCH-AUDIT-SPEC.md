VERDICT: CHANGES (8)

# Psychologist audit of `docs/SPEC.md`

**Mode:** audit, 2026-11-28.

**Read:** HANDOFF, PSYCH-RESEARCH, source copy, four renders.

**The person:** Maya from the research: 24, 10:40 pm, Ryan's link in a group chat, 30 seconds of curiosity.

**Evidence labels:** measured, reported, my inference.

**Already good:** the spec acts on F1–F5. Below is what it misses.

**Not done as worded:** vault copy skipped (caller's instruction); no new web sources, so "reported" uses the research's citations.

## BLOCKER

**1. "Remind me" promises a reminder the web app can't send (rule 8).**
- **Where:** real mode on the web: the Today card, the Remind screen, shot detail and Settings.
- **What she experiences:** she taps "Remind me Thu 9:00 AM" and reads "We'll remind you once… You can turn the reminder off anytime." She closes the tab. Nothing will remind her unless she also saves the `.ics` event in Calendar, because the web has no push (D7). She misses the pottery sign-up because of Shots.
- **Evidence (reported, code):** `src/components/today/model.ts:188`, `RemindBody.tsx:82`, `ReminderViews.tsx:122`, `settings.tsx:170`, `shot/[id].tsx:278`, and the Today render. The spec rewrites keeper lines with the same promise but misses these.
- **Fix:**
  - The button reads **"Add to Calendar · Thu 9:00 AM"**.
  - The note under it reads **"Opens your calendar with this event. Your calendar does the reminding."**
  - After the tap, show **"Opened in Calendar"**. Never show "Reminder set", because Shots can't know whether she saved the event.
  - On the web, drop "turn it off anytime".
  - In sample mode, the tap shows **"Sample: no reminder was made."**
- **Test:** after the first run, ask five friends "will Shots remind you?" It passes if no one who skipped saving the event says yes.

## MAJOR

**2. Calendar events can show money or chats on the lock screen, and the link back opens an empty Shots.**
- **Where:** Slice 3, the `.ics` file and the Google Calendar link.
- **What she experiences:**
  - The event title is the screenshot's `title`, for example "Rent $1,840 to Dana" or "Jake's apology", and calendar alerts show that title on the lock screen.
  - The spec dropped the research's link back to the reading (recommendation 6, her only return trigger). Restored, it opens in Safari on iPhone, which doesn't share storage with the home-screen app.
- **Evidence:**
  - Rule 9 bans amounts and chat content on the lock screen.
  - Separate storage for Safari and home-screen apps: reported (WebKit bug 181849).
  - Alerts showing the title: my inference.
- **Fix:**
  - The title reads **"Shots: <dates[].what>"**, with digits and currency removed.
  - For Chats and Money items, use a fixed title: **"Shots: a chat to answer"** or **"Shots: a payment date"**.
  - The notes carry `…/shots/shot/<id>`. When that link opens with no session, it shows **"This is saved in Shots on your Home Screen. Open it there."** instead of Welcome.
- **Test:**
  - A unit test checks that a "$" title or a Chats item produces no digits or quotes.
  - Ryan taps an event link on one iPhone that has Shots installed.

**3. Making a new recovery link silently kills the one she saved.**
- **Where:** the "Keep a way back" card and Settings → "Open Shots on another device".
- **What she experiences:**
  1. She saves link 1 in Notes.
  2. Later, she opens Shots on her laptop, which makes link 2 and ends link 1.
  3. Safari clears her storage.
  4. Link 1 fails, and her library is gone with no explanation.
- **Evidence:** the spec's own rule ("making a new link ends the old one"). The harm is my inference.
- **Fix:**
  - Every screen that makes a link says **"Only your newest link works. Save this one; it replaces the one from Nov 28."**
  - After a recovery, show **"Your old link just stopped working. Save this new one."** with buttons **Copy** and **Text it to myself** (an `sms:` draft).
  - The page for a dead link says **"This link was replaced or already used. Open Shots where your screenshots are and make a new one."**
- **Test:** five friends walk the sequence; pass if each predicts the failure.

**4. The installed app opens on Welcome.**
- **Where:** real-mode step 1, after Add to Home Screen.
- **What she experiences:** the home-screen app has fresh storage, so she lands on "Try it with sample screenshots" again. She thinks: "Did it work? Where was I?"
- **Evidence:** separate storage (reported, F1). The spec doesn't say where the installed app lands.
- **Fix:** when the app runs standalone with no account, open Choose screenshots with **"You're set. Now choose your screenshots."** "Try the sample first" stays as a quiet link.
- **Test:** five friends take this detour. Count how many reach the picker within 20 seconds of tapping the icon.

**5. An empty first real Today has no design.**
- **Where:** real mode, the first import, then Today.
- **What she experiences:** her screenshots are mostly memes, so the handful is empty. She thinks: "It found nothing for me." This was the moment the product had to pay off.
- **Evidence:** reported (the research's survey), my inference. Research journey step 9 asked for this.
- **Fix:** when the handful is empty after an import, show:
  - the headline **"Nothing due soon in these 40."**;
  - a count line for each room, such as "Mote filed 31 ideas";
  - one Ask chip built from her newest title: **"Ask: where's '<title>'?"** This needs no model call.
- **Test:** the share of first imports that end with a tap within 2 minutes.

**6. Screenshots over the daily allowance are dropped, and she has to pick them again by hand.**
- **Where:** a return visit with 60 new screenshots, where only 20 fit.
- **What she experiences:** she reads "40 left out" and never picks them again (F2). Later, Ask misses something from those 40, and she concludes Ask doesn't work.
- **The tension:** dropping them costs Ryan nothing, and keeping them costs storage.
- **Evidence:** reported (n=55 survey); my inference.
- **Fix, within D6 (still 20 reads a day):** accept up to 150 screenshots as `uploaded`, the same way the global-cap path already does, and read 20 a day. The page says **"40 waiting. Shots reads 20 a day; the next 20 after 9:12 PM."** If Ryan rejects this for storage, the page should at least say **"Left out: 40 older ones, Nov 2 to Nov 9."**
- **Test:** the Ask hit rate on week-two questions, from a five-friend diary.

## MINOR

**7. Choose screenshots is a wall of text.**
- **What she experiences:** six kinds of text above the button; she reads none.
- **Fix:** order the page like this:
  1. the headline "We read only the screenshots you choose.";
  2. the picker path in bold, right above the button;
  3. one line about the cap;
  4. the three rule 9 facts as a small list below the button.

  After the tap, the button reads **"Opening Photos… your phone may pause."**
- **Test:** can five friends repeat the path and the cap afterwards?

**8. Leftover copy.**
- "Screenshots album" still appears in `settings.tsx`, `rooms.tsx`, `RoomsParts.tsx` and `psst/lines.json` (`murmur.priming`). On the web, it needs the "you choose" wording.
- "Shots is resting… tomorrow" is wrong in the US, because the UTC reset happens at 4 pm PST. Use **"Shots has read all it can today. Yours are saved and will be read after 4:00 PM."**, in her local time.
- The renders show a banner without "it's Sun, Nov 15 in here".
- Ask says "23 screenshots", but Rooms adds up to 24.
- **Test:** grep web-reachable files for "Screenshots album", and render the screens again.
