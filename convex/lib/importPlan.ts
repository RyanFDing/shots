export const FREE_IMPORT_LIMIT = 50;

// The app only offers a free user the newest FREE_IMPORT_LIMIT screenshots on the phone, but the app can be
// modified, and every import costs a model call. So the server also counts: a free user may import this many
// in the first 24 hours after their first import. Three times the limit leaves room to delete everything and
// bring it in again. After that, SHOTS_DAILY_CAP a day. Both can be changed with Convex env vars.
export const FREE_DAILY_IMPORTS = 3 * FREE_IMPORT_LIMIT;
export const DAILY_IMPORTS = 20;
export const GLOBAL_DAILY_READS = 1000;
export const DAY_MS = 24 * 60 * 60 * 1000;

// A whole number from a Convex env var's value, or the default when it is unset or not a number of at least 0.
export function envCount(raw: string | undefined, fallback: number) {
  const n = Number(raw);
  return raw !== undefined && raw.trim() !== "" && Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
}

export const importCaps = () => ({
  first: envCount(process.env.SHOTS_FIRST_IMPORT_CAP, FREE_DAILY_IMPORTS),
  daily: envCount(process.env.SHOTS_DAILY_CAP, DAILY_IMPORTS),
});
export const globalDailyCap = () => envCount(process.env.SHOTS_GLOBAL_DAILY_CAP, GLOBAL_DAILY_READS);

// DEV_UNLIMITED_IMPORT=1 on a deployment lifts every per-person limit for everyone. For testing only.
export const importsUnlimited = (plan: "free" | "paid") => plan === "paid" || process.env.DEV_UNLIMITED_IMPORT === "1";

type Counter = { importWindowStart?: number; importCount?: number; firstImportAt?: number };

// The allowance window in force at `now`: when it began, how many it allows, and how many are used.
// A window lasts 24 hours from the first import after the last one ended. The window that begins with the
// person's first import allows caps.first; every later one allows caps.daily.
// shortcut: windows start at the first import after the last one ended, not a true rolling 24 hours; store each
// import's time if people find the reset time surprising.
function windowAt(counter: Counter, now: number, caps: { first: number; daily: number }) {
  // Someone who imported before firstImportAt existed: their current window counts as their first.
  const firstImportAt = counter.firstImportAt ?? counter.importWindowStart;
  const fresh = counter.importWindowStart === undefined || now - counter.importWindowStart >= DAY_MS;
  const start = fresh ? now : (counter.importWindowStart as number);
  const first = firstImportAt === undefined || start - firstImportAt < DAY_MS;
  return { fresh, start, firstImportAt: firstImportAt ?? now, cap: first ? caps.first : caps.daily, used: fresh ? 0 : (counter.importCount ?? 0) };
}

// Counts one more import for a free user. allowed is false once the window's allowance is used up;
// the other fields are the counter to store either way. resetsAt is when the window ends.
export function countImport(counter: Counter, now: number, caps = importCaps()) {
  const w = windowAt(counter, now, caps);
  const allowed = w.used < w.cap;
  return {
    allowed,
    resetsAt: w.start + DAY_MS,
    counter: { importWindowStart: w.start, importCount: allowed ? w.used + 1 : w.used, firstImportAt: w.firstImportAt },
  };
}

// What the app shows before an import: how many more may come in now, and when the current window ends.
// resetsAt is null when no window is running (the full allowance is there).
export function importAllowance(counter: Counter, now: number, caps = importCaps()) {
  const w = windowAt(counter, now, caps);
  return { remaining: Math.max(0, w.cap - w.used), resetsAt: w.fresh ? null : w.start + DAY_MS };
}

// The UTC day of `ms` as YYYY-MM-DD, and the instant the next one begins. The global cap counts per UTC day.
export const utcDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);
export function nextUtcMidnight(ms: number) {
  const d = new Date(ms);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1);
}
