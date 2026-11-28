// Supermemory is optional. Without SUPERMEMORY_API_KEY nothing calls it: Ask searches Convex's own index
// instead (askData.search), and storing or forgetting memories does nothing.
// Kept apart from memoryClient.ts so that tests which replace the client still get the real check.
export const memoryEnabled = () => (process.env.SUPERMEMORY_API_KEY ?? "").trim() !== "";
