Real screens of the Shots web app in sample mode, used across launch/site.

- `today-`, `rooms-`, `ask-answer-`, `act-`, `remind-phone-{light,dark}.png`, `ask-crop-{light,dark}.png` and `pizza-order-sample.png`: captured by the launch session at 390×844, device scale 2, from a local `npm run build:web` of commit `fd58905` (EXPO_BASE_URL=/shots, no backend, served the way GitHub Pages serves it). `HANDOFF-LAUNCH.md` asks for `docs/screens/*`; those are now current but captured at 1x (390×844), which looks soft in the crops on a phone, so the kit uses 2x captures of the same screens from the same build. Recapture (scratchpad script `recap.js` in the launch session) whenever `docs/screens/` changes.
- `pizza-order-sample.png`, `flight-status-sample.jpg` and the other `*-sample.*` files show scripted sample flows (HANDOFF rule 8, D3).
- `../crops/*-body-*.png` are the same captures cut below the app's own headline, for small tiles in the deck.
