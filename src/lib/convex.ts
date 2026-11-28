import { ConvexReactClient } from "convex/react";
import { NO_BACKEND, SAMPLE_MODE } from "./sample-mode";

const url = process.env.EXPO_PUBLIC_CONVEX_URL;
if (!url && !SAMPLE_MODE) throw new Error("EXPO_PUBLIC_CONVEX_URL is not set (see .env)");

// Sample mode never talks to a server: the client gets a socket that never opens, and every query is skipped
// (useSafeQuery). Without a backend the address is a placeholder that is never contacted.
class SilentSocket {
  static readonly CONNECTING = 0;
  static readonly OPEN = 1;
  static readonly CLOSING = 2;
  static readonly CLOSED = 3;
  readyState = 0;
  binaryType = "blob";
  onopen: unknown = null;
  onclose: unknown = null;
  onerror: unknown = null;
  onmessage: unknown = null;
  send() {}
  close() {}
  addEventListener() {}
  removeEventListener() {}
}

export const convex = new ConvexReactClient(NO_BACKEND ? "https://sample-mode.convex.cloud" : (url as string), {
  unsavedChangesWarning: false,
  ...(SAMPLE_MODE ? { webSocketConstructor: SilentSocket as unknown as typeof WebSocket } : {}),
});
