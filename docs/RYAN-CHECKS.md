# Ryan's 15-minute check

Everything here needs your phone, your laptop or your accounts, so the cloud sessions couldn't do it. Do it in order. Each step says what to look for and what to do if it's wrong. The full background is in `docs/DECISIONS.md` under "Needs Ryan".

## On the laptop (3 minutes)

1. **Links answer.**
   - Run `for r in "" today ask settings room/money shot/demo-01 welcome privacy; do curl -s -o /dev/null -w "/$r %{http_code}\n" https://www.rding.dev/shots/$r; done`.
   - Every line should end in `200`.
   - If one says 404, the deploy didn't include the pre-rendered pages (`scripts/web-postbuild.mjs`). Check the latest "Web (GitHub Pages)" run.
2. **Link preview.**
   - Paste `https://www.rding.dev/shots/` into iMessage or Slack.
   - You should see the image with "You saved these for a reason." and the title "Shots: what's due in your screenshots".
3. **Old uploads.** Run `npx convex run --prod screenshots:sweepUploads '{"from":0}'` once. It deletes uploaded files that no screenshot uses.
4. **Smoke test (optional).**
   - Build with `EXPO_BASE_URL=/shots npm run build:web`.
   - Serve `dist/` under `/shots`.
   - Run `npm run smoke:web -- http://localhost:4173/shots`.

## On your iPhone (10 minutes)

5. **First visit.**
   - Open the link in Safari and tap "See it work".
   - Then tap "Use your own" in the banner.
6. **Picker.**
   - Tap "Choose screenshots".
   - Is Screenshots under Albums or Collections? The page says either. Fix the line in `src/app/bring.web.tsx` if it's somewhere else.
   - Pick 5 with dates (a bill, a sign-up, a ticket for this week).
   - **Time it:** how long until Today shows a card? `docs/AUDIT.md` still has this as unmeasured. Write the number there.
7. **Reading.**
   - Do the cards match the screenshots: titles, dates, rooms?
   - This is the one real run through the model. Note anything wrong in `docs/QA-4.md`.
8. **Calendar.**
   - Tap "Add to Calendar", then "Calendar app". Does iOS offer "Add to Calendar", or does it save a file to Files?
   - If it saves to Files, the fix is in `docs/DECISIONS.md` (L9).
   - Check that the event is on the real date with an alert the day before.
9. **Ask.**
   - Tap "What's due this week?".
   - Does it list your dated screenshots, each with its screenshot?
10. **Home Screen.**
    - On Today, make your private link (the card under your result). It copies the link.
    - Then Share, then Add to Home Screen, then open the icon.
    - **Is your library there?** If not (the design expects it isn't), paste the link. It should bring the library across.
    - Record the result in `docs/DECISIONS.md` (F1).
11. **Coming back.**
    - Close everything and open Shots again tomorrow. Is the library still there in Safari and in the icon?

## Decisions only you can make

- **What to say to "can Ryan see my screenshots?"** Whoever runs the Convex deployment can open stored files from the dashboard. The app says nothing about this until you decide. Options are in `docs/PSYCH-REVIEW-ACCOUNT.md`.
- **A contact route without GitHub.** "Report a problem" and "Ask a question" open GitHub issues. Give a support address or form, but not your personal email, because the repo is public.
- **Cancelled deploys.** `.github/workflows/web.yml` cancels a running deploy when a newer push arrives, which can stop `convex deploy` part-way. Consider `cancel-in-progress: false`.
- **A signed-out device** quietly becomes a new empty library (`docs/REVIEW-3.md` L4). Should it say so instead?
- **Many anonymous accounts** can get around the per-person caps (`docs/SECURITY.md` M2). New accounts are now capped at 200 an hour for everyone (`SHOTS_HOURLY_SIGNUPS`), and the global daily caps bound the cost. Change the number if real use needs more.
- **The shared rding.dev origin.** The Shots sign-in token is readable by any other project on `www.rding.dev`. Serve Shots from its own subdomain, or add a Content-Security-Policy on a host that can set headers (`docs/DECISIONS.md`).
