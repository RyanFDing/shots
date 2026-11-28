# PSYCH-REVIEW-THIRD (commit 5a4587d, first-time visitor on a shared link)

VERDICT: CHANGES (4)

1. src/components/BackButton.tsx:25 (MAJOR). On a screenshot opened from inside a room, the button says "Rooms" but goes back to that room (e.g. Money), not the Rooms list. The person taps expecting the list and lands somewhere else. Change: `if (before.name.startsWith("room/")) return setName("Back");` (or the room's name, e.g. "Money"). Keep "Rooms" only for the tab.
2. src/lib/act/scenarios/pizza.ts:32 and src/components/act/PizzaOrderFlow.tsx:72 (MAJOR). Button "Place order · $41.75" promises an order, against the button rule, one tap after a friendly "Draft" chip. Replace with "Review the order" (confirm.button) and the label with "Show the order again"; keep "Nothing is ordered" in the lines.
3. src/components/rooms/format.ts:106 (MINOR). "The next deadline is Friday." gives a weekday with no date. If the deadline is over 6 days away it is ambiguous, and a friend opening a link later reads the wrong day. Use `The next deadline is ${dateLabel(upcoming[0])}.` -> "The next deadline is Fri, Nov 20." (same form Money already uses).
4. src/app/shot/[id].tsx:226 (MINOR). "Money · Because it's a bill due." reads as broken grammar and "Because" is a justification the person didn't ask for. Replace with "Money · It's a bill with a due date."
Not a finding: "Draft" chip, "Coming up" label, and "I'll keep this one in view until it's due." are plain and make no send/pay claim. The Today row's bare "Already signed up" link under the calendar button (today-phone-light.png) is unclear; consider "I already signed up".
