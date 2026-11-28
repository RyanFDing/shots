import { describe, expect, it } from "vitest";
import { countLabel, dateLabel, defaultReminder, isBillWhat, isDeadline, isRecordWhat, reminderLabel, roomLine } from "./format";

const now = new Date(2026, 10, 15, 10, 0);

describe("rooms format", () => {
  it("labels dates with and without a time", () => {
    expect(dateLabel("2026-11-20")).toBe("Fri, Nov 20");
    expect(dateLabel("2026-11-17T15:00")).toBe("Tue, Nov 17, 3:00 PM");
  });

  it("marks a reminder the day before", () => {
    const dueAt = new Date(2026, 10, 19, 9, 0).getTime();
    expect(reminderLabel(dueAt, "2026-11-20")).toBe("Thu 9:00 AM (day before)");
    expect(reminderLabel(dueAt, "2026-11-25")).toBe("Thu 9:00 AM");
    expect(reminderLabel(dueAt, null)).toBe("Thu 9:00 AM");
  });

  it("offers 9:00 AM the day before, or nothing once that has passed", () => {
    expect(defaultReminder("2026-11-20", now)?.short).toBe("Thu 9:00 AM");
    expect(defaultReminder("2026-11-16", now)).toBeNull();
  });

  it("builds room lines from real rows", () => {
    expect(roomLine("deadlines", [{ date: "2026-11-17", takenAt: 1 }, { date: null, takenAt: 2 }], now)).toBe("1 thing with a date. The next deadline is Tue, Nov 17.");
    expect(roomLine("chats", [{ date: null, takenAt: 1 }], now)).toBe("1 conversation kept. Not a word repeated.");
    expect(countLabel(1)).toBe("1 screenshot");
  });
});

describe("isRecordWhat and isDeadline on real labels", () => {
  it("a deadline phrased with paid, charged or completed is not a record", () => {
    for (const w of ["Must be completed by", "Rent to be paid by", "Card will be charged", "Auto-renews and is charged", "Free trial ends, card charged"]) expect(isRecordWhat(w), w).toBe(false);
    for (const w of ["Refund completed", "Bramble & Bean purchase", "Payment received"]) expect(isRecordWhat(w), w).toBe(true);
  });
  it("RSVP is a deadline; an opening is not", () => {
    expect(isDeadline("RSVP by")).toBe(true);
    expect(isDeadline("Registration opens")).toBe(false);
    expect(isDeadline("Sign-up opens")).toBe(false);
    expect(isDeadline("Registration closes")).toBe(true);
  });
});

describe("isBillWhat: which Money dates get bill copy", () => {
  it("bills, rent and payments do, even without a deadline word", () => {
    for (const w of ["Willow Grid Energy bill due", "rent", "credit card payment", "autopay", "Rent to be paid by", undefined]) expect(isBillWhat(w), String(w)).toBe(true);
  });
  it("passes, deliveries and records don't", () => {
    for (const w of ["Skyloom flight SL 208 boarding", "Cloudstep lamp estimated delivery", "Bramble & Bean purchase", "Cloudstep lamp refund completed", "payment received"]) expect(isBillWhat(w), w).toBe(false);
  });
});
