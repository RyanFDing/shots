// Today shows at most three things to act on, all kinds together: the main card, prepared drafts ("Ready for you")
// and handful rows. Drafts come before plain rows, since they are the ones with work already done. The rest wait in
// the rooms, behind one "N more waiting in your rooms" link. Pure, so it is unit tested.
export const TODAY_MAX = 3;

export function todayBudget(counts: { hero: boolean; acts: number; rows: number }, max = TODAY_MAX) {
  let room = Math.max(0, max - (counts.hero ? 1 : 0));
  const acts = Math.min(counts.acts, room);
  room -= acts;
  const rows = Math.min(counts.rows, room);
  return { acts, rows, more: counts.acts - acts + (counts.rows - rows) };
}
