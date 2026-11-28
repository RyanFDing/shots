# QA pass 5 (relay, 2026-11-28 15:35 PST)

Sample mode at 390×844, light and dark, on the build at `ba95873`, by a fresh tester (sonnet) as a friend from a group chat and then a tired judge. No page errors; the only console errors were the not-found page's HTTP 404 and the Convex websocket (no backend reachable from the sandbox).

| # | Rank | What a person saw | Status |
|---|---|---|---|
| 1 | Major | Ask "is my flight delayed" answered with the Skyloom boarding pass, not the late NW 88 on Today. | Fixed: flight-delay questions answer with NW 88 and open its screen (`isFlightDelayQuestion`, tested). |
| 2 | Major | After finishing the EU 261 claim, Today still offered "NW 88 is running late". | Fixed: the claim's Done also completes the flight story. |
| 3 | Minor | "Not now" on NW 88 revealed a claim card saying the flight had already landed 6 h late, while the sample clock is before departure. | Fixed: the claim is reached only from the end of the NW 88 story, not as its own Today card. |
| 4 | Minor | "Saved" dates disagreed: Ask said Nov 14 for everything, Today used its own days, Rooms and the screenshot page another. | Fixed: Ask and Today use the Rooms times (`rooms/demo.ts`). |
| 5 | Minor | On a scrolled screenshot page, "‹ Deadlines" sat over the screenshot's text. | Fixed: Back sits on a paper pill on the web. |
| 6 | Minor | "How much is it?" offered right after the amount was given; "Add to Calendar … an hour before" on a coffee receipt; "do I owe Noah money" not found. | Fixed: chip dropped when the answer has the amount; no calendar offer for records in Ask; "owe" finds the rent split. |
| 7 | Minor | Deadlines room: the Nov 25 assignment is under "Due soon" while the Nov 22 concert and Nov 24 dentist are under "Coming up". | By design: concerts and appointments are dated events, not deadlines (`isDeadline`, `docs/CRITIC.md`). |
| 8 | Minor | "Report a problem" opens GitHub issues. | Already under Needs Ryan (`docs/DECISIONS.md`: a contact route that doesn't need GitHub). |
| 9 | Minor | "Use your own" → "Not now" lands on Welcome, not back in the sample. | Left: leaving the sample reloads the page so sample and real data never share one; Welcome offers "See it work" again. |
| 10 | Minor | A sample's "Remove from Shots" asked about deleting from our server, then said nothing was removed. | Fixed: a sample says so without the server dialog. |
| 11 | Minor | Tapping the screenshot right after opening its page did nothing until about 1.5 s. | Left: the zoom opens once the image has loaded. |

Checked in a browser after the fixes; typecheck, lint, 730 tests and `npm run smoke:web` pass.
