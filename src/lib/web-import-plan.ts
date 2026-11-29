// Pure decisions for choosing screenshots on the web. No browser or React Native imports, so it runs under vitest.

export const MAX_SIDE = 1280;
export const TARGET_BYTES = 150_000;

// The size to draw an image at so its long side is at most MAX_SIDE. Never scales up.
export function fitWithin(width: number, height: number, max = MAX_SIDE): { width: number; height: number } {
  const long = Math.max(width, height);
  if (long <= max || long === 0) return { width, height };
  const scale = max / long;
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

// The qualities to try, best first, until a file comes in under TARGET_BYTES. The last one is kept regardless.
export const QUALITIES = [0.82, 0.7, 0.58, 0.46] as const;

// dateUnknown: the browser's lastModified was no more than UNKNOWN_DATE_MS before the pick, so it is the moment of
// picking (iPhone Safari's photo picker), not when the screenshot was taken.
export type Picked = { key: string; modified: number; dateUnknown?: boolean };

export const UNKNOWN_DATE_MS = 2 * 60 * 1000;

// The date to keep for a picked file. A lastModified that is missing or within 2 minutes of pick time is not trusted:
// use the pick time and say the date is unknown.
export function pickedDate(lastModified: number, now: number): { modified: number; dateUnknown: boolean } {
  if (!lastModified || lastModified >= now - UNKNOWN_DATE_MS) return { modified: now, dateUnknown: true };
  return { modified: lastModified, dateUnknown: false };
}

// Which picked files to bring in: drop duplicates within the pick, then keep the newest that fit the allowance.
// remaining null means no cap. Returns the kept ones newest first, and how many were left out by the cap.
export function planPicked<T extends Picked>(picked: readonly T[], remaining: number | null): { keep: T[]; leftOut: number } {
  const seen = new Set<string>();
  const unique: T[] = [];
  for (const p of picked) {
    if (seen.has(p.key)) continue;
    seen.add(p.key);
    unique.push(p);
  }
  unique.sort((a, b) => b.modified - a.modified);
  if (remaining === null) return { keep: unique, leftOut: 0 };
  const room = Math.max(0, remaining);
  return { keep: unique.slice(0, room), leftOut: Math.max(0, unique.length - room) };
}

export const assetIdFor = (sha256Hex: string) => `web:${sha256Hex}`;

export function hex(bytes: ArrayBuffer): string {
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}

// "9:14 AM tomorrow" style, for "You can add more after …". now and at are ms timestamps.
export function whenLabel(at: number, now: number, locale?: string): string {
  const time = new Date(at).toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" });
  const day = (t: number) => new Date(t).toDateString();
  if (day(at) === day(now)) return `${time} today`;
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1); // the next calendar day, not now + 24 h (a daylight-saving day has 23 or 25 hours)
  if (day(at) === tomorrow.toDateString()) return `${time} tomorrow`;
  return `${new Date(at).toLocaleDateString(locale, { weekday: "short", month: "short", day: "numeric" })}, ${time}`;
}
