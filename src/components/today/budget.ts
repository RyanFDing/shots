// Today shows at most three things to act on, all kinds together: the main card, prepared drafts ("Ready for you")
// and handful rows (docs/PRO-BAR.md, order 4 and fix M2). The cap must never hide something urgent:
// 1. rows due within 48 hours always come first, soonest first;
// 2. then drafts, which have work already done;
// 3. then the other rows, soonest due first.
// If more are due soon than are shown, Today says so, in the footer that leads to them (weekLine). Rows due later this week that don't fit are named in one footer.
// Pure, so it is unit tested.
export const TODAY_MAX = 3;
const HOUR = 60 * 60 * 1000;
export const SOON_MS = 48 * HOUR;
export const WEEK_MS = 7 * 24 * HOUR;

export type BudgetRow = { due: number | null; room: string };

export function todayBudget<R extends BudgetRow>(input: { hero: BudgetRow | null; acts: number; rows: readonly R[]; now: number }, max = TODAY_MAX) {
  const { hero, rows, now } = input;
  const soon = (r: BudgetRow) => r.due !== null && r.due - now <= SOON_MS;
  const byDue = (a: R, b: R) => (a.due ?? Infinity) - (b.due ?? Infinity);
  const urgent = rows.filter(soon).sort(byDue);
  const later = rows.filter((r) => !soon(r)).sort(byDue);
  let room = Math.max(0, max - (hero ? 1 : 0));
  const shownUrgent = urgent.slice(0, room);
  room -= shownUrgent.length;
  const acts = Math.min(input.acts, room);
  room -= acts;
  const shownLater = later.slice(0, room);
  const shown = [...shownUrgent, ...shownLater];
  const hidden = rows.filter((r) => !shown.includes(r));
  // Counted against what is really shown, not against the cap: a main card pinned for the day can be less urgent than
  // the rows, and then an urgent row can be hidden with only two shown (docs/lanes/S2.md).
  const heroSoon = hero && soon(hero) ? 1 : 0;
  const dueSoon = urgent.length + heroSoon;
  const dueShown = shownUrgent.length + heroSoon;
  const thisWeek = hidden.filter((r) => r.due !== null && r.due - now <= WEEK_MS);
  return {
    rows: shown,
    acts,
    // "4 due soon. Showing the first 3." — only when the urgent ones don't all fit.
    dueSoon: dueSoon > dueShown ? dueSoon : 0,
    dueShown,
    // "2 more due this week · Money, Deadlines →" — hidden when there are none.
    week: { count: thisWeek.length, rooms: [...new Set(thisWeek.map((r) => r.room))] },
    // Drafts and undated rows that didn't fit: still reachable from the rooms.
    otherHidden: input.acts - acts + hidden.length - thisWeek.length,
  };
}

// The rows Today couldn't fit, said once, under the rows and as the way to them. Urgent ones that didn't fit come first:
// "1 more due soon · Deadlines", "2 more due soon, 1 later this week · Money, Deadlines". A line above the rows ("3 due
// soon. Showing the first 2.") read as a miscount next to a main card that isn't urgent (psychologist review, 18:30).
export function weekLine(b: { dueSoon: number; dueShown: number; week: { count: number } }) {
  const soon = b.dueSoon > 0 ? b.dueSoon - b.dueShown : 0;
  const later = b.week.count - soon;
  if (soon === 0) return `${b.week.count} more due this week`;
  return later > 0 ? `${soon} more due soon, ${later} later this week` : `${soon} more due soon`;
}
