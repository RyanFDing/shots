import { describe, expect, it } from "vitest";
import { groupingFor, groupRoom } from "./roomGroups";

const now = new Date(2026, 10, 15, 12).getTime();
const day = (n: number) => {
  const d = new Date(now);
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

describe("room groups", () => {
  it("picks a grouping per room", () => {
    expect(groupingFor("deadlines")).toBe("due");
    expect(groupingFor("ideas")).toBe("week");
    expect(groupingFor("unsorted")).toBeUndefined();
  });
  it("groups by due date, past dates under Earlier (a receipt is not due), and drops empty groups", () => {
    const items = [
      { id: "a", takenAt: now, date: day(30) },
      { id: "b", takenAt: now, date: day(5) },
      { id: "c", takenAt: now, date: day(-2) },
      { id: "d", takenAt: now, date: day(1) },
      { id: "e", takenAt: now, date: null },
    ];
    const g = groupRoom("due", items, now);
    expect(g.map((x) => x.label)).toEqual(["Due soon", "Later", "Earlier", "No date"]);
    expect(g[0].items.map((i) => i.id)).toEqual(["d", "b"]);
    expect(g[2].items.map((i) => i.id)).toEqual(["c"]);
    expect(groupRoom("due", [items[4]], now).map((x) => x.label)).toEqual(["No date"]);
  });
  it("groups by week", () => {
    const g = groupRoom("week", [{ takenAt: now - 86400000 }, { takenAt: now - 9 * 86400000 }], now);
    expect(g.map((x) => [x.label, x.items.length])).toEqual([["This week", 1], ["Earlier", 1]]);
  });
  it("a receipt or refund dated today is a record, not due soon", () => {
    const g = groupRoom("due", [{ id: "coffee", takenAt: now, date: day(0), dateWhat: "Bramble & Bean purchase" }, { id: "bill", takenAt: now, date: day(0), dateWhat: "Energy bill due" }], now);
    expect(g.map((x) => [x.label, x.items.map((i) => i.id)])).toEqual([["Due soon", ["bill"]], ["Earlier", ["coffee"]]]);
  });
  it("a flight or a delivery is coming up, not due; a sign-up that closes is due", () => {
    const g = groupRoom(
      "due",
      [
        { id: "flight", takenAt: now, date: day(3), dateWhat: "Skyloom flight SL 208 boarding" },
        { id: "lamp", takenAt: now, date: day(2), dateWhat: "Cloudstep lamp estimated delivery" },
        { id: "pottery", takenAt: now, date: day(4), dateWhat: "Pottery class sign-up closes" },
        { id: "bill", takenAt: now, date: day(40), dateWhat: "Willow Grid Energy bill due" },
      ],
      now,
    );
    expect(g.map((x) => [x.label, x.items.map((i) => i.id)])).toEqual([["Due soon", ["pottery"]], ["Coming up", ["lamp", "flight"]], ["Later", ["bill"]]]);
  });
});
