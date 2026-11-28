import { describe, expect, test } from "vitest";
import { buildIcs, googleCalendarUrl, mailtoUrl, safeEventTitle, smsUrl } from "./calendar-links";

const start = new Date(Date.UTC(2026, 10, 22, 20, 0, 0));
const end = new Date(Date.UTC(2026, 10, 22, 21, 0, 0));

describe("buildIcs", () => {
  test("is a CRLF VCALENDAR with UTC times", () => {
    const ics = buildIcs({ title: "Pottery", start, end });
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(ics).toContain("DTSTART:20261122T200000Z\r\n");
    expect(ics).toContain("DTEND:20261122T210000Z\r\n");
    expect(ics).toMatch(/UID:.+@shots/);
    expect(ics).toMatch(/DTSTAMP:\d{8}T\d{6}Z/);
    expect(ics).not.toContain("VALARM");
    expect(ics.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/);
  });
  test("escapes text", () => {
    const ics = buildIcs({ title: "A, B; C\\D\nE", start, end, location: "Hall, Room 2" });
    expect(ics).toContain("SUMMARY:A\\, B\\; C\\\\D\\nE\r\n");
    expect(ics).toContain("LOCATION:Hall\\, Room 2\r\n");
  });
  test("adds an alarm", () => {
    const ics = buildIcs({ title: "x", start, end, alarmMinutesBefore: 0 });
    expect(ics).toContain("BEGIN:VALARM\r\nACTION:DISPLAY");
    expect(ics).toContain("TRIGGER:-PT0M\r\n");
  });
  test("folds long lines at 75 octets", () => {
    const ics = buildIcs({ title: "é".repeat(100), start, end });
    for (const line of ics.split("\r\n")) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    expect(ics).toContain("\r\n ");
    expect(ics.replace(/\r\n /g, "")).toContain("SUMMARY:" + "é".repeat(100));
  });
});

describe("links", () => {
  test("google", () => {
    const u = googleCalendarUrl({ title: "Pottery class", start, end, location: "Hall", details: "d" });
    expect(u.startsWith("https://calendar.google.com/calendar/render?action=TEMPLATE&")).toBe(true);
    expect(u).toContain("text=Pottery+class");
    expect(u).toContain("dates=20261122T200000Z%2F20261122T210000Z");
    expect(u).toContain("location=Hall");
  });
  test("sms", () => {
    expect(smsUrl("+15551234567", "Hi there", true)).toBe("sms:+15551234567&body=Hi%20there");
    expect(smsUrl("", "Hi", false)).toBe("sms:?body=Hi");
  });
  test("mailto", () => {
    expect(mailtoUrl("a@b.co", "Q & A", "Hi\nthere")).toBe("mailto:a@b.co?subject=Q%20%26%20A&body=Hi%0Athere");
  });
});

describe("safeEventTitle", () => {
  test("strips money", () => {
    expect(safeEventTitle("Electric bill $84.20 due")).toBe("Electric bill due");
    for (const t of ["Rent 84,20 € due", "Rent ₹1,299 due", "Rent CHF 120 due", "Rent 40 dollars due", "Rent $12 500 due", "Rent R$ 99,90 due", "Rent 1.299,00 EUR due", "Rent -$5 due"])
      expect(safeEventTitle(t)).toBe("Rent due");
    expect(safeEventTitle("Flight SL 208 on Nov 22")).toBe("Flight SL 208 on Nov 22");
    expect(safeEventTitle("Rent USD 12 due")).toBe("Rent due");
    expect(safeEventTitle("Coffee €5 deal")).toBe("Coffee deal");
  });
  test("chats and empty", () => {
    expect(safeEventTitle("Mom asked about dinner", "chats")).toBe("A message to answer");
    expect(safeEventTitle("$20")).toBe("From your screenshots");
    expect(safeEventTitle("  ")).toBe("From your screenshots");
  });
});
