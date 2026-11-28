// Pure decision for AppLifecycle: when the web calls today.appOpened. No browser or React Native imports.

export const AWAY_MS = 30 * 60 * 1000;
// A tab left visible for days still counts as open once a day, so retention's lastOpenedAt keeps moving.
export const STALE_MS = 12 * 60 * 60 * 1000;

// lastCall: when appOpened last ran in this page load (null: not yet). hiddenAt: when the tab was last hidden
// (null: not hidden since the last call). Returning to a tab after a short look elsewhere must not move lastOpenedAt,
// because that empties "Just in" on Today.
export function shouldCallAppOpened(now: number, lastCall: number | null, hiddenAt: number | null): boolean {
  if (lastCall === null) return true;
  if (now - lastCall >= STALE_MS) return true;
  return hiddenAt !== null && now - hiddenAt >= AWAY_MS;
}
