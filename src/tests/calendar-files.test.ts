import { describe, expect, it } from "vitest";
import { buildIcs, eventAt, googleCalendarUrl, mailtoUrl, safeEventTitle, smsUrl, utcStamp } from "../lib/calendar-links";

const enc = new TextEncoder();
const bytes = (s: string) => enc.encode(s).length;
const start = new Date(Date.UTC(2026, 10, 22, 20, 0, 0));
const end = new Date(Date.UTC(2026, 10, 22, 21, 0, 0));
const unfold = (ics: string) => ics.replace(/\r\n /g, "");
const lineOf = (ics: string, name: string) => unfold(ics).split("\r\n").find((l) => l.startsWith(name));

describe("buildIcs: RFC 5545 framing", () => {
  const titles = ["Plain", "A, B; C\\D\nE\r\nF\rG", "😀".repeat(40), "日本語のタイトル".repeat(12), "e\u0301".repeat(60), "👨‍👩‍👧‍👦".repeat(8), "x".repeat(500)];

  it("uses CRLF everywhere, no bare CR or LF, and ends with CRLF", () => {
    for (const title of titles) {
      const ics = buildIcs({ title, start, end, location: title, notes: title, alarmMinutesBefore: 30 });
      expect(ics.endsWith("\r\n")).toBe(true);
      expect(ics.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/);
    }
  });

  it("keeps every physical line within 75 octets, folds on whole characters, and unfolds back to the text", () => {
    for (const title of titles) {
      const ics = buildIcs({ title, start, end, location: title, notes: title });
      for (const line of ics.split("\r\n")) {
        expect(bytes(line)).toBeLessThanOrEqual(75);
        expect(line).not.toContain("\uFFFD");
      }
      // continuation lines start with exactly one space
      const physical = ics.split("\r\n");
      physical.forEach((l, i) => {
        if (i > 0 && /^\s/.test(l)) expect(l[0]).toBe(" ");
      });
      const esc = title.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r\n|\r|\n/g, "\\n");
      expect(lineOf(ics, "SUMMARY:")).toBe("SUMMARY:" + esc);
      expect(lineOf(ics, "LOCATION:")).toBe("LOCATION:" + esc);
      expect(lineOf(ics, "DESCRIPTION:")).toBe("DESCRIPTION:" + esc);
    }
  });

  it("a line of exactly 75 octets is not folded, 76 is", () => {
    const pad = 75 - "SUMMARY:".length;
    expect(buildIcs({ title: "a".repeat(pad), start, end })).not.toContain("\r\n ");
    const folded = buildIcs({ title: "a".repeat(pad + 1), start, end });
    expect(folded).toContain("\r\n a\r\n");
  });

  it("a 4-byte character that would straddle octet 75 moves whole to the next line", () => {
    const pad = 75 - "SUMMARY:".length - 2; // leaves 2 octets: an emoji (4) must not fit
    const ics = buildIcs({ title: "a".repeat(pad) + "😀", start, end });
    expect(ics).toContain("SUMMARY:" + "a".repeat(pad) + "\r\n 😀\r\n");
  });

  it("escapes backslash first so it is not double-escaped", () => {
    expect(buildIcs({ title: "\\;", start, end })).toContain("SUMMARY:\\\\\\;\r\n");
  });

  it("escapes the alarm description too", () => {
    const ics = buildIcs({ title: "a,b", start, end, alarmMinutesBefore: 5 });
    expect(unfold(ics)).toContain("BEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:a\\,b\r\nTRIGGER:-PT5M\r\nEND:VALARM");
  });

  it("omits LOCATION and DESCRIPTION when empty, and has balanced BEGIN/END", () => {
    const ics = buildIcs({ title: "x", start, end, location: "", notes: "" });
    expect(ics).not.toContain("LOCATION");
    expect(ics).not.toContain("DESCRIPTION");
    const begins = ics.match(/^BEGIN:/gm)!.length;
    expect(ics.match(/^END:/gm)!.length).toBe(begins);
    expect(ics).toContain("VERSION:2.0\r\n");
    expect(ics).toContain("PRODID:");
  });

  it("gives a different UID per call", () => {
    const uid = (s: string) => /UID:(.+)\r\n/.exec(s)![1];
    const set = new Set(Array.from({ length: 20 }, () => uid(buildIcs({ title: "x", start, end }))));
    expect(set.size).toBe(20);
  });

  it("never emits a negative or fractional alarm", () => {
    for (const [input, out] of [[-5, "0"], [-0.4, "0"], [0, "0"], [1.4, "1"], [1.5, "2"], [1440, "1440"]] as const) {
      const ics = buildIcs({ title: "x", start, end, alarmMinutesBefore: input });
      expect(ics).toContain(`TRIGGER:-PT${out}M\r\n`);
      expect(ics).not.toMatch(/TRIGGER:-PT-/);
    }
  });
});

describe("buildIcs: dates", () => {
  const day = (y: number, m: number, d: number) => new Date(y, m - 1, d);
  const allDay = (s: Date, e: Date) => buildIcs({ title: "x", start: s, end: e, allDay: true });

  it("timed events are UTC with a Z suffix and no TZID", () => {
    const ics = buildIcs({ title: "x", start, end });
    expect(ics).toMatch(/DTSTART:\d{8}T\d{6}Z\r\n/);
    expect(ics).toMatch(/DTEND:\d{8}T\d{6}Z\r\n/);
    expect(ics).not.toContain("TZID");
    expect(utcStamp(new Date(Date.UTC(2026, 0, 2, 3, 4, 5)))).toBe("20260102T030405Z");
  });

  it("all-day events use VALUE=DATE with no time part", () => {
    const ics = allDay(day(2026, 11, 20), day(2026, 11, 21));
    expect(ics).toContain("DTSTART;VALUE=DATE:20261120\r\n");
    expect(ics).toContain("DTEND;VALUE=DATE:20261121\r\n");
  });

  it("eventAt all-day rolls over month, year and leap day", () => {
    const cases: [string, string, string][] = [
      ["2026-12-31", "20261231", "20270101"],
      ["2026-11-30", "20261130", "20261201"],
      ["2026-02-28", "20260228", "20260301"],
      ["2028-02-28", "20280228", "20280229"],
      ["2028-02-29", "20280229", "20280301"],
      ["2026-01-01", "20260101", "20260102"],
    ];
    for (const [when, s, e] of cases) {
      const ev = eventAt(when, 0)!;
      const ics = buildIcs({ title: "x", ...ev });
      expect(ics).toContain(`DTSTART;VALUE=DATE:${s}\r\n`);
      expect(ics).toContain(`DTEND;VALUE=DATE:${e}\r\n`);
    }
  });

  it("all-day end is the next calendar day even across DST changes (23h and 25h days)", () => {
    // 2026-03-08 and 2026-11-01 are the US DST changes; the check holds in any time zone because it uses local dates
    for (const [when, s, e] of [["2026-03-08", "20260308", "20260309"], ["2026-11-01", "20261101", "20261102"], ["2026-03-29", "20260329", "20260330"], ["2026-10-25", "20261025", "20261026"]]) {
      const ev = eventAt(when!, 0)!;
      const ics = buildIcs({ title: "x", ...ev });
      expect(ics).toContain(`DTSTART;VALUE=DATE:${s}\r\n`);
      expect(ics).toContain(`DTEND;VALUE=DATE:${e}\r\n`);
      expect(ev.end.getDate()).not.toBe(ev.start.getDate());
    }
  });

  it("a timed event is an hour long", () => {
    const ev = eventAt("2026-12-31T23:30", 0)!;
    expect(ev.allDay).toBe(false);
    expect(ev.end.getTime() - ev.start.getTime()).toBe(3600000);
    expect(ev.end.getFullYear()).toBe(2027);
  });
});

describe("eventAt", () => {
  const due = new Date(2026, 10, 19, 9, 0).getTime();
  it("rejects garbage", () => {
    for (const g of ["", "soon", "tomorrow", "2026", "2026-11", "26-11-20", "11/20/2026", "2026/11/20", " 2026-11-20", "T10:00", "2026-1-5", "abcd-ef-gh"]) expect(eventAt(g, due), g).toBeNull();
  });
  it("accepts a bare date and a date with time", () => {
    expect(eventAt("2026-11-20", due)!.allDay).toBe(true);
    expect(eventAt("2026-11-20T00:00", due)!.allDay).toBe(false);
  });
  it("time at midnight and end of day parse as local times", () => {
    expect(eventAt("2026-11-20T00:00", due)!.start.getTime()).toBe(new Date(2026, 10, 20, 0, 0).getTime());
    expect(eventAt("2026-11-20T23:59", due)!.start.getTime()).toBe(new Date(2026, 10, 20, 23, 59).getTime());
  });
  it("alarm is the gap between start and the reminder, rounded to a minute, never negative", () => {
    expect(eventAt("2026-11-20T09:00", due)!.alarmMinutesBefore).toBe(24 * 60);
    expect(eventAt("2026-11-20T09:00", new Date(2026, 10, 20, 8, 58, 31).getTime())!.alarmMinutesBefore).toBe(1);
    // the reminder is after the event starts: no negative alarm
    expect(eventAt("2026-11-19", new Date(2026, 10, 25).getTime())!.alarmMinutesBefore).toBe(0);
    expect(eventAt("2026-11-20T09:00", new Date(2026, 10, 20, 9, 0).getTime())!.alarmMinutesBefore).toBe(0);
  });
  // Was a bug (lane S2): out-of-range parts rolled over to another date (2026-13-45 became 2027-02-14).
  it("rejects dates that do not exist", () => {
    for (const g of ["2026-13-01", "2026-00-10", "2026-02-30", "2026-11-31", "2026-11-00", "2026-11-20T25:00", "2026-11-20T10:75"]) expect(eventAt(g, due), g).toBeNull();
  });
});

describe("googleCalendarUrl", () => {
  const parse = (u: string) => new URL(u).searchParams;
  it("all-day dates are plain YYYYMMDD/YYYYMMDD with no time", () => {
    const ev = eventAt("2026-12-31", 0)!;
    const p = parse(googleCalendarUrl({ title: "x", ...ev }));
    expect(p.get("dates")).toBe("20261231/20270101");
  });
  it("timed dates are UTC stamps", () => {
    expect(parse(googleCalendarUrl({ title: "x", start, end })).get("dates")).toBe("20261122T200000Z/20261122T210000Z");
  });
  it("round-trips awkward titles, location and details", () => {
    const t = "Q&A: 50% off? #1 + more = 日本 😀";
    const p = parse(googleCalendarUrl({ title: t, start, end, location: "Hall & Co, Rm #2", details: "line1\nline2 & more" }));
    expect(p.get("action")).toBe("TEMPLATE");
    expect(p.get("text")).toBe(t);
    expect(p.get("location")).toBe("Hall & Co, Rm #2");
    expect(p.get("details")).toBe("line1\nline2 & more");
  });
  it("leaves out empty location and details", () => {
    const p = parse(googleCalendarUrl({ title: "x", start, end, location: "", details: "" }));
    expect(p.has("location")).toBe(false);
    expect(p.has("details")).toBe(false);
  });
  it("has no raw & # or newline inside values", () => {
    const u = googleCalendarUrl({ title: "a&b#c\nd", start, end });
    expect(u).not.toMatch(/#|\n/);
    expect(u.split("&").filter((x) => x.startsWith("text="))).toEqual(["text=a%26b%23c%0Ad"]);
  });
});

describe("smsUrl and mailtoUrl", () => {
  it("uses & after the number on iOS-like devices and ? otherwise", () => {
    expect(smsUrl("+15551234567", "x", true)).toContain("+15551234567&body=");
    expect(smsUrl("+15551234567", "x", false)).toContain("+15551234567?body=");
    expect(smsUrl("", "x", true)).toBe("sms:&body=x");
  });
  it("encodes the body so it cannot break out of the URL", () => {
    const u = smsUrl("+1555", "a&b?c#d\ne 😀 100%", false);
    expect(u).toBe("sms:+1555?body=a%26b%3Fc%23d%0Ae%20%F0%9F%98%80%20100%25");
    expect(decodeURIComponent(u.split("body=")[1]!)).toBe("a&b?c#d\ne 😀 100%");
  });
  it("mailto encodes & ? # newlines CRLF and emoji in subject and body", () => {
    const u = mailtoUrl("a@b.co", "R&D? #1 😀", "l1\r\nl2 & x?y#z");
    expect(u).toBe("mailto:a@b.co?subject=R%26D%3F%20%231%20%F0%9F%98%80&body=l1%0D%0Al2%20%26%20x%3Fy%23z");
    const [, query] = u.split("?");
    expect(query!.split("&")).toHaveLength(2);
    expect(u.split("?")).toHaveLength(2);
    expect(u).not.toMatch(/[\r\n #]/);
  });
});

describe("safeEventTitle", () => {
  it("strips amounts in several currency formats", () => {
    const cases: [string, string][] = [
      ["Pay $1,234.56 now", "Pay now"],
      ["Pay €12 now", "Pay now"],
      ["Pay 12.50 USD now", "Pay now"],
      ["Pay £3 now", "Pay now"],
      ["Pay $0.99 now", "Pay now"],
      ["Pay 1,234.56 EUR now", "Pay now"],
      ["Pay ¥1200 now", "Pay now"],
      ["Rent due $1,500", "Rent due"],
      ["$99 sale", "sale"],
    ];
    for (const [t, out] of cases) expect(safeEventTitle(t), t).toBe(out);
  });
  it("never leaves a digit-money fragment behind", () => {
    for (const t of ["Total: $1,234,567.89", "Owe 12.50 USD", "£3.50 refund"]) expect(safeEventTitle(t)).not.toMatch(/\d/);
  });
  it("keeps non-money numbers", () => {
    for (const t of ["Gate 12 boarding 09:30", "Room 204 on 11/22/2026", "Flight AA 100"]) expect(safeEventTitle(t)).toBe(t);
  });
  it("chats become one generic line whatever the title", () => {
    expect(safeEventTitle("Mom: send $50 please", "chats")).toBe("A message to answer");
    expect(safeEventTitle("", "chats")).toBe("A message to answer");
    expect(safeEventTitle("x", "money")).toBe("x");
    expect(safeEventTitle("x", null)).toBe("x");
  });
  it("never returns an empty string", () => {
    for (const t of ["", " ", "\n\t", "$5", "€12", "12.50 USD", "£3", " $5 "]) expect(safeEventTitle(t), JSON.stringify(t)).toBe("From your screenshots");
  });
  it("collapses whitespace and trims", () => {
    expect(safeEventTitle("  a \n\t b  ")).toBe("a b");
  });
  it("caps very long input and stays fast", () => {
    const t0 = Date.now();
    const out = safeEventTitle("1".repeat(100000) + "$");
    expect(out.length).toBeLessThanOrEqual(200);
    expect(Date.now() - t0).toBeLessThan(1000);
  });
  // Was a bug (lane S2): slice(0, 200) cut an emoji in half, and encodeURIComponent threw on the lone surrogate.
  it("does not cut an emoji in half at the 200 limit", () => {
    const out = safeEventTitle("a".repeat(199) + "😀");
    expect(() => encodeURIComponent(out)).not.toThrow();
  });
});

describe("eventAt keeps a real time in the spring-forward gap", () => {
  it("02:30 on the day clocks go forward still makes an event (the Date moves it to 03:30)", () => {
    const original = process.env.TZ;
    process.env.TZ = "America/Los_Angeles";
    try {
      const ev = eventAt("2026-03-08T02:30", Date.UTC(2026, 2, 7));
      expect(ev).not.toBeNull();
      expect(ev!.allDay).toBe(false);
    } finally {
      if (original === undefined) delete process.env.TZ;
      else process.env.TZ = original;
    }
  });
});
