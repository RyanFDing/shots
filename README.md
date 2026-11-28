# Shots

**Shots reads your screenshots, files them into four rooms, and brings back the few that matter today.** Ask it a question and the answer comes with the screenshot it came from. It drafts the reply, email or calendar event, and nothing goes out until you tap.

**Open it: https://www.rding.dev/shots/** — works in any phone or desktop browser. No app to install, no sign-up. Try it on sample screenshots first.

Built in one day at the YC Consumer Mobile Hackathon (San Francisco, 2026-11-15) by Ryan Ding, Derek Sun and Bradley Tsou, then finished afterwards so friends can actually use it. Earlier names you will still see in the code: Psst, cmhackathon.

## Use it (30 seconds)

1. Open **https://www.rding.dev/shots/** on your phone.
2. Tap **See it work** to look around with sample screenshots, or **Use my own screenshots**.
3. Tap **Choose screenshots**. In the picker, Screenshots is under **Albums** or **Collections**. Pick about 5 you saved for a reason; ones with a date work best (a bill, a sign-up, a ticket for this week). Up to 150 to start, then 20 a day.
4. Wait a little while the keepers read them. Then check **Today**, browse **Rooms**, or **Ask**. Shots doesn't send notifications on the web: **Add to Calendar** puts a date in your own calendar, with an alert.
5. iPhone: make your private link first (the card on Today, or **Settings → Open Shots on another device**), then add Shots to your Home Screen (**Share → Add to Home Screen**) and paste the link there. A Home Screen app may keep its own storage, separate from Safari.

To keep your library when you switch phones or clear your browser: **Settings → Open Shots on another device → Make a link**, and treat that link like a password.

Android: after adding Shots to your Home Screen, **Share → Shots** from your gallery works too. iPhone users can also send screenshots with an Apple Shortcut: [docs/SHORTCUT.md](docs/SHORTCUT.md).

What happens to your screenshots: screenshots go to our server and an AI model to be read. We don't sell your data. Delete everything anytime (Settings).

## The four keepers

| Room | Keeper | Looks after |
|---|---|---|
| Deadlines | Tock | sign-ups, due dates, tickets, appointments |
| Chats | Murmur | messages you meant to answer |
| Money | Penny Pocket | bills, receipts, refunds (Shots never pays or moves money) |
| Ideas | Mote | recipes, places, quotes, someday things |

## Run your own copy for free

You need Node 20+, a GitHub account, a free [Convex](https://www.convex.dev) account, and one key for an OpenAI-compatible model API (OpenAI, Azure OpenAI, or any provider with the Responses API).

```sh
# 1. Fork this repo on GitHub, then:
git clone https://github.com/<you>/shots && cd shots
npm ci

# 2. Create a Convex project and push the backend (opens a browser to log in the first time)
npx convex dev --once --configure new
npx convex deploy -y

# 3. Sign-in keys for the production deployment. Use the address your site will live at.
npx @convex-dev/auth --prod --web-server-url https://<you>.github.io/shots

# 4. The model key (and, if it isn't OpenAI itself, its OpenAI-compatible base URL)
npx convex env set --prod OPENAI_API_KEY -- <your key>
npx convex env set --prod OPENAI_BASE_URL -- https://<resource>.openai.azure.com/openai/v1   # optional
npx convex env set --prod OPENAI_VISION_MODEL -- <model name>                               # optional
```

Then pick a host:

- **GitHub Pages:** in your fork, Settings → Pages → Source: **GitHub Actions**. Settings → Secrets and variables → Actions: add the secret `CONVEX_DEPLOY_KEY` (Convex dashboard → your project → Settings → Deploy key, production) and the variable `EXPO_PUBLIC_CONVEX_URL` (your `https://<name>.convex.cloud` address). Every push to `finish` deploys the backend and the site (`.github/workflows/web.yml`). Without the variable the site runs in sample mode only, which is a fine first step. Link previews (og:image) use `https://www.rding.dev` unless the build sets `SHOTS_SITE_ORIGIN` to your site's origin (see "Needs Ryan" in `docs/DECISIONS.md` for the one-line workflow change).
- **Vercel:** import the repo; `vercel.json` already sets the build (`npm run build:web`) and output (`dist`). Add `EXPO_PUBLIC_CONVEX_URL` as an environment variable.

Limits you can change with `npx convex env set --prod NAME -- value`: `SHOTS_FIRST_IMPORT_CAP` (150), `SHOTS_DAILY_CAP` (20), `SHOTS_GLOBAL_DAILY_CAP` (1000 reads a day for everyone), `SHOTS_DAILY_QUESTIONS` (50), `SHOTS_GLOBAL_DAILY_QUESTIONS` (2000), `SHOTS_GLOBAL_DAILY_ALBUM_SORTS` (100). What it costs: [docs/COSTS.md](docs/COSTS.md).

Build the site locally:

```sh
npm run build:web                       # static site in dist/, served from /
EXPO_BASE_URL=/shots npm run build:web  # the same, served from /shots
```

## The iPhone app

The same code still builds the native iPhone app (Expo SDK 58), which reads the Screenshots album directly and sends local reminders. It installs from a Mac with Xcode and a free Apple ID (7-day signing): see [docs/DEVELOPING.md](docs/DEVELOPING.md), "Running on a device". A $99/year Apple developer account would put it on TestFlight.

## Working on it

- [docs/DEVELOPING.md](docs/DEVELOPING.md): layout, commands, build flags, backend environment variables.
- [docs/SPEC.md](docs/SPEC.md): what the web version is and why, as a decision record. [docs/DECISIONS.md](docs/DECISIONS.md): defaults taken and what still needs Ryan.
- [docs/AUDIT.md](docs/AUDIT.md), [docs/SECURITY.md](docs/SECURITY.md), [docs/COSTS.md](docs/COSTS.md).

```sh
npm test               # vitest: backend (convex-test) and app logic
npm run typecheck
npx expo lint --max-warnings 0
```

## The story

At the hackathon Shots was one of three screenshot apps. It was a hard build (108 merged PRs and 474 tests in a day), but it shipped as an iPhone app that only installed from a Mac, so there was no live link anyone could open. This branch is what it took to make it something friends can use from a link: a web build of the same code, a sample mode for a first look, screenshots chosen by hand instead of a Photos permission, caps so one person can't run up the bill, and a way back to your library without an account.
