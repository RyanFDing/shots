# Shots

**[Open Shots → www.rding.dev/shots](https://www.rding.dev/shots/)** · works in any phone or desktop browser · no app to install, no sign-up

**Shots reads your screenshots, files them into four rooms, and brings back the few that matter today.** Ask it a question and the answer comes with the screenshot it came from. It drafts the reply, email or calendar event, and you send it yourself.

<table>
  <tr>
    <td align="center"><img src="docs/screens/welcome-phone-light.png" alt="Welcome: Shots. You saved these for a reason." width="240"></td>
    <td align="center"><img src="docs/screens/today-phone-light.png" alt="Today: Tock filed a sign-up that closes Friday, with Add to Calendar" width="240"></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screens/rooms-phone-light.png" alt="Rooms: Deadlines, Chats, Money and Ideas" width="240"></td>
    <td align="center"><img src="docs/screens/ask-answer-phone-light.png" alt="Ask: an answer with its source screenshot attached" width="240"></td>
  </tr>
</table>

<sub>Sample mode, at iPhone size. Every screen in light and dark, phone and desktop: <a href="docs/screens/">docs/screens/</a>.</sub>

Built with Expo (React Native) and Convex, with an OpenAI-compatible vision model reading each screenshot: the web app and the iPhone app come from one codebase. Built in one day at the YC Consumer Mobile Hackathon (San Francisco, 2026-11-15) by Ryan Ding, Derek Sun and Bradley Tsou, then finished so friends can use it.

## Use it (30 seconds)

**Privacy.** Screenshots go to our server and an AI model to be read. We don't sell your data. Delete everything anytime (Settings).

1. Open **https://www.rding.dev/shots/** on your phone.
2. Tap **See it work** to look around with sample screenshots.
3. Tap **Use my own screenshots**, then **Choose screenshots**. Pick about 5 you saved for a reason; ones with a date work best (a bill, a sign-up, a ticket for this week).
4. Check **Today**, browse **Rooms**, or **Ask**. To be reminded, tap **Add to Calendar**: Shots doesn't send notifications on the web.

- **iPhone:** before adding Shots to your Home Screen, read "On your phone" in the **[guide for friends](docs/FRIENDS.md)**. It also covers keeping your library on a new phone, the limits, and what each message means.
- **iPhone Shortcut:** send screenshots to Shots without opening it: [docs/SHORTCUT.md](docs/SHORTCUT.md).
- **Android:** after adding Shots to your Home Screen, **Share → Shots** works from your gallery.

## The four keepers

Each room has a keeper that looks after what lands in it.

| Room | Keeper | Looks after |
|---|---|---|
| Deadlines | Tock | sign-ups, due dates, tickets, appointments |
| Chats | Murmur | messages you meant to answer |
| Money | Penny Pocket | bills, receipts, refunds (Shots never pays or moves money) |
| Ideas | Mote | recipes, places, quotes, someday things |

## Run your own copy for free

You need Node 22.13+ or 24.3+, a GitHub account, a free [Convex](https://www.convex.dev) account, and one key for an OpenAI-compatible model API (OpenAI, Azure OpenAI, or any provider with the Responses API). Without the Convex part you still get a working sample-only site.

**1. Fork.** On GitHub, fork this repo, keep the name `shots` (the site is built for the `/shots` path), and **untick "Copy the `main` branch only"**: the app lives on the `finish` branch. In your fork, set `finish` as the default branch (Settings → General) and turn on Actions (the Actions tab; forks start with them off).

**2. Backend.**

```sh
git clone https://github.com/<you>/shots && cd shots && git checkout finish
npm ci

# Create a Convex project (opens a browser to log in the first time) and push the backend to production.
npx convex dev --once --configure new
npx convex deploy -y

# Sign-in keys (JWT_PRIVATE_KEY, JWKS) for production. Answer yes if it asks "Ready to continue?".
npx @convex-dev/auth --prod

# The model key, the model, and (if it isn't OpenAI itself) the OpenAI-compatible base URL.
npx convex env set --prod OPENAI_API_KEY -- <your key>
npx convex env set --prod OPENAI_VISION_MODEL -- <a vision model your provider has>
npx convex env set --prod OPENAI_ASK_MODEL -- <a model your provider has>      # optional, defaults to the vision model
npx convex env set --prod OPENAI_BASE_URL -- https://<resource>.openai.azure.com/openai/v1   # optional, defaults to OpenAI
```

The default model name is `gpt-6.1-terra` (`convex/lib/openai.ts`), the name of the original deployment on Azure, so set `OPENAI_VISION_MODEL` unless your provider has a model by that name. Supermemory and Whop are optional: with no `SUPERMEMORY_API_KEY`, Ask searches the readings in Convex; with no Whop keys there is no upgrade screen.

**3. Point the app at your backend.** The committed `.env` points at the original deployment. Replace it with your production address (`npx convex deploy` prints it; it is also in the Convex dashboard):

```sh
echo "EXPO_PUBLIC_CONVEX_URL=https://<name>.convex.cloud" > .env
```

`npx convex dev` also wrote `.env.local`, which points local builds at your *dev* deployment and wins over `.env`. Delete it when you build for production.

**4. Host it.**

- **GitHub Pages:** Settings → Pages → Source: **GitHub Actions**. Settings → Secrets and variables → Actions: add the secret `CONVEX_DEPLOY_KEY` (Convex dashboard → your project → Settings → Deploy key, production) and the variable `EXPO_PUBLIC_CONVEX_URL` (your `https://<name>.convex.cloud`). Every push to `finish` then deploys the backend and the site to `https://<you>.github.io/shots/` (`.github/workflows/web.yml`; you can also run it by hand from the Actions tab). With no deploy key the backend step is skipped; with no variable the site is sample-only. If the deploy is refused for the branch, allow `finish` under Settings → Environments → `github-pages`. Link previews (og:image) point at `https://www.rding.dev` unless the build sets `SHOTS_SITE_ORIGIN`: add `SHOTS_SITE_ORIGIN: https://<you>.github.io` under `env:` in your fork's `web.yml`.
- **Vercel:** import the repo; `vercel.json` already sets the build (`npm run build:web`), the output (`dist`) and the single-page rewrite. Add `EXPO_PUBLIC_CONVEX_URL` as an environment variable. Link previews use your Vercel address on their own.

**Limits** you can change with `npx convex env set --prod NAME -- value`:

| Variable | Default | What it limits |
|---|---|---|
| `SHOTS_FIRST_IMPORT_CAP` | 150 | screenshots read on a person's first day |
| `SHOTS_DAILY_CAP` | 20 | screenshots read per person per day after that |
| `SHOTS_GLOBAL_DAILY_CAP` | 1000 | screenshots read per day for everyone together |
| `SHOTS_DAILY_QUESTIONS` | 50 | Ask questions per person per day |
| `SHOTS_GLOBAL_DAILY_QUESTIONS` | 2000 | Ask questions per day for everyone together |
| `SHOTS_GLOBAL_DAILY_ALBUM_SORTS` | 100 | album sorts per day for everyone together |
| `SHOTS_HOURLY_SIGNUPS` | 200 | new accounts per hour for everyone together |
| `SHOTS_NEWCOMER_PERCENT` | 50 | share of each everyone-together cap that accounts in their first 24 hours can use between them |
| `SHOTS_ANON_RETENTION_DAYS` | 30 | days before an unopened anonymous library is cleared |

The rest, and what each one does, is in [docs/DEVELOPING.md](docs/DEVELOPING.md). What it costs (about $0.004 to read one screenshot at list prices, and what 10 or 100 friends cost a month): [docs/COSTS.md](docs/COSTS.md).

Build the site locally:

```sh
npm run build:web                       # static site in dist/, served from /
EXPO_BASE_URL=/shots npm run build:web  # the same, served from /shots
```

## The iPhone app

The same code still builds the native iPhone app (Expo SDK 58), which reads the Screenshots album directly and sends local reminders. It installs from a Mac with Xcode and a free Apple ID (7-day signing): see [docs/DEVELOPING.md](docs/DEVELOPING.md), "Running on a device or simulator". A $99/year Apple developer account would put it on TestFlight: [docs/next/TESTFLIGHT.md](docs/next/TESTFLIGHT.md).

## Working on it

- [docs/DEVELOPING.md](docs/DEVELOPING.md): layout, commands, build flags, backend environment variables.
- [docs/SPEC.md](docs/SPEC.md): what the web version is and why, as a decision record. [docs/DECISIONS.md](docs/DECISIONS.md): decisions taken and open questions.
- [docs/AUDIT.md](docs/AUDIT.md), [docs/SECURITY.md](docs/SECURITY.md), [docs/COSTS.md](docs/COSTS.md).

```sh
npm ci && npm run web  # run it locally in the browser, against the backend named in .env
npm test               # vitest: backend (convex-test) and app logic
npm run typecheck
npx expo lint --max-warnings 0
```

Earlier names you will still see in the code: Psst, cmhackathon.

## The story

At the hackathon Shots was one of three screenshot apps. It was a hard build (108 merged pull requests in a day), but it shipped as an iPhone app that only installed from a Mac, so there was no live link anyone could open. The finished version is what it took to make it something friends can use from a link: a web build of the same code, a sample mode for a first look, screenshots chosen by hand instead of a Photos permission, caps so one person can't run up the bill, and a way back to your library without signing up.

What that took, what broke and what we'd do differently in week one: **[docs/LESSONS.md](docs/LESSONS.md)**.

## Team

[Ryan Ding](https://github.com/RyanFDing) · [Derek Sun](https://github.com/sunnidunni) · [Bradley Tsou](https://github.com/brad945)
