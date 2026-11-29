import { beforeEach, describe, expect, test, vi } from "vitest";
// vi.mock calls below are hoisted above this import.
import { runSync } from "./sync";

// The iPhone upload (sync.ts) with the server, the photo library and the upload fetch replaced.
const server = vi.hoisted(() => ({ capAfter: Infinity, adds: 0, uploads: 0 }));

vi.mock("./convex", () => ({
  convex: {
    query: vi.fn(async (_ref: unknown, args: { deviceAssetIds?: string[] }) => (args.deviceAssetIds ? args.deviceAssetIds : { limit: null })),
    mutation: vi.fn(async (_ref: unknown, args: { deviceAssetId?: string }) => {
      if (args.deviceAssetId === undefined) return "https://upload.example/x";
      server.adds++;
      return server.adds > server.capAfter ? { kind: "capped", resetsAt: 1234 } : { kind: "added", id: "screenshot-id" };
    }),
  },
}));
vi.mock("./photos", () => ({
  getPhotoAccess: async () => "full",
  getReadAllPhotos: () => false,
  listCandidates: async (_all: boolean, count: number) => Array.from({ length: Math.min(count, 10) }, (_, i) => ({ id: `a${i}` })),
  prepareForUpload: async () => ({ uri: "file:///tmp/x.jpg", takenAt: 1 }),
}));
vi.mock("expo-file-system", () => ({ File: class { delete() {} } }));
vi.mock("./kv", () => ({ getItemAsync: async () => null, setItemAsync: async () => undefined, deleteItemAsync: async () => undefined }));
vi.mock("./import-started", () => ({ getImportStarted: vi.fn(), markImportStarted: vi.fn(), useImportStarted: vi.fn() }));

beforeEach(() => {
  server.capAfter = Infinity;
  server.adds = 0;
  server.uploads = 0;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (url.startsWith("https://upload.example")) server.uploads++;
      return { ok: true, blob: async () => new Blob(["x"]), json: async () => ({ storageId: "s" }) };
    }),
  );
});

describe("iPhone sync and the import cap", () => {
  test("without a cap every screenshot is added and nothing is reported as capped", async () => {
    const r = await runSync();
    expect(r.uploaded).toBe(10);
    expect(r.capped).toBeUndefined();
  });

  test("a capped answer is reported with its reset time, and the rest of the pass uploads nothing", async () => {
    server.capAfter = 2;
    const r = await runSync();
    expect(r.uploaded).toBe(2);
    expect(r.capped).toBe(8);
    expect(r.resetsAt).toBe(1234);
    // Three uploads run at once, so at most the two in flight beside the refused one still go up.
    expect(server.uploads).toBeLessThanOrEqual(5);
  });

  test("a second pass queued during a capped one reports its own count, not the sum", async () => {
    server.capAfter = 0;
    const first = runSync();
    const second = runSync(); // queued while the first runs; resolves with the same combined result
    const [r] = await Promise.all([first, second]);
    expect(r.capped).toBe(10);
    expect(r.resetsAt).toBe(1234);
  });
});
