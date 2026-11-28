// Android "Share → Shots" lands in a service worker on the web (public/sw.js). The iPhone app has no such path.
export function registerShareTarget() {}
export async function takeSharedFiles(): Promise<File[]> {
  return [];
}
