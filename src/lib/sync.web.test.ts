import { beforeEach, describe, expect, test, vi } from "vitest";
// vi.mock calls below are hoisted above these imports.
import { runSync } from "./sync.web";
import { queuePicked, takeQueued, type PickedFile } from "./web-import";

// The web upload queue (sync.web.ts) with the server, the browser's image shrinking and the upload fetch replaced.
const server = vi.hoisted(() => ({
  failUploads: 0,
  failQuery: false,
  created: [] as string[],
  onFirstUpload: null as null | (() => void),
}));

vi.mock("./convex", () => ({
  convex: {
    query: vi.fn(async (_ref: unknown, { deviceAssetIds }: { deviceAssetIds: string[] }) => {
      if (server.failQuery) throw new Error("offline");
      return deviceAssetIds.filter((id) => !server.created.includes(id));
    }),
    mutation: vi.fn(async (_ref: unknown, args: { deviceAssetId?: string }) => {
      if (args.deviceAssetId === undefined) return "https://upload.example/x";
      server.created.push(args.deviceAssetId);
      return { kind: "added", id: "screenshot-id" };
    }),
  },
}));
vi.mock("./auth-ready", () => ({ whenAuthReady: () => Promise.resolve() }));
vi.mock("./import-started", () => ({ getImportStarted: vi.fn(), markImportStarted: vi.fn(), useImportStarted: vi.fn(), setPickPending: vi.fn() }));
vi.mock("./web-import", async () => {
  const actual = await vi.importActual<typeof import("./web-import")>("./web-import");
  return { ...actual, shrink: async () => new Blob(["x"], { type: "image/webp" }) };
});

const pick = (key: string): PickedFile => ({ key, modified: 1, file: new File(["x"], `${key}.png`, { type: "image/png" }) });

beforeEach(() => {
  server.failUploads = 0;
  server.failQuery = false;
  server.created = [];
  server.onFirstUpload = null;
  takeQueued();
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => {
      const first = server.onFirstUpload;
      server.onFirstUpload = null;
      first?.();
      if (server.failUploads > 0) {
        server.failUploads--;
        return new Response("", { status: 503 });
      }
      return new Response(JSON.stringify({ storageId: "storage-id" }), { status: 200 });
    }),
  );
});

describe("web upload queue", () => {
  test("an upload that fails goes back in the queue, so Try again sends it", async () => {
    server.failUploads = 1;
    queuePicked([pick("a")]);
    expect(await runSync()).toEqual({ uploaded: 0, failed: 1, skipped: 0 });
    expect(await runSync()).toEqual({ uploaded: 1, failed: 0, skipped: 0 });
    expect(server.created).toEqual(["web:a"]);
  });

  test("when the server can't be asked which are new, every pick stays queued", async () => {
    server.failQuery = true;
    queuePicked([pick("a"), pick("b")]);
    await expect(runSync()).rejects.toThrow("offline");
    server.failQuery = false;
    expect(await runSync()).toEqual({ uploaded: 2, failed: 0, skipped: 0 });
  });

  test("screenshots chosen while a run is going are sent by that same run", async () => {
    queuePicked([pick("a")]);
    server.onFirstUpload = () => queuePicked([pick("b")]);
    const first = runSync();
    // The import screen for the second pick gets the run already going, and it covers the second pick too.
    expect(await first).toEqual({ uploaded: 2, failed: 0, skipped: 0 });
    expect(server.created.sort()).toEqual(["web:a", "web:b"]);
    expect(takeQueued()).toEqual([]);
  });
});
