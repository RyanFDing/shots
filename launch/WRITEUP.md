# Shots: submission write-up (the finished version)

The text we would have submitted with the finished product, in the order a judge reads it. Facts come from `HANDOFF.md`, `HANDOFF-LAUNCH.md` ("What we know about the day"), the hackathon README at `c8c3612`, and the app session's `docs/SPEC.md`. Lines that need `docs/COSTS.md` say so.

---

## Shots

**You screenshot it. Shots remembers it.**

Choose the screenshots you saved for later. Shots files them, finds them, and brings back the ones that matter today.

**Try it on your phone:** [rding.dev/shots](https://www.rding.dev/shots/) → *Try it with sample screenshots*. No account, no install.

### The pitch

Everyone has a camera roll full of screenshots taken "for later": the party address, the sign-up that closes Friday, the text from Mom you still owe a reply. The screenshot did its job. Then it sank.

Shots is **a to-do list you never write: pick the screenshots you saved for later, and Shots turns them into the list.** It reads each one and files it into one of four rooms, each looked after by a keeper: **Tock** (deadlines), **Murmur** (chats), **Penny Pocket** (money) and **Mote** (ideas). The home screen, **Today's handful**, shows at most three things that matter today, each with one action. **Ask** answers in one line with the source screenshot attached, so you can check it. When there's a next step, like a reply to Mom or a calendar event, Shots writes it and opens it in your own Messages, Mail or Calendar. You send it.

### What you can do in the next 60 seconds

1. Open [rding.dev/shots](https://www.rding.dev/shots/) on your phone and tap **Try it with sample screenshots**.
2. Ask: "What's the address for Lena's party?" The answer comes back with Lena's text under it.
3. On Today, tap Murmur's card about Mom's text. The reply is already written and waits for you.

### Numbers

- **1 day, 3 people**: Ryan Ding, Derek Sun, Bradley Tsou.
- **108** merged pull requests, **474** tests, about **20k** lines of TypeScript, and an original cast of **4** characters, all built on Nov 15, 2026.
- **0** real users so far. We haven't tested it on anyone's real screenshots yet. The first number we'll measure is how often it files a screenshot correctly.

### Where we are, honestly

On the day, Shots was an iPhone app that only installed from a Mac with Xcode, and our "Live app" link pointed at GitHub. The finished version is a web app anyone can open from a link and add to their home screen. It's built from the same Expo code, and the iPhone build still compiles. Sample mode works for anyone. Real mode reads your own screenshots, within caps, because every read costs us money: 150 in your first day, then 20 a day, plus a daily cap across all users. Not built yet: web push reminders, email sign-in, payments, and the native app on TestFlight.

### What is scripted

Sample mode runs on 24 made-up screenshots and says so on every screen ("Sample screenshots · it's Sun, Nov 15 in here"). Two flows in it are **scripted** to show where Shots goes next:
- **Mom's pizza text:** after the real drafted reply, Mom "answers" and an order is ready to place.
- **Flight NW 88:** a late Lisbon → San Francisco flight becomes a drafted EU261 compensation claim.

Nothing in them is ordered, paid or sent. On your own screenshots nothing is scripted. Shots never says it sent, ordered or filed something it didn't, and anything that would send waits for your tap.

### Privacy, in three lines

Your screenshots go to our server and an AI model to be read. We don't sell your data. Delete everything anytime.

### Money

Free to start, with the caps above. A paid tier would lift the daily cap. Its price is *pending `docs/COSTS.md`*, along with our cost to read and store one screenshot. We won't quote a price we haven't measured.

### What's next

- Reminders that ring: web push for home-screen installs. Today "Remind me" hands off to your calendar.
- Screenshots that arrive on their own: the native iPhone app reads the Screenshots album.
- Email sign-in. Today it's anonymous, with a private link to move to a new phone.
- Real merchants and airlines behind the same confirm tap, replacing the two scripted flows.

---

## Built with the sponsors

### Convex

Convex is the whole backend: file storage for the screenshots, the actions that send each one to a vision model and store the reading (title, text, room, dates, importance, reason), the queries behind Today and Rooms, Ask, a fair reading queue, and Convex Auth for anonymous sign-in. The finished version adds per-user and whole-deployment caps, a full-text search index so Ask works without an extra service, an upload endpoint for an iPhone Shortcut, and a one-time recovery link to open the same account on another device. The new backend pieces are covered by `convex-test` tests with a mocked model.

### Capy

Three people built Shots in a day by writing the product rules ourselves, then running AI agents in parallel on Capy to produce drafts we accepted, rejected or rewrote. An agent design lead ran about a dozen lanes: keeper art, copy and voice, motion, the native iOS spec, accessibility and dark mode. A critic agent scored every screen, and a product-psychologist agent audited every flow for trust and honesty. An agent build lead ran a ticket board of subagent engineers, one branch and one PR each.

### Revyl

Revyl built the iOS app on a cloud iPhone for our pull requests and ran a proof-of-changes check on each one, so no one had to plug in a phone to see whether a change worked. That's how 108 PRs could land in one day with cloud-iPhone build checks behind them.

---

## The team

**Ryan Ding · Derek Sun · Bradley Tsou.** The project started as *Rooms*, became *Psst*, and was renamed **Shots** an hour before the deadline.

Code: [github.com/RyanFDing/shots](https://github.com/RyanFDing/shots) · Feedback: [github.com/RyanFDing/shots/issues](https://github.com/RyanFDing/shots/issues)
