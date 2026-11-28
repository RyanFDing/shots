VERDICT: CHANGES (10)

# Psychologist review: account recovery and sign-out-others

Mode: review, code only. Fixed items from the last review are not repeated.

Person: Maya, 24, phone lost, on her laptop with a link saved in Notes, afraid the library is gone.

## BLOCKER

**1. "Delete this browser's library, then open" deletes on one tap (rule 8).**
- `recover.web.tsx` footer. `open(true)` calls `removeAll` with no confirm, directly under the primary button.  Settings' "Delete everything" does confirm.
- Fix: `window.confirm("Delete this browser's library, then open the link? This removes its screenshots, reminders and answers from Shots and our server. It can't be undone.")`. Danger tone on the button.

## MAJOR

**2. The page hides what switching leaves behind; a failed delete-first reads as a network blip.**
- Body omits that the old library stays on our server, unreachable (SECURITY M7).
- Body: "This browser already has a Shots library. Opening the link switches to the library in the link. This one stays on our server and you can't reach it again, unless you made a link for it first. To remove it, use Delete this browser's library."
- If `removeAll` worked and `signIn` failed, the error says "The link still works." and never mentions the delete. Track `deleted`; then: "This browser's library was deleted. Couldn't open the link. Check your connection and try again." Other unknown errors: "The link may still work. If it keeps failing, make a new one."

**3. The page assumes the link is hers (M1, unfixed).** A friend's "try Shots" link reads the same as hers, and her screenshots go to the sender.
- Lead: "Only open a link you made yourself. It opens that library on this browser, and whoever made the link can see what you add."

**4. Sign-out-others words promise more than the code does.** The count is signed-in sessions, including a browser she cleared, not devices that "have this library open". "Stop showing" is not instant.
- Confirm: "Sign out your other devices? Your link stops working. A device that has Shots open may keep showing it for up to an hour. This device stays signed in."
- Detail: "1 other device is signed in to this library." / `${n} other devices are signed in to this library.`
- Success: "Your other devices are signed out. One that has Shots open may keep showing your screenshots for up to an hour."

**5. The link note reads as if the link expires.**
- Note: "Whoever opens this link first gets your screenshots on their device and stays signed in until you sign other devices out. Don't send it to anyone you don't trust. It is shown only now."
- Footer: replace "like a note to yourself" (synced notes leak links, H2) with "Treat it like a password."

## MINOR

**6. WayBack hides forever on "Make a link", before a link exists.** `dismiss()` runs, then Settings opens; if she backs out, no card and no link. Dismiss only on "Not now"; `status.exists` ends the card. Rename "Not now" to "Hide this" (it never returns).

**7. WayBack body is vague.** Use: "Your screenshots are tied to this browser. If it clears its data, or you switch phones, a private link is the only way back in. You can make one anytime in Settings."

**8. bring.web lines.** Paused: "Shots has read all it can for today. Screenshots you choose now will wait and be read after 4:00 PM today.". Left out: "N older ones were left out because of today's limit, from X to Y." The fallback `now + DAY_MS` is still wrong (last review 6); use `nextUtcMidnight(now)`.

**9. Recover dead ends.** Append to the used-link message: "If no device is signed in, this library can't be reopened." Change "Too many tries. Wait a minute and try again." to "Shots is busy with other links. Wait a minute and try again." (the limit is shared, L1, so it isn't her fault).

**10. import.tsx footer.** "Keep Shots open" is ambiguous on a phone: "Keep this page open until they're all uploaded. Reading carries on after."

Checked and fine: rule 9 lines, the import empty state, no guilt or nagging.

Cannot be done as worded: nothing.
