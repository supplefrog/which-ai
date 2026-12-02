export type Point = { x: number; y: number; z: number };
export type StarNote = Point & {
  id: string;
  title: string;
  body: string;
  date: string;
  links: string[];
};

export const initialNotes: StarNote[] = [
  {
    id: "looking", title: "Slow looking", date: "2026-03-09",
    body: "A painting changes if you give it a second minute. The first is for recognition. The next is for everything you missed.",
    x: -.43, y: .42, z: -.12, links: ["after", "walks"],
  },
  {
    id: "after", title: "Afterimages", date: "2026-05-18",
    body: "The lamp leaves a green sun on the inside of my eyelids. An image can outlive the thing that made it.",
    x: .18, y: .075, z: .28, links: ["blue", "looking"],
  },
  {
    id: "blue", title: "The blue hour", date: "2026-07-27",
    body: "There is a minute when the windows across the street are the same blue as the sky. I want to remember that colour.",
    x: .43, y: -.30, z: -.18, links: ["walks", "after"],
  },
  {
    id: "walks", title: "Night walks", date: "2026-10-02",
    body: "Walk the familiar route backwards. The small observatory above the bakery has been there for years. Tonight was the first time I saw it.",
    x: -.32, y: -.36, z: .10, links: ["blue", "looking"],
  },
];

export function coordinates(p: Point) {
  const ra = ((Math.atan2(p.x, .8 - p.z) / (Math.PI * 2) + 1) % 1) * 24;
  const dec = Math.atan2(p.y, Math.hypot(p.x, .8 - p.z)) * 180 / Math.PI;
  return {
    ra: String(Math.floor(ra)).padStart(2, "0") + "h " + String(Math.floor((ra % 1) * 60)).padStart(2, "0") + "m",
    dec: (dec < 0 ? "−" : "+") + Math.abs(dec).toFixed(1) + "°",
    distance: Math.round(Math.hypot(p.x, p.y, .8 - p.z) * 124),
  };
}

const storageKey = "sidereal.star-notes.v1";

export function readStars(): StarNote[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(storageKey) || "[]");
    if (!Array.isArray(raw)) return [];
    return raw.filter((n): n is StarNote => n && typeof n.id === "string" &&
      typeof n.title === "string" && n.title.trim() && typeof n.body === "string" &&
      typeof n.date === "string" && Number.isFinite(Date.parse(n.date)) &&
      [n.x, n.y, n.z].every(Number.isFinite) && Array.isArray(n.links) &&
      n.links.every((id: unknown) => typeof id === "string"));
  } catch { return []; }
}

export function saveStar(note: StarNote) {
  const saved = readStars().filter(item => item.id !== note.id);
  localStorage.setItem(storageKey, JSON.stringify([...saved, note]));
}

export function neighbors(note: StarNote, notes: StarNote[]) {
  return notes.filter(other => other.id !== note.id && (note.links.includes(other.id) || other.links.includes(note.id)));
}
