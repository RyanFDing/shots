// Resolves once this page load has a signed-in session. On the web the account is made only when someone chooses
// screenshots, so the upload that follows has to wait for it (src/lib/sync.web.ts).
let ready = false;
let resolve: () => void = () => undefined;
const promise = new Promise<void>((r) => (resolve = r));

export function markAuthReady() {
  if (ready) return;
  ready = true;
  resolve();
}

export const whenAuthReady = () => promise;
