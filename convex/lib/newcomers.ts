import { envCount } from "./importPlan";

// docs/SECURITY.md M2: anonymous sign-in is free, so a script can make many accounts and each one gets a full
// allowance. Per-person caps can't stop that, and the global daily caps would let it use up the day for everyone.
// So accounts in their first 24 hours share one pool per deployment for each paid thing (reads, questions, album
// sorts), by default half of that thing's global cap. A sign-up script can use up the newcomers' half; people who
// joined before today keep the other half.
// shortcut: an attacker who makes accounts and waits a day gets past this (each aged account still has only its
// own small daily allowance). Closing that needs a scarce identity: a per-IP limit on sign-in, or email sign-in.
export const NEW_ACCOUNT_MS = 24 * 60 * 60 * 1000;

export const isNewAccount = (user: { _creationTime: number } | null, now: number) =>
  user !== null && now - user._creationTime < NEW_ACCOUNT_MS;

// The newcomers' pool for a global cap: SHOTS_NEWCOMER_PERCENT of it (default 50, at most 100), rounded down.
export function newcomerCap(globalCap: number) {
  const percent = Math.min(100, envCount(process.env.SHOTS_NEWCOMER_PERCENT, 50));
  return Math.floor((globalCap * percent) / 100);
}
