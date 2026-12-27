const KEY = "usp-seen-notices";
const KEEP = 50;

type Store = Pick<Storage, "getItem" | "setItem">;

/** Bookings whose notice the person closed on this device. Storage can be blocked: then every notice shows. */
export function readSeen(store: Store): string[] {
  try {
    const ids: unknown = JSON.parse(store.getItem(KEY) ?? "[]");
    return Array.isArray(ids) ? ids.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function markSeen(store: Store, id: string) {
  try {
    store.setItem(KEY, JSON.stringify([...readSeen(store).filter((x) => x !== id), id].slice(-KEEP)));
  } catch {
    // Blocked storage: the notice closes for now and comes back on the next visit.
  }
}
