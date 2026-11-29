import { MONEY } from "../../convex/lib/money";
// Calendar, text and mail links built as plain strings. No platform imports, so it runs anywhere.

// allDay: start is that day's local midnight and the event is the whole day (a date with no time on it).
export type IcsEvent = { title: string; start: Date; end: Date; allDay?: boolean; location?: string; notes?: string; alarmMinutesBefore?: number };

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

// A local calendar day, "20261120", for all-day events.
const dateStamp = (d: Date) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;

// The event for a date on a screenshot: at its real time (an hour long), or all day when the reading has no time,
// with the reminder as the alert before it, so the calendar shows when the thing really is (docs/REVIEW-3.md H3).
// `when` is the reading's local "YYYY-MM-DD" or "YYYY-MM-DDTHH:MM"; dueAt is the reminder instant.
export function eventAt(when: string, dueAt: number): Pick<IcsEvent, "start" | "end" | "allDay" | "alarmMinutesBefore"> | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(when);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]) - 1, Number(m[3])];
  const allDay = m[4] === undefined;
  const start = allDay ? new Date(y, mo, d) : new Date(y, mo, d, Number(m[4]), Number(m[5]));
  // A day or time that doesn't exist ("2026-02-30", "25:00") would roll over to another date: no event instead.
  // The time is checked as numbers, not on the Date: 02:30 on a spring-forward day is a real reading the Date moves to 03:30.
  const day = new Date(y, mo, d);
  if (day.getMonth() !== mo || day.getDate() !== d || (!allDay && (Number(m[4]) > 23 || Number(m[5]) > 59))) return null;
  const end = allDay ? new Date(y, mo, d + 1) : new Date(start.getTime() + 60 * 60 * 1000);
  return { start, end, allDay, alarmMinutesBefore: Math.max(0, Math.round((start.getTime() - dueAt) / 60000)) };
}

export function buildIcs({ title, start, end, allDay, location, notes, alarmMinutesBefore }: IcsEvent): string {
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
    allDay ? `DTSTART;VALUE=DATE:${dateStamp(start)}` : `DTSTART:${utcStamp(start)}`,
    allDay ? `DTEND;VALUE=DATE:${dateStamp(end)}` : `DTEND:${utcStamp(end)}`,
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

export function googleCalendarUrl({ title, start, end, allDay, location, details }: { title: string; start: Date; end: Date; allDay?: boolean; location?: string; details?: string }): string {
  const q = new URLSearchParams({ action: "TEMPLATE", text: title, dates: allDay ? `${dateStamp(start)}/${dateStamp(end)}` : `${utcStamp(start)}/${utcStamp(end)}` });
  if (location) q.set("location", location);
  if (details) q.set("details", details);
  return "https://calendar.google.com/calendar/render?" + q.toString();
}

export const smsUrl = (to: string, body: string, iOSLike: boolean) => `sms:${to}${iOSLike ? "&" : "?"}body=${encodeURIComponent(body)}`;

export const mailtoUrl = (to: string, subject: string, body: string) => `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;



// A title that is safe on a lock screen: no money amounts, and chats become a generic line.
export function safeEventTitle(title: string, room?: string | null): string {
  if (room === "chats") return "A message to answer";
  // Capped first: the money pattern is quadratic on very long input (docs/SECURITY.md pass 2).
  const clean = title.slice(0, 200).replace(/[\uD800-\uDBFF]$/, "").replace(MONEY(), "").replace(/\s+/g, " ").trim();
  return clean || "From your screenshots";
}
