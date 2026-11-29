# QA pass 7 (relay, 2026-11-28 16:30 PST): desktop and keyboard

Desktop (1280×800, light and dark) and keyboard only, on the build at `d28d3f9`, by a fresh tester (sonnet). No page errors; the only console error was the Convex websocket (no backend from the sandbox). Keyboard: every main flow reachable, focus ring always visible, Escape closes menus and sheets, zoom traps and returns focus.

Fixed:
- **Major 1:** focus fell to `<body>` after pressing an Ask chip; on a keyboard-and-mouse device it now returns to the Ask field (not on touch screens, where that would open the keyboard). "Close" on Settings and "See it work" were rechecked: Settings lands on Today's heading; "See it work" reloads the page into the sample, so focus starts at the top by design.
- **Minor 5:** the zoom hint says "Double-click to zoom in" on a mouse or trackpad (double-click zooms 2.5×, checked); touch keeps "Pinch to zoom, double tap to jump in".
- **Minor 8:** the EU 261 email field starts 300px tall on the web (the web's multiline field doesn't grow), so the draft is readable before review.

Left, with reasons:
- 2 (a cold deep link in the sample goes to Welcome): by design since QA-1 (deep links without an account go to Welcome).
- 3 (Back pill over a scrolled screenshot): the pill now keeps Back readable; it floats over content like any sticky header.
- 4, 6, 7, 9, 11, 12, 13, 14: small desktop polish and sample-world wording; worth a critic pass after the real-phone checks rather than now.
- 10 (flight times): correct as written: departure 6 h late, arrival 2:40 → 8:45 PM is 6 h 5 min, which the claim states.
- 15 (faded "TYPE" on About): the credits fade in one by one; the capture caught it mid-animation.
