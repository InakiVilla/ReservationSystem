const KEY = "usp-booking-draft";

type Picks = Record<string, string[]>;
type Page = { userId: string; group: string; date: string };
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/**
 * Keeps the picked blocks in this tab, so a reload, a lost connection or signing in again doesn't lose them.
 * One draft only, tied to the person, court page and day. Storage can be blocked or damaged: then there is no draft.
 */
export function saveDraft(store: Store, page: Page, picked: Picks) {
  try {
    if (Object.values(picked).some((p) => p.length > 0)) store.setItem(KEY, JSON.stringify({ ...page, picked }));
    else store.removeItem(KEY);
  } catch {
    // Private mode with storage off: the picks still live on the page.
  }
}

export function readDraft(store: Store, page: Page): Picks {
  try {
    const d = JSON.parse(store.getItem(KEY) ?? "null");
    const same = d && d.userId === page.userId && d.group === page.group && d.date === page.date;
    if (!same || typeof d.picked !== "object" || d.picked === null) return {};
    return Object.fromEntries(
      Object.entries(d.picked as Record<string, unknown>).filter((e): e is [string, string[]] => Array.isArray(e[1]) && e[1].every((s) => typeof s === "string")),
    );
  } catch {
    return {};
  }
}
