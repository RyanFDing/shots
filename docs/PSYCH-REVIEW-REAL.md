VERDICT: CHANGES (4)

Reviewed from the strings in code (no backend to render). Passed as written: bring.web global pause line, "Already started in Safari? Paste your link" (matches the WayBack card), "Your last pick didn't finish uploading", the all-failed screen, the unopenable line, the keepers-card counts, FailedLine, the iPhone "Make my link" card. No Pay/Send/Book button, no "never leaves your phone".

## 1. Calendar caption promises an alert Google Calendar will not carry (MAJOR)
src/app/remind/[id].web.tsx:64-70 with src/components/today/model.ts:186-187; src/lib/calendar-links.ts googleCalendarUrl (about line 77-80).
The .ics gets a VALARM, but googleCalendarUrl sets no alert. A person who taps "Google Calendar" reads "Reminder Thu 9:00 AM ... Your calendar does the reminding", sees an event on the real due date, and trusts a Thursday ping that Google never set. They may miss the deadline. That is the worst outcome for this screen. (my inference from the code)
Replace the web caption with:
- Calendar app: "The event is on the real date. Your calendar app will alert you Thu 9:00 AM, the day before it closes."
- Google Calendar note, shown after it opens (state "google"): "Google Calendar opened. Tap Save there to keep it. It will use your Google alert settings, not Thu 9:00 AM."
For money: keep "Shots never pays or moves money."

## 2. Empty screen states one reason as fact (MAJOR)
src/app/import.tsx:149-156.
"They're already in Shots." also shows when total===0 or when files weren't images. Someone whose pick was skipped reads "already in" and believes the screenshots are safe. The capped line "That's all for today. More after {time}." never says those were NOT saved, while the pause screens say "saved". People will assume they were kept.
Replace:
- Default: "Nothing new to add. Anything you chose before is already in Shots."
- Capped: "Nothing was added. Choose them again after {time}."

## 3. Two delete confirms disagree, and the shorter one omits the server (MAJOR)
src/app/(tabs)/today.tsx:165 vs src/app/shot/[id].tsx:325.
Today says "takes it out of Rooms, Ask and reminders". The shot page says "from our server" instead. Same act, two verbs (Delete / Remove), two different promises. Neither says that calendar events already added stay. A person who deletes a bill expecting the calendar alert to vanish will still get it.
Both web confirms: "Delete from Shots? This takes it out of Rooms, Ask and Today, and deletes it from our server. Calendar events you already added stay. Your original file stays where it is."
Button on the shot page: "Delete from Shots".

## 4. Native reading line is not one of the three allowed privacy lines (MINOR)
src/components/today/States.tsx:44-45 (native branch).
"Screenshots are sent to our server and an AI model to be read. You can turn this off in Settings." breaks the privacy-copy rule. The web line on 43 is correct.
Replace: "Usually a few seconds. Screenshots go to our server and an AI model to be read."

## Status (07:38 PST)

All four applied as worded (the caption is shared by Today, Ask, the screenshot page and the remind sheet).
