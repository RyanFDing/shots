// How many screenshots Bring in will read: everything found on the phone, capped by the plan (null = no cap).
export function bringInCount(found: number, limit: number | null): number {
  return limit === null ? found : Math.min(found, limit);
}

export function bringInHeadline(count: number): string {
  if (count === 0) return "Bring in your screenshots.";
  return count === 1 ? "Bring in your newest screenshot." : `Bring in your ${count} newest screenshots.`;
}

export function howManyLine(count: number, limit: number | null): string {
  if (count === 0) return "None found on this phone yet";
  return `All ${count} on this phone${limit === null ? "" : ` (up to ${limit})`} · about 1 minute`;
}

export type BringInResult = { uploaded: number; failed: number; skipped: number; capped?: number; resetsAt?: number };

// Nothing was added by this run, and the run had picks: each was already in Shots, over the day's allowance, or
// unopenable. A run on an empty queue (just watching progress) reports all zeros and is not "none added".
export function noneAddedBy(r: BringInResult & { unopenable?: number }): boolean {
  return r.uploaded === 0 && r.skipped + (r.capped ?? 0) + (r.unopenable ?? 0) > 0;
}

export type BringInState =
  | { kind: "working" }
  | { kind: "done" }
  | { kind: "failed"; failed: number };

export function bringInState(result: BringInResult | null, error: boolean): BringInState {
  if (error) return { kind: "failed", failed: 0 };
  if (!result) return { kind: "working" };
  if (result.failed > 0) return { kind: "failed", failed: result.failed };
  return { kind: "done" };
}

export function broughtInLine(count: number): string {
  if (count === 0) return "Looking for your screenshots.";
  return count === 1 ? "1 screenshot brought in." : `${count} screenshots brought in.`;
}

export function failedLabel(failed: number): string {
  if (failed <= 0) return "Couldn't bring in your screenshots";
  return failed === 1 ? "Couldn't bring in 1 screenshot" : `Couldn't bring in ${failed} screenshots`;
}
