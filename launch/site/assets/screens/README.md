Real screens of the Shots web app in sample mode, used across launch/site.

- `today-`, `rooms-`, `ask-answer-`, `act-`, `remind-phone-{light,dark}.png`, `ask-crop-{light,dark}.png` and `pizza-order-sample.png`: captured by the launch session at 390×844, device scale 2, from a local `npm run build:web` of commit `37b08a7` (EXPO_BASE_URL=/shots, no backend, served the way GitHub Pages serves it). `HANDOFF-LAUNCH.md` asks for `docs/screens/*`, but those were captured before the app session's PRO-BAR fixes (they still show "1 of 3 today", clipped tab labels and a second headline on Rooms), so the launch kit uses fresher captures of the same screens. When `docs/screens/` is refreshed, copy those in instead.
- `pizza-order-sample.png`, `flight-status-sample.jpg` and the other `*-sample.*` files show scripted sample flows (HANDOFF rule 8, D3).
- `../crops/*-body-*.png` are the same captures cut below the app's own headline, for small tiles in the deck.
