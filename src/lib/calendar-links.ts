// Calendar, text and mail links built as plain strings. No platform imports, so it runs anywhere.

export type IcsEvent = { title: string; start: Date; end: Date; location?: string; notes?: string; alarmMinutesBefore?: number };

const pad = (n: number) => String(n).padStart(2, "0");

// 20261115T094100Z
export const utcStamp = (d: Date) =>
  `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;

const escapeText = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r\n|\r|\n/g, "\\n");

// Folds a content line at 75 octets without splitting a UTF-8 character. Continuation lines start with one space.
function fold(line: string): string {
  const enc = new TextEncoder();
  const out: string[] = [];
  let cur = "";
  let used = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    const limit = out.length === 0 ? 75 : 74;
    if (used + n > limit) {
      out.push(cur);
      cur = "";
      used = 0;
    }
    cur += ch;
    used += n;
  }
  out.push(cur);
  return out.join("\r\n ");
}

export function buildIcs({ title, start, end, location, notes, alarmMinutesBefore }: IcsEvent): string {
  const stamp = utcStamp(new Date());
  const rand = Math.random().toString(36).slice(2, 10);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Shots//Calendar hand-off//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${stamp}-${rand}@shots`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${utcStamp(start)}`,
    `DTEND:${utcStamp(end)}`,
    `SUMMARY:${escapeText(title)}`,
  ];
  if (location) lines.push(`LOCATION:${escapeText(location)}`);
  if (notes) lines.push(`DESCRIPTION:${escapeText(notes)}`);
  if (alarmMinutesBefore !== undefined) {
    lines.push("BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${escapeText(title)}`, `TRIGGER:-PT${Math.max(0, Math.round(alarmMinutesBefore))}M`, "END:VALARM");
  }
  lines.push("END:VEVENT", "END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}

export function googleCalendarUrl({ title, start, end, location, details }: { title: string; start: Date; end: Date; location?: string; details?: string }): string {
  const q = new URLSearchParams({ action: "TEMPLATE", text: title, dates: `${utcStamp(start)}/${utcStamp(end)}` });
  if (location) q.set("location", location);
  if (details) q.set("details", details);
  return "https://calendar.google.com/calendar/render?" + q.toString();
}

export const smsUrl = (to: string, body: string, iOSLike: boolean) => `sms:${to}${iOSLike ? "&" : "?"}body=${encodeURIComponent(body)}`;

export const mailtoUrl = (to: string, subject: string, body: string) => `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

const MONEY = /(?:[$€£¥]\s?\d[\d,]*(?:\.\d+)?|\b(?:USD|EUR|GBP|CAD|AUD)\s?\d[\d,]*(?:\.\d+)?|\b\d[\d,]*(?:\.\d+)?\s?(?:USD|EUR|GBP|CAD|AUD)\b)/gi;

// A title that is safe on a lock screen: no money amounts, and chats become a generic line.
export function safeEventTitle(title: string, room?: string | null): string {
  if (room === "chats") return "A message to answer";
  const clean = title.replace(MONEY, "").replace(/\s+/g, " ").trim();
  return clean || "From your screenshots";
}
