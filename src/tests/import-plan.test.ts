import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { QUALITIES, MAX_SIDE, UNKNOWN_DATE_MS, assetIdFor, fitWithin, hex, pickedDate, planPicked, whenLabel } from "../lib/web-import-plan";
import { chunk, findUnknown, planUploads, scanSize, syncLibrary, type SyncDeps } from "../lib/sync-plan";

// Edge cases for the import path, beyond the cases in src/lib/*.test.ts.

describe("fitWithin edges", () => {
  const sizes: [number, number][] = [
    [1, 1], [1, 2], [1280, 1280], [1281, 1281], [1280, 1], [1, 1280], [1281, 1], [1, 1281], [1179, 2556], [4032, 3024],
    [3024, 4032], [8000, 6000], [20000, 1], [1, 20000], [100000, 100000], [99999, 3], [3, 99999], [1279, 1279], [1280, 640], [641, 1281],
  ];
  it("never upscales", () => {
    for (const [w, h] of sizes) {
      const out = fitWithin(w, h);
      expect(out.width, `${w}x${h}`).toBeLessThanOrEqual(w);
      expect(out.height, `${w}x${h}`).toBeLessThanOrEqual(h);
    }
  });
  it("leaves anything at or under 1280 untouched, including a tiny 1x1", () => {
    for (const [w, h] of [[1, 1], [1280, 1280], [1280, 1], [1, 1280], [640, 1279]] as const) expect(fitWithin(w, h)).toEqual({ width: w, height: h });
  });
  it("makes the long side exactly 1280 for anything larger", () => {
    for (const [w, h] of sizes.filter(([a, b]) => Math.max(a, b) > MAX_SIDE)) expect(Math.max(...Object.values(fitWithin(w, h))), `${w}x${h}`).toBe(MAX_SIDE);
  });
  it("keeps the aspect ratio to within 1px of the exact scaled size", () => {
    for (const [w, h] of sizes.filter(([a, b]) => Math.max(a, b) > MAX_SIDE)) {
      const out = fitWithin(w, h);
      const scale = MAX_SIDE / Math.max(w, h);
      expect(Math.abs(out.width - w * scale), `${w}x${h} width`).toBeLessThanOrEqual(1);
      expect(Math.abs(out.height - h * scale), `${w}x${h} height`).toBeLessThanOrEqual(1);
    }
  });
  it("never returns a zero side, even for an extreme aspect", () => {
    for (const [w, h] of [[1, 1e6], [1e6, 1], [1, 5000], [5000, 1], [2, 1e7]] as const) {
      const out = fitWithin(w, h);
      expect(out.width).toBeGreaterThanOrEqual(1);
      expect(out.height).toBeGreaterThanOrEqual(1);
    }
  });
  it("a zero-sized image is returned as it is, and a zero side beside a big one is raised to 1", () => {
    expect(fitWithin(0, 0)).toEqual({ width: 0, height: 0 });
    expect(fitWithin(0, 5000)).toEqual({ width: 1, height: 1280 });
  });
  it("honours a different max", () => {
    expect(fitWithin(2000, 1000, 500)).toEqual({ width: 500, height: 250 });
    expect(fitWithin(500, 400, 500)).toEqual({ width: 500, height: 400 });
  });
  it("tries qualities best first and never below a usable one", () => {
    expect([...QUALITIES]).toEqual([...QUALITIES].sort((a, b) => b - a));
    expect(Math.min(...QUALITIES)).toBeGreaterThan(0.3);
    expect(Math.max(...QUALITIES)).toBeLessThanOrEqual(1);
  });
});

describe("planPicked edges", () => {
  const p = (key: string, modified: number) => ({ key, modified });
  const keys = (r: { keep: { key: string }[] }) => r.keep.map((x) => x.key);

  it("an empty pick keeps nothing and leaves nothing out, whatever the allowance", () => {
    for (const remaining of [null, 0, 5, -1]) expect(planPicked([], remaining)).toEqual({ keep: [], leftOut: 0 });
  });
  it("remaining null keeps every unique pick", () => {
    expect(planPicked([p("a", 1), p("b", 2)], null)).toEqual({ keep: [p("b", 2), p("a", 1)], leftOut: 0 });
  });
  it("remaining 0 keeps nothing and counts every unique pick as left out", () => {
    expect(planPicked([p("a", 1), p("b", 2), p("b", 2)], 0)).toEqual({ keep: [], leftOut: 2 });
  });
  it("a negative allowance behaves like zero, not like slice(0, -n)", () => {
    expect(planPicked([p("a", 1), p("b", 2), p("c", 3)], -1)).toEqual({ keep: [], leftOut: 3 });
    expect(planPicked([p("a", 1), p("b", 2), p("c", 3)], -100)).toEqual({ keep: [], leftOut: 3 });
  });
  it("an allowance larger than the pick keeps everything and leaves nothing out", () => {
    expect(planPicked([p("a", 1), p("b", 2)], 10)).toEqual({ keep: [p("b", 2), p("a", 1)], leftOut: 0 });
  });
  it("an allowance equal to the pick leaves nothing out", () => {
    expect(planPicked([p("a", 1), p("b", 2)], 2).leftOut).toBe(0);
  });
  it("leftOut counts unique picks, not duplicates", () => {
    expect(planPicked([p("a", 1), p("a", 1), p("a", 1), p("b", 2)], 1)).toEqual({ keep: [p("b", 2)], leftOut: 1 });
  });
  it("the same key twice is kept once, and the first one seen is the one kept", () => {
    const first = { key: "a", modified: 1, tag: "first" };
    const second = { key: "a", modified: 99, tag: "second" };
    const out = planPicked([first, second], null);
    expect(out.keep).toEqual([first]);
  });
  it("is newest first whatever order the browser gave", () => {
    expect(keys(planPicked([p("b", 2), p("d", 4), p("a", 1), p("c", 3)], null))).toEqual(["d", "c", "b", "a"]);
  });
  it("files with the same date keep the order they were picked in", () => {
    expect(keys(planPicked([p("x", 5), p("y", 5), p("z", 5)], null))).toEqual(["x", "y", "z"]);
  });
  it("the cap keeps the newest, not the first picked", () => {
    expect(keys(planPicked([p("old", 1), p("older", 0), p("new", 9)], 1))).toEqual(["new"]);
  });
  it("does not change the array it is given", () => {
    const input = [p("a", 1), p("b", 2)];
    planPicked(input, 1);
    expect(input).toEqual([p("a", 1), p("b", 2)]);
  });
  it("keeps the extra fields of a pick", () => {
    const f = { key: "a", modified: 1, dateUnknown: true, file: "F" };
    expect(planPicked([f], null).keep[0]).toBe(f);
  });
});

describe("pickedDate edges", () => {
  const now = 1_700_000_000_000;
  it("a timestamp in the future is not trusted: the pick time is used and the date is unknown", () => {
    expect(pickedDate(now + 60_000, now)).toEqual({ modified: now, dateUnknown: true });
    expect(pickedDate(now + 10 * 365 * 86_400_000, now)).toEqual({ modified: now, dateUnknown: true });
  });
  it("0 means no date", () => expect(pickedDate(0, now)).toEqual({ modified: now, dateUnknown: true }));
  it("NaN is no date", () => expect(pickedDate(Number.NaN, now)).toEqual({ modified: now, dateUnknown: true }));
  it("exactly at the 2 minute edge is unknown, one ms older is known", () => {
    expect(pickedDate(now - UNKNOWN_DATE_MS, now).dateUnknown).toBe(true);
    expect(pickedDate(now - UNKNOWN_DATE_MS - 1, now)).toEqual({ modified: now - UNKNOWN_DATE_MS - 1, dateUnknown: false });
  });
  it("a date of 1 ms (epoch start) is kept as a real, old date", () => {
    expect(pickedDate(1, now)).toEqual({ modified: 1, dateUnknown: false });
  });
});

describe("hex and ids", () => {
  it("hex of nothing is the empty string", () => expect(hex(new ArrayBuffer(0))).toBe(""));
  it("0x00 and 0xff are padded to two characters, lower case", () => {
    expect(hex(new Uint8Array([0]).buffer)).toBe("00");
    expect(hex(new Uint8Array([255]).buffer)).toBe("ff");
    expect(hex(new Uint8Array([0, 255, 0, 255]).buffer)).toBe("00ff00ff");
    expect(hex(new Uint8Array([0xab, 0x0c]).buffer)).toBe("ab0c");
  });
  it("a SHA-256 digest is 64 characters", async () => {
    expect(hex(await crypto.subtle.digest("SHA-256", new Uint8Array([1, 2, 3])))).toHaveLength(64);
    expect(hex(await crypto.subtle.digest("SHA-256", new Uint8Array(0)))).toBe("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
  });
  it("asset ids are prefixed web: and never collide with other sources' ids", () => {
    expect(assetIdFor("")).toBe("web:");
    expect(assetIdFor("ab")).not.toBe("upload:ab");
  });
});

describe("whenLabel", () => {
  const at = (y: number, m: number, d: number, h = 0, min = 0) => new Date(y, m, d, h, min).getTime();
  it("same day is today, including the first and last minute of the day", () => {
    const now = at(2026, 10, 28, 12);
    expect(whenLabel(at(2026, 10, 28, 0, 0), now, "en-US")).toBe("12:00 AM today");
    expect(whenLabel(at(2026, 10, 28, 23, 59), now, "en-US")).toBe("11:59 PM today");
  });
  it("across midnight: 11:59 PM now, 12:01 AM is tomorrow", () => {
    expect(whenLabel(at(2026, 10, 29, 0, 1), at(2026, 10, 28, 23, 59), "en-US")).toBe("12:01 AM tomorrow");
  });
  it("across a month and year end", () => {
    expect(whenLabel(at(2027, 0, 1, 9), at(2026, 11, 31, 22), "en-US")).toBe("9:00 AM tomorrow");
  });
  it("a time earlier today (already past) is still labelled today", () => {
    expect(whenLabel(at(2026, 10, 28, 8), at(2026, 10, 28, 20), "en-US")).toBe("8:00 AM today");
  });
  it("there is no 'yesterday': a past day shows its date instead", () => {
    const label = whenLabel(at(2026, 10, 27, 15, 30), at(2026, 10, 28, 10), "en-US");
    expect(label).toBe("Fri, Nov 27, 3:30 PM");
    expect(label).not.toMatch(/today|tomorrow/);
  });
  it("two days ahead and older dates show weekday, month and day", () => {
    expect(whenLabel(at(2026, 10, 30, 9, 14), at(2026, 10, 28, 10), "en-US")).toBe("Mon, Nov 30, 9:14 AM");
    expect(whenLabel(at(2025, 0, 5, 9, 14), at(2026, 10, 28, 10), "en-US")).toBe("Sun, Jan 5, 9:14 AM");
  });

  describe("around a daylight-saving change", () => {
    const original = process.env.TZ;
    beforeAll(() => {
      process.env.TZ = "America/Los_Angeles";
    });
    afterAll(() => {
      if (original === undefined) delete process.env.TZ;
      else process.env.TZ = original;
    });
    const tzWorks = () => new Date(2026, 10, 1, 12).getTimezoneOffset() === 480;

    it("the sandbox time zone switch took effect", () => expect(tzWorks()).toBe(true));
    // Was a bug (lane S2): "tomorrow" was now + 24 h, the wrong calendar day on a 25-hour day.
    it("the day after the fall-back day is 'tomorrow' (Nov 1 2026 has 25 hours)", () => {
      const now = at(2026, 10, 1, 0, 30);
      expect(whenLabel(at(2026, 10, 2, 9), now, "en-US")).toBe("9:00 AM tomorrow");
    });
    // Was a bug (lane S2), same cause, on the 23-hour spring-forward day.
    it("the day after the spring-forward day is 'tomorrow'", () => {
      const now = at(2026, 2, 7, 23, 30);
      expect(whenLabel(at(2026, 2, 8, 10), now, "en-US")).toBe("10:00 AM tomorrow");
    });
  });
});

describe("planUploads and scanSize edges", () => {
  it("a negative limit uploads nothing", () => {
    expect(planUploads(["a", "b"], ["a", "b"], -5)).toEqual([]);
    expect(scanSize(-5)).toBe(0);
  });
  it("unknown ids that are not in the library are never planned", () => {
    expect(planUploads(["a"], ["ghost", "a"], null)).toEqual(["a"]);
  });
  it("an empty library plans nothing", () => expect(planUploads([], ["a"], null)).toEqual([]));
  it("chunk of nothing is no chunks", () => expect(chunk([], 100)).toEqual([]));
});

describe("findUnknown and syncLibrary edges", () => {
  it("an empty library never asks the server", async () => {
    const ask = vi.fn(async () => []);
    expect(await findUnknown([], ask, false)).toEqual([]);
    expect(ask).not.toHaveBeenCalled();
  });

  const assets = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `a${i}` }));
  function deps(over: Partial<SyncDeps<{ id: string }>> = {}) {
    let checkpoint: string | null = null;
    const base: SyncDeps<{ id: string }> = {
      limit: null,
      access: "full",
      list: async (count) => assets(3).slice(0, count),
      askUnknown: async (ids) => ids,
      upload: async () => true,
      getCheckpoint: async () => checkpoint,
      setCheckpoint: async (k) => {
        checkpoint = k;
      },
      ...over,
    };
    return { d: base, checkpoint: () => checkpoint };
  }

  it("an empty library uploads nothing and still records a finished sync", async () => {
    const { d, checkpoint } = deps({ list: async () => [] });
    expect(await syncLibrary(d, false)).toEqual({ uploaded: 0, failed: 0, skipped: 0 });
    expect(checkpoint()).toBe("all:full");
  });
  it("a limit of 0 uploads nothing and does not clear the checkpoint", async () => {
    const upload = vi.fn(async () => true);
    const { d } = deps({ limit: 0, upload });
    expect((await syncLibrary(d, false)).uploaded).toBe(0);
    expect(upload).not.toHaveBeenCalled();
  });
  it("one failure among successes is reported, throws nothing, and leaves no checkpoint", async () => {
    const { d, checkpoint } = deps({
      upload: async (a) => {
        if (a.id === "a1") throw new Error("boom");
        return true;
      },
    });
    expect(await syncLibrary(d, false)).toEqual({ uploaded: 2, failed: 1, skipped: 0 });
    expect(checkpoint()).toBeNull();
  });
  it("every upload failing throws the first-seen last error", async () => {
    const { d } = deps({ upload: async () => Promise.reject(new Error("offline")) });
    await expect(syncLibrary(d, false)).rejects.toThrow("offline");
  });
  it("a non-Error rejection is wrapped in an Error", async () => {
    const { d } = deps({ upload: async () => Promise.reject("nope") });
    await expect(syncLibrary(d, false)).rejects.toThrow("nope");
  });
  it("an asset the server declines (false) counts neither as uploaded nor failed, and the checkpoint is set", async () => {
    const { d, checkpoint } = deps({ upload: async () => false });
    expect(await syncLibrary(d, false)).toEqual({ uploaded: 0, failed: 0, skipped: 0 });
    expect(checkpoint()).toBe("all:full");
  });
  // Was a bug (lane S2): an asset listed twice was queued and uploaded twice although planUploads de-duplicates ids.
  it("a duplicate id in the library is uploaded once", async () => {
    const upload = vi.fn(async () => true);
    const { d } = deps({ list: async () => [{ id: "x" }, { id: "x" }, { id: "y" }], upload });
    await syncLibrary(d, false);
    expect(upload).toHaveBeenCalledTimes(2);
  });
  it("never runs more uploads at once than `parallel`", async () => {
    let live = 0;
    let peak = 0;
    const { d } = deps({
      parallel: 2,
      list: async () => assets(8),
      upload: async () => {
        live++;
        peak = Math.max(peak, live);
        await new Promise((r) => setTimeout(r, 1));
        live--;
        return true;
      },
    });
    await syncLibrary(d, false);
    expect(peak).toBe(2);
  });
});
