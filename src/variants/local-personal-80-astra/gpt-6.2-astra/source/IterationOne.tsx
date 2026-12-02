"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, FormEvent, PointerEvent as ReactPointerEvent } from "react";
import { fontVarsClass } from "./fonts";
import { IterationSwitcher, useInputModality } from "./IterationSwitcher";
import { contourLines, getMaterials, watercourse } from "./iter1-materials";
import { tetonPrint } from "./iter1-photograph";
import s from "./IterationOne.module.css";

type Kind = "photo" | "observation" | "map" | "slip";
type Note = { id: string; kind: Kind; title: string; body: string; x: number; y: number };
type Point = Pick<Note, "x" | "y">;
type Editor = Pick<Note, "id" | "title" | "body">;
const storageKey = "threadwork.pinboard.v1";
const initialNotes: Note[] = [
  { id: "river", kind: "photo", title: "Snake River, Wyoming", x: 0.362, y: 0.076,
    body: "In Ansel Adams’s photograph, the river catches the light twice. My eye follows those two bends all the way to the mountains." },
  { id: "bend", kind: "observation", title: "The bend is what makes the river visible.", x: 0.617, y: 0.492,
    body: "I came for the silhouette of the Tetons. Looking again, it’s the turn in the water that holds the picture together." },
  { id: "contour", kind: "map", title: "Trace the meander", x: 0.375, y: 0.631,
    body: "Tracing the river on paper leaves out nearly everything in the photograph. The two bends are enough. I can still recognize the place." },
];
const kinds: Record<Kind, string> = { photo: "Photograph", map: "Contour study", observation: "Field note", slip: "Pinned note" };
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));
function byHeight(a: Note, b: Note) { return a.y - b.y || a.x - b.x || a.id.localeCompare(b.id); }

function restoreNotes(): Note[] | undefined {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "null");
    if (Array.isArray(raw) && raw.length && raw.every(n => n && typeof n === "object"
      && Object.hasOwn(kinds, n.kind) && typeof n.id === "string" && typeof n.title === "string"
      && typeof n.body === "string" && Number.isFinite(n.x) && n.x >= 0 && n.x <= 1
      && Number.isFinite(n.y) && n.y >= 0)
      && new Set(raw.map(n => n.id)).size === raw.length) return raw as Note[];
  } catch { /* Storage may be unavailable in an embedded preview. */ }
}

function Skein() {
  return <svg viewBox="0 0 44 40" fill="none" aria-hidden="true" className={s.skein}>
    <g stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 32C12 31 32 7 32 5C32 1 25 4 18 12C7 24 5 33 10 34C17 37 35 14 36 10C37 5 31 7 24 14C15 23 10 32 13 35C17 40 35 20 38 15C41 10 37 10 31 15C20 24 16 33 19 35C23 38 31 28 38 27L42 27"/>
      <path d="M3 26C11 21 17 7 23 5C29 2 23 12 19 17"/>
    </g>
  </svg>;
}

function Arrow({ diagonal = false }: { diagonal?: boolean }) {
  return <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
    <g transform={diagonal ? "rotate(45 10 10)" : undefined} stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 10h13m-5-5 5 5-5 5"/>
    </g>
  </svg>;
}

function ContourPlate() {
  return <svg className={s.plate} viewBox="0 0 244 120" aria-label="Hand-drawn contour study of a winding river" role="img">
    <g fill="none" stroke="currentColor">{contourLines.map((d, i) =>
      <path key={i} d={d} strokeWidth={i % 4 === 0 ? 1.15 : 0.55} />)}</g>
    <path className={s.riverBank} d={watercourse} fill="none" strokeWidth="6"/>
    <path className={s.river} d={watercourse} fill="none" strokeWidth="2.5"/>
    <path className={s.mapMark} d="m124 79 9 10m-9-2 10-7" fill="none" strokeWidth="2.7" strokeLinecap="round"/>
    <g className={s.compass}><circle cx="21" cy="21" r="11"/><path d="m21 12-3 13 3-3 3 3z"/></g>
  </svg>;
}

function Threads({ notes, plane }: { notes: Note[]; plane: number }) {
  return <svg className={s.threads} viewBox={`0 0 1000 ${plane * 1000}`} preserveAspectRatio="none" aria-hidden="true">
    {notes.slice(1).map((to, i) => {
      const from = notes[i], ax = from.x * 1000, ay = from.y * 1000, bx = to.x * 1000, by = to.y * 1000;
      const sag = Math.min(76, 18 + Math.abs(bx - ax) * 0.115);
      const path = `M${ax},${ay} Q${(ax + bx) / 2},${(ay + by) / 2 + sag * 2} ${bx},${by}`;
      return <g key={from.id + ":" + to.id} fill="none" strokeLinecap="round">
        <path className={s.threadShadow} d={path} transform="translate(2.5 6)" vectorEffect="non-scaling-stroke"/>
        <path className={s.threadEdge} d={path} vectorEffect="non-scaling-stroke"/>
        <path className={s.threadCore} d={path} vectorEffect="non-scaling-stroke"/>
        <path className={s.threadTwist} d={path} vectorEffect="non-scaling-stroke"/>
      </g>;
    })}
    {notes.map(n => <g key={n.id} transform={`translate(${n.x * 1000} ${n.y * 1000})`}>
      <path className={s.knot} d="M-7 0c-8 6 3 13 11 6s2-15-6-10c-4 3-5 9 0 13l10 9" fill="none" vectorEffect="non-scaling-stroke"/>
    </g>)}
  </svg>;
}

function SlipFace({ note }: { note: Note }) {
  if (note.kind === "photo") return <>
    <span className={s.photograph} role="img" aria-label="Black-and-white print of the Snake River winding beneath the Teton Range" style={{ backgroundImage: `url("${tetonPrint}")` }}/>
    <span className={s.photoCaption}><span>{note.title}</span><span className={s.figure}>1942</span></span>
  </>;
  if (note.kind === "map") return <>
    <span className={s.mapHead}><span>Contour study</span><span aria-hidden="true">↗</span></span>
    <ContourPlate/><span className={s.mapTitle}>{note.title}</span>
  </>;
  return <><span className={s.noteType}>{kinds[note.kind]}</span>
    <span className={s.written}>{note.title}</span>
    <span className={s.pencilMark} aria-hidden="true"><svg viewBox="0 0 88 9"><path d="M2 7Q32 1 84 3M15 8q32-4 62-3"/></svg></span>
  </>;
}

type Drag = { id: string; pointerId: number; button: HTMLButtonElement; startX: number; startY: number;
  origin: Point; bounds: { minX: number; maxX: number; minY: number; maxY: number }; width: number;
  unitHeight: number; moved: boolean; next: Point | null; frame: number };

export function PageOne() {
  const modality = useInputModality();
  const [notes, setNotes] = useState<Note[]>(initialNotes);
  const [ready, setReady] = useState(false);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [lifted, setLifted] = useState<string | null>(null);
  const [front, setFront] = useState<string | null>(null);
  const wallRef = useRef<HTMLElement>(null);
  const rigRef = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const suppressedClick = useRef<string | null>(null);
  const drag = useRef<Drag | null>(null);
  const ordered = [...notes].sort(byHeight);
  const plane = 1 + Math.max(0, notes.length - initialNotes.length) * 0.47;
  const editRank = editor ? ordered.findIndex(n => n.id === editor.id) : -1;
  const dialogOpen = editor !== null;

  useLayoutEffect(() => {
    const rig = rigRef.current;
    if (!rig) return;
    const cards = Array.from(rig.querySelectorAll("button"));
    const measure = () => {
      const bottom = rig.getBoundingClientRect().bottom;
      const overhang = Math.max(0, ...cards.map(card => card.getBoundingClientRect().bottom - bottom));
      rig.style.setProperty("--overhang", `${Math.ceil(overhang)}px`);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(rig);
    cards.forEach(card => observer.observe(card));
    return () => observer.disconnect();
  }, [notes]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const mats = getMaterials();
      for (const [name, value] of Object.entries(mats)) wallRef.current?.style.setProperty(`--${name}-tile`, value);
      const saved = restoreNotes();
      if (saved) setNotes(saved);
      setReady(true);
    });
    return () => { cancelAnimationFrame(frame); if (drag.current) cancelAnimationFrame(drag.current.frame); };
  }, []);

  useEffect(() => {
    if (!ready || lifted) return;
    try { localStorage.setItem(storageKey, JSON.stringify(notes)); } catch { /* The board also works in memory. */ }
  }, [notes, ready, lifted]);

  useEffect(() => {
    if (dialogOpen && !dialog.current?.open) {
      dialog.current?.showModal();
      dialog.current?.querySelector("input")?.focus({ preventScroll: true });
    }
  }, [dialogOpen]);

  function edit(button: HTMLElement, note?: Note) {
    opener.current = button;
    setEditor(note ? { id: note.id, title: note.title, body: note.body } : { id: "", title: "", body: "" });
  }

  function move(id: string, point: Point) {
    setNotes(prev => prev.map(n => n.id === id ? { ...n, ...point } : n));
  }

  function reorder(id: string, delta: number) {
    const index = ordered.findIndex(n => n.id === id), neighbor = ordered[index + delta];
    if (!neighbor) return;
    const current = ordered[index];
    const tied = current.y === neighbor.y;
    setNotes(prev => prev.map(n => n.id === current.id ? { ...n, y: neighbor.y + (tied ? delta * 0.001 : 0) }
      : n.id === neighbor.id ? { ...n, y: current.y } : n));
    setAnnouncement(`Moved ${current.title} to position ${index + delta + 1} of ${ordered.length}.`);
  }

  function boundsFor(button: HTMLButtonElement, note: Note) {
    const rect = rigRef.current!.getBoundingClientRect(), card = button.getBoundingClientRect();
    const height = rect.height / plane;
    return { width: rect.width, unitHeight: height, bounds: {
      minX: note.x + (rect.left - card.left + 5) / rect.width, maxX: note.x + (rect.right - card.right - 5) / rect.width,
      minY: note.y + (rect.top - card.top + 5) / height, maxY: plane - 0.08,
    } };
  }

  function startDrag(e: ReactPointerEvent<HTMLButtonElement>, note: Note) {
    if (e.button !== 0 || !e.isPrimary || drag.current) return;
    suppressedClick.current = null;
    const button = e.currentTarget;
    setFront(note.id);
    button.setPointerCapture(e.pointerId);
    drag.current = { id: note.id, pointerId: e.pointerId, button, startX: e.clientX, startY: e.clientY,
      origin: { x: note.x, y: note.y }, ...boundsFor(button, note), moved: false, next: null, frame: 0 };
  }

  function dragNote(e: ReactPointerEvent<HTMLButtonElement>) {
    const d = drag.current;
    if (!d || e.pointerId !== d.pointerId) return;
    const dx = e.clientX - d.startX, dy = e.clientY - d.startY;
    if (!d.moved && Math.hypot(dx, dy) < 4) return;
    if (!d.moved) setLifted(d.id);
    d.moved = true;
    d.next = { x: clamp(d.origin.x + dx / d.width, d.bounds.minX, d.bounds.maxX),
      y: clamp(d.origin.y + dy / d.unitHeight, d.bounds.minY, d.bounds.maxY) };
    if (!d.frame) d.frame = requestAnimationFrame(() => {
      if (d.next) move(d.id, d.next);
      d.frame = 0;
    });
  }

  function finishDrag(e: ReactPointerEvent<HTMLButtonElement>) {
    const d = drag.current;
    if (!d || e.pointerId !== d.pointerId) return;
    cancelAnimationFrame(d.frame);
    if (d.moved && d.next) {
      move(d.id, d.next);
      const rank = notes.map(n => n.id === d.id ? { ...n, ...d.next } : n).sort(byHeight).findIndex(n => n.id === d.id);
      setAnnouncement(`Note placed at position ${rank + 1} of ${notes.length}.`);
      suppressedClick.current = d.id;
    }
    drag.current = null;
    if (d.button.hasPointerCapture(d.pointerId)) d.button.releasePointerCapture(d.pointerId);
    setLifted(null);
  }

  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editor || !editor.title.trim()) return;
    const title = editor.title.trim(), body = editor.body.trim();
    if (editor.id) setNotes(prev => prev.map(n => n.id === editor.id ? { ...n, title, body } : n));
    else {
      const id = crypto.randomUUID();
      const note: Note = { id, kind: "slip", title, body,
        x: notes.length % 2 ? 0.68 : 0.32, y: Math.max(plane, ordered.at(-1)!.y + 0.28) + 0.09 };
      setNotes(prev => [...prev, note]);
      setAnnouncement(`Pinned ${title}. Position ${notes.length + 1} in the manuscript.`);
      requestAnimationFrame(() => {
        const added = document.getElementById(`tw-${id}`);
        added?.focus({ preventScroll: true });
        added?.scrollIntoView({ block: "center", behavior: "instant" });
      });
    }
    dialog.current?.close();
  }

  return <div className={`${s.page} ${fontVarsClass}`} data-input-modality={modality}>
    <main ref={wallRef} className={s.studio}>
      <section className={s.wall} id="tw-board" aria-label="Threadwork pinboard">
        <header className={s.header}>
          <a href="#tw-board" className={s.brand} aria-label="Threadwork pinboard"><Skein/>Threadwork</a>
          <nav className={s.nav} aria-label="Studio"><a href="#tw-board" className={s.activeNav}>Pinboard</a><a href="#tw-manuscript">Manuscript <Arrow diagonal/></a></nav>
        </header>
        <div className={s.worktop}>
          <div className={s.intro}>
            <div className={s.poster}>
              <i className={s.tape} aria-hidden="true"/>
              <div className={s.posterFace}>
                <svg className={s.star} viewBox="0 0 52 53" aria-hidden="true"><path d="m21 1 7 1-1 17 12-13 6 5-13 13 18-1v8l-18-1 12 13-6 5-12-14 1 18-8-1 2-18L7 45l-5-6 15-12-17 1 1-8 17 2L6 9l6-5 10 14z"/></svg>
                <h1><span>Follow <small>the</small></span>{" "}<em>thread.</em></h1>
                <p>A second brain for the things you notice.<br className={s.desktopBreak}/> Pin your notes and see what connects.</p>
                <button type="button" className={s.action} onClick={e => edit(e.currentTarget)}><span aria-hidden="true">+</span> Pin a thought</button>
              </div>
            </div>
            <span className={s.pencilHint} aria-hidden="true">Pull a note to change the story.
              <svg viewBox="0 0 74 31"><path d="M2 25C30 32 47 28 66 7m-13 1q9 0 15-5l-2 12"/></svg>
            </span>
          </div>
          <p id="tw-help" className={s.sr}>Drag notes into reading order, from top to bottom. Use the up and down arrow keys to reorder, left and right to move sideways, or open a note for controls.</p>
          <div ref={rigRef} className={s.rig} style={{ "--plane": plane } as CSSProperties} role="group" aria-label="Movable notes" aria-describedby="tw-help">
            {notes.map(n => {
              const pos = { left: `${n.x * 100}%`, top: `${n.y / plane * 100}%` };
              return <button type="button" key={n.id} id={`tw-${n.id}`}
                className={`${s.card} ${s[n.kind]}`} style={pos} data-front={front === n.id} data-lifted={lifted === n.id} aria-label={`Open ${kinds[n.kind]}: ${n.title}`} aria-describedby="tw-help" onFocus={() => setFront(n.id)}
                onPointerDown={e => startDrag(e, n)} onPointerMove={dragNote}
                onPointerUp={finishDrag} onPointerCancel={finishDrag} onLostPointerCapture={finishDrag}
                onKeyDown={e => {
                  if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
                  e.preventDefault();
                  if (e.key === "ArrowUp" || e.key === "ArrowDown") reorder(n.id, e.key === "ArrowUp" ? -1 : 1);
                  else { const { bounds } = boundsFor(e.currentTarget, n); move(n.id, {
                    x: clamp(n.x + (e.key === "ArrowLeft" ? -0.04 : 0.04), bounds.minX, bounds.maxX), y: n.y }); }
                }}
                onClick={e => { if (e.detail && suppressedClick.current === n.id) { suppressedClick.current = null; return; } edit(e.currentTarget, n); }}>
                <SlipFace note={n}/>
              </button>;
            })}
            <Threads notes={ordered} plane={plane}/>
            {ordered.map(n => <span key={n.id} aria-hidden="true" className={`${s.pin} ${n.kind === "map" || n.kind === "observation" ? s.brass : ""}`}
              style={{ left: `${n.x * 100}%`, top: `${n.y / plane * 100}%` }}/>)}
          </div>
        </div>
        <footer className={s.boardFoot}><span className={s.count}><i aria-hidden="true"/> {notes.length} notes <b aria-hidden="true">/</b> {Math.max(0, notes.length - 1)} threads</span>
          <a href="#tw-manuscript">Read the manuscript <Arrow diagonal/></a></footer>
      </section>
      <section id="tw-manuscript" className={s.manuscript} aria-labelledby="tw-draft-title">
        <div className={s.folio}>
          <div className={s.folioHead}><span>Threadwork</span><span>Working manuscript</span></div>
          <h2 id="tw-draft-title">On noticing a river</h2>
          <p className={s.draftIntro}>A draft in pin order, read from the top of the wall down.</p>
          <ol className={s.outline}>{ordered.map((n, i) => <li key={n.id}><span className={s.folioNumber} aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
            <div><h3><button type="button" className={s.editLine} onClick={e => edit(e.currentTarget, n)} aria-label={`Edit note: ${n.title}`}>{n.title}</button></h3>{n.body && <p>{n.body}</p>}
              {n.kind === "photo" && <a className={s.credit} href="https://www.archives.gov/research/still-pictures/highlights/the-tetons-snake-river">Ansel Adams, 1942 · National Archives ↗</a>}</div>
          </li>)}</ol>
          <a className={s.back} href="#tw-board">↑ Back to the board</a>
        </div>
      </section>
      <dialog ref={dialog} className={s.dialog} aria-labelledby="tw-editor-title" onClose={() => { setEditor(null); opener.current?.focus({ preventScroll: true }); }}>
        {editor && <form onSubmit={save}>
          <div className={s.dialogHead}><h2 id="tw-editor-title">{editor.id ? "Pinned thought" : "Pin a thought"}</h2>
            <button type="button" className={s.close} aria-label="Close note" onClick={() => dialog.current?.close()}>×</button></div>
          <label htmlFor="tw-note-title">Note title</label>
          <input id="tw-note-title" maxLength={100} required value={editor.title} onChange={e => setEditor({ ...editor, title: e.target.value })}/>
          <label htmlFor="tw-note-body">Manuscript text <span>(optional)</span></label>
          <textarea id="tw-note-body" rows={4} value={editor.body} onChange={e => setEditor({ ...editor, body: e.target.value })}/>
          {editRank >= 0 && <div className={s.orderTools}><span>Position {editRank + 1} of {notes.length}</span>
            <div><button type="button" disabled={!editRank} onClick={() => reorder(editor.id, -1)}>↑ Earlier</button>
              <button type="button" disabled={editRank === notes.length - 1} onClick={() => reorder(editor.id, 1)}>↓ Later</button></div></div>}
          <button type="submit" className={s.action} disabled={!editor.title.trim()}>{editor.id ? "Save note" : "Pin to the wall"} <Arrow/></button>
        </form>}
      </dialog>
    </main>
    <p className={s.sr} aria-live="polite" aria-atomic="true">{announcement}</p>
    <IterationSwitcher current={1} theme="light" label="Cork Pinboard"/>
  </div>;
}
