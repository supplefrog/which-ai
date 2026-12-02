export type Inscription = { id: string; room: number; text: string; time: number };
const prefix = "strata.pavilion.inscription.v1.";
const change = "strata-inscription-change";
const sessionNotes = new Map<string, Inscription>();

export const sampleNotes: readonly Inscription[] = [
  {
    id: "oculus",
    room: 0,
    time: 0,
    text: "Morning light reaches the stairwell before it reaches my windowsill. Look there first.",
  },
  {
    id: "passage",
    room: 1,
    time: 0,
    text: "A footpath and a margin note both record where someone chose to go.",
  },
  {
    id: "vault",
    room: 2,
    time: 0,
    text: "At the old library, the handrail was smoothest on the side leading up.",
  },
];

function isNote(value: unknown): value is Inscription {
  if (!value || typeof value !== "object") return false;
  const n = value as Partial<Inscription>;
  return (
    typeof n.id === "string" &&
    Number.isInteger(n.room) &&
    n.room! >= 0 &&
    n.room! <= 2 &&
    typeof n.text === "string" &&
    !!n.text.trim() &&
    typeof n.time === "number"
  );
}

export function snapshotNotes() {
  const entries = new Map(sessionNotes);
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith(prefix)) continue;
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      try {
        const note: unknown = JSON.parse(raw);
        if (isNote(note)) entries.set(note.id, note);
      } catch {
        /* A damaged plate does not hide the rest of the archive. */
      }
    }
  } catch {
    /* In a storage-restricted browser, the open notebook still works. */
  }
  return JSON.stringify(
    [...entries.values()].sort((a, b) => b.time - a.time || a.id.localeCompare(b.id)),
  );
}

export function subscribeNotes(update: () => void) {
  const otherTab = (e: StorageEvent) => {
    if (e.key === null || e.key.startsWith(prefix)) update();
  };
  window.addEventListener(change, update);
  window.addEventListener("storage", otherTab);
  return () => {
    window.removeEventListener(change, update);
    window.removeEventListener("storage", otherTab);
  };
}
export function inscribe(room: number, text: string) {
  const id =
    typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) =>
          n.toString(16).padStart(8, "0"),
        ).join("");
  const note: Inscription = { id, room, text: text.trim(), time: Date.now() };
  let saved = true;
  try {
    localStorage.setItem(prefix + note.id, JSON.stringify(note));
  } catch {
    sessionNotes.set(note.id, note);
    saved = false;
  }
  window.dispatchEvent(new Event(change));
  return saved;
}
