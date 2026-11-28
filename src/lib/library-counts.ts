// One way to count a library, so Today, Rooms, Ask and the reveal never disagree. A screenshot that was read but
// could not be filed is in Unsorted and still counts as brought in and read, as the server counts it
// (convex/sync.ts progress: "read" is every screenshot with a result). Pure, so it is unit tested.
export type RoomCounts = { tock: number; murmur: number; penny: number; mote: number; unsorted: number; total: number };

export function countRooms(rooms: readonly string[]): RoomCounts {
  const n = (room: string) => rooms.filter((r) => r === room).length;
  return { tock: n("deadlines"), murmur: n("chats"), penny: n("money"), mote: n("ideas"), unsorted: n("unsorted"), total: rooms.length };
}

// The shape of api.sync.progress for a library that has finished reading.
export const progressOf = (c: RoomCounts) => ({ total: c.total, read: c.total, failed: 0, pending: 0, uploaded: c.total });
