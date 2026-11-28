// Today shows at most three things to act on, all kinds together: the main card, prepared drafts ("Ready for you")
// and handful rows (docs/PRO-BAR.md, order 4 and fix M2). The cap must never hide something urgent:
// 1. rows due within 48 hours always come first, soonest first;
// 2. then drafts, which have work already done;
// 3. then the other rows, soonest due first.
// If more are due soon than fit, Today says so. Rows due later this week that don't fit are named in one footer.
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
  const dueSoon = urgent.length + (hero && soon(hero) ? 1 : 0);
  const thisWeek = hidden.filter((r) => r.due !== null && r.due - now <= WEEK_MS);
  return {
    rows: shown,
    acts,
    // "4 due soon. Showing the first 3." — only when the urgent ones don't all fit.
    dueSoon: dueSoon > max ? dueSoon : 0,
    // "2 more due this week · Money, Deadlines →" — hidden when there are none.
    week: { count: thisWeek.length, rooms: [...new Set(thisWeek.map((r) => r.room))] },
    // Drafts and undated rows that didn't fit: still reachable from the rooms.
    otherHidden: input.acts - acts + hidden.length - thisWeek.length,
  };
}
