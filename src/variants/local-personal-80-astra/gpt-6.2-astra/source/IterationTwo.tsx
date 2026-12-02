"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent, PointerEvent } from "react";
import { fontVarsClass } from "./fonts";
import { IterationSwitcher, useInputModality } from "./IterationSwitcher";
import { coordinates, initialNotes, neighbors, readStars, saveStar } from "./iter2-atlas";
import type { Point, StarNote } from "./iter2-atlas";
import { createSky } from "./iter2-sky";
import type { Sky } from "./iter2-sky";
import { nebulaPlate } from "./iter2-nebula";
import s from "./IterationTwo.module.css";

type GlyphName = "rose" | "orbit" | "arrow" | "down" | "plus" | "minus" | "home" | "cross" | "close" | "book";
function Glyph({ name, size = 18 }: { name: GlyphName; size?: number }) {
  const paths: Record<GlyphName, React.ReactNode> = {
    rose: <><circle cx="12" cy="12" r="8.7" strokeWidth=".65" /><path d="m12 0 1.6 8.9L20 4l-4.7 6.3L24 12l-8.7 1.6L20 20l-6.4-4.8L12 24l-1.7-8.8L4 20l4.7-6.4L0 12l8.7-1.7L4 4l6.3 4.9Z" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1.65" fill="var(--night)" stroke="none" /></>,
    orbit: <><circle cx="12" cy="12" r="5" /><ellipse cx="12" cy="12" rx="11" ry="3.2" transform="rotate(-33 12 12)" /><circle cx="20.6" cy="5.9" r="1.4" fill="currentColor" /></>,
    arrow: <path d="M4 12h15m-6-6 6 6-6 6" />,
    down: <path d="M6 6l12 12M7 18h11V7" />,
    plus: <path d="M12 5v14M5 12h14" />,
    minus: <path d="M5 12h14" />,
    home: <><circle cx="12" cy="12" r="6" /><circle cx="12" cy="12" r="1.3" fill="currentColor" /><path d="M12 2v3m0 14v3M2 12h3m14 0h3" /></>,
    cross: <><path d="M3 12h18M12 3v18M3 12l3-3m-3 3 3 3m15-3-3-3m3 3-3 3M12 3 9 6m3-3 3 3m-3 15-3-3m3 3 3-3" /></>,
    close: <path d="m6 6 12 12m0-12L6 18" />,
    book: <><path d="M5 5h14M5 12h14M5 19h14" /><path d="M2 5h.1M2 12h.1M2 19h.1" strokeWidth="2" /></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function stamp(date: string) {
  return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(date));
}

export function PageTwo() {
  const modality = useInputModality();
  const [personal, setPersonal] = useState<StarNote[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [dragMode, setDragMode] = useState<"orbit" | "pan" | "zoom">("orbit");
  const [placing, setPlacing] = useState(false);
  const [dialogMode, setDialogMode] = useState<"guide" | "note">("guide");
  const [position, setPosition] = useState<Point>({ x: 0, y: 0, z: 0 });
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const [registerId, setRegisterId] = useState(initialNotes[1].id);
  const [text, setText] = useState("");
  const [body, setBody] = useState("");
  const view = useRef<HTMLCanvasElement>(null);
  const plate = useRef<HTMLDivElement>(null);
  const hero = useRef<HTMLElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const labelPlane = useRef<HTMLDivElement>(null);
  const pins = useRef(new Map<string, HTMLButtonElement>());
  const sky = useRef<Sky | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const detail = useRef<HTMLHeadingElement>(null);
  const entry = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; moved: number; mode: "orbit" | "pan" | "zoom" } | null>(null);
  const notes = [...initialNotes, ...personal];
  const current = notes.find(n => n.id === selected);
  const catalog = notes.find(n => n.id === registerId) ?? initialNotes[1];
  const catalogCoords = coordinates(catalog);
  const listed = notes.filter(n => (n.title + " " + n.body).toLowerCase().includes(query.trim().toLowerCase()));

  useEffect(() => {
    const sync = () => setPersonal(readStars());
    sync();
    window.addEventListener("storage", sync);
    if (!view.current || !plate.current || !hero.current || !labelPlane.current) return;
    const engine = createSky(view.current, plate.current, hero.current, labelPlane.current, pins.current);
    sky.current = engine;
    return () => { engine.dispose(); sky.current = null; window.removeEventListener("storage", sync); };
  }, []);
  useEffect(() => { sky.current?.scene([...initialNotes, ...personal], selected); }, [personal, selected]);

  function visit(note: StarNote) {
    setStatus(""); setPlacing(false); setSelected(note.id); setRegisterId(note.id);
    sky.current?.fly(note);
  }
  function overview(focus = false) {
    setStatus(""); setPlacing(false); setSelected(null); sky.current?.reset();
    if (focus) requestAnimationFrame(() => entry.current?.focus({ preventScroll: true }));
  }
  function plant() {
    setPlacing(true); setStatus("");
    viewport.current?.focus({ preventScroll: true });
  }
  function openModal(mode: "guide" | "note", trigger: HTMLElement | null, point?: Point) {
    opener.current = trigger; setDialogMode(mode);
    if (point) { setPosition(point); setText(""); setBody(""); }
    dialog.current?.showModal();
    requestAnimationFrame(() => {
      const target = dialog.current?.querySelector<HTMLElement>(mode === "note" ? "input" : "button");
      target?.focus({ preventScroll: true });
    });
  }
  function choose(px?: number, py?: number) {
    if (sky.current) openModal("note", viewport.current, sky.current.locate(px, py));
  }
  function commit(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    const closest = [...notes].sort((a, b) =>
      Math.hypot(a.x-position.x, a.y-position.y, a.z-position.z) - Math.hypot(b.x-position.x, b.y-position.y, b.z-position.z))[0];
    const note: StarNote = { ...position, id: crypto.randomUUID(), title: text.trim(), body: body.trim(), date: new Date().toISOString(), links: [selected ?? closest.id] };
    let saved = true;
    try { saveStar(note); } catch { saved = false; }
    setPersonal(list => [...list, note]); setQuery(""); visit(note);
    setStatus(saved ? "Star saved on this device." : "Star added for this visit. Device storage is unavailable.");
    opener.current = null; dialog.current?.close();
    requestAnimationFrame(() => detail.current?.focus({ preventScroll: true }));
  }

  function pointerDown(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0 || !e.isPrimary) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0, mode: e.altKey ? "zoom" : e.shiftKey ? "pan" : dragMode };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function pointerMove(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    d.moved += Math.hypot(dx, dy); d.x = e.clientX; d.y = e.clientY;
    if (d.moved <= 3) return;
    if (d.mode === "zoom") sky.current?.zoom(Math.exp(-dy * .008));
    else sky.current?.drag(dx, dy, d.mode === "pan");
  }
  function pointerUp(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (d?.id !== e.pointerId) return;
    drag.current = null;
    if (placing && d.moved < 6) {
      const box = (view.current ?? e.currentTarget).getBoundingClientRect(); choose(e.clientX - box.left, e.clientY - box.top);
    }
  }
  function keyView(e: KeyboardEvent<HTMLDivElement>) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const dirs: Record<string, [number, number]> = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] };
    if (dirs[e.key]) { e.preventDefault(); sky.current?.drag(...dirs[e.key], e.shiftKey); }
    else if (["+", "=", "-"].includes(e.key)) { e.preventDefault(); sky.current?.zoom(e.key === "-" ? 1 / 1.15 : 1.15); }
    else if (e.key === "Home" || e.key === "Escape") { e.preventDefault(); overview(true); }
    else if (placing && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); choose(); }
  }
  function returnToSky(note: StarNote) {
    visit(note);
    hero.current?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    requestAnimationFrame(() => detail.current?.focus({ preventScroll: true }));
  }

  return <div className={`${s.page} ${fontVarsClass}`} data-input-modality={modality}>
    <div className={s.skyBackdrop} aria-hidden="true">
      <div className={s.plate} ref={plate} style={{ backgroundImage: `url("${nebulaPlate}")` }} />
      <canvas className={s.sky} ref={view} />
    </div>
    <section className={s.hero} ref={hero} aria-label="Sidereal observatory" data-placing={placing}>
      <div className={s.viewport} ref={viewport} data-mode={dragMode} tabIndex={0} role="group" aria-label="Sky camera. Arrow keys to orbit, Shift and arrows to pan, plus and minus to zoom, Home to reset."
        onKeyDown={keyView} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp}
        onPointerCancel={() => { drag.current = null; }} onLostPointerCapture={() => { drag.current = null; }} />
      <header className={s.header}>
        <a className={s.brand} href="#sidereal-sky" onClick={e => { e.preventDefault(); overview(true); }}>
          <Glyph name="rose" size={34} />Sidereal
        </a>
        <nav className={s.nav} aria-label="Atlas navigation">
          <a href="#sidereal-index">Star index <Glyph name="down" size={15} /></a>
          <button type="button" aria-label="Open sky controls" title="Sky controls" onClick={e => openModal("guide", e.currentTarget)}><Glyph name="orbit" size={21} /></button>
        </nav>
      </header>
      <div ref={labelPlane} className={s.pins} inert={placing}>
        {notes.map((note, i) => <button key={note.id} type="button" className={s.pin}
          ref={el => { if (el) pins.current.set(note.id, el); else pins.current.delete(note.id); }}
          aria-label={`Visit star note: ${note.title}`} aria-pressed={selected === note.id}
          data-tone={i % 3} data-feature={i === 1}
          onFocus={e => { if (e.currentTarget.matches(":focus-visible")) visit(note); }} onClick={() => visit(note)}>
          <span className={s.starHit}><span className={s.starCore} /></span>
          <span className={s.starLabel}>{note.title}<small>{coordinates(note).ra}</small></span>
        </button>)}
      </div>
      <div className={s.copy} id="sidereal-sky" data-view={placing ? "place" : current ? "read" : "home"}>
        {placing ? <>
          <span className={s.readout}><Glyph name="plus" size={16} /> New star</span>
          <h2>Choose a patch of sky.</h2>
          <p>Tap where this thought belongs, or plant it at the crosshair.</p>
          <div className={s.actions}><button className={s.primary} onClick={() => choose()}>Use crosshair <Glyph name="plus" /></button><button className={s.quiet} onClick={() => overview(true)}>Cancel</button></div>
        </> : current ? <>
          <button className={s.back} onClick={() => overview(true)}>← &nbsp;Open sky</button>
          <h2 ref={detail} tabIndex={-1}>{current.title}</h2>
          <p>{current.body || "A thought marked in the sky."}</p>
          <div className={s.readout}>{coordinates(current).distance} ly <span>·</span> {stamp(current.date)}</div>
          <div className={s.related} aria-label="Linked star notes">{neighbors(current, notes).map(n => <button key={n.id} onClick={() => visit(n)}><Glyph name="orbit" size={15} /> {n.title}</button>)}</div>
          <button className={s.quiet} onClick={plant}><Glyph name="plus" size={15} /> Plant a linked star</button>
          {status && <small className={s.saveStatus} aria-hidden="true">{status}</small>}
        </> : <>
          <h1>A sky for<br />your mind.</h1>
          <p>A second brain for your notes and ideas.<br className={s.desktopBreak} /> Keep a thought. Find its constellation.</p>
          <div className={s.actions}><button ref={entry} className={s.primary} onClick={() => visit(initialNotes[1])}>Explore the atlas <Glyph name="arrow" size={18} /></button>
            <button className={s.quiet} onClick={plant}><Glyph name="plus" size={18} /> Plant a star</button></div>
        </>}
      </div>
      {placing && <span className={s.reticle} aria-hidden="true">＋</span>}
      <div className={s.instruments}>
        <label className={s.orbitHint}><Glyph name="cross" size={17} />
          <select aria-label="Camera drag mode" value={dragMode} onChange={e => setDragMode(e.target.value as typeof dragMode)}>
            <option value="orbit">Drag to orbit</option><option value="pan">Drag to pan</option><option value="zoom">Drag to zoom</option>
          </select><span aria-hidden="true">⌄</span>
        </label>
        <div className={s.zoom} aria-label="Camera controls">
          <button aria-label="Zoom out" onClick={() => sky.current?.zoom(1 / 1.18)}><Glyph name="minus" size={16} /></button>
          <button aria-label="Reset sky view" title="Reset sky view" onClick={() => overview()}><Glyph name="home" size={17} /></button>
          <button aria-label="Zoom in" onClick={() => sky.current?.zoom(1.18)}><Glyph name="plus" size={16} /></button>
        </div>
      </div>
    </section>
    <section className={s.register} id="sidereal-index" aria-labelledby="sidereal-register">
      <div className={s.regHeading}><h2 id="sidereal-register">Star index<span>.</span></h2><span className={s.count}>{notes.length} stars in the atlas</span></div>
      <div className={s.regColumns}><div className={s.list}>
        <label className={s.search}><Glyph name="book" size={17} /><input type="search" aria-label="Search star notes" placeholder="Find a thought…" value={query} onChange={e => setQuery(e.target.value)} /></label>
        {listed.map(note => <button className={s.row} key={note.id} aria-pressed={catalog.id === note.id} onClick={() => setRegisterId(note.id)}>
          <span className={s.listStar}>✦</span><span>{note.title}</span><small>{coordinates(note).ra}</small><Glyph name="arrow" size={16} />
        </button>)}
        {listed.length === 0 && <p className={s.empty}>No stars match “{query}”. <button onClick={() => setQuery("")}>Clear search</button></p>}
      </div>
      <article className={s.record}>
        <div className={s.readout}><Glyph name="orbit" size={19} /> {catalogCoords.ra} <span>/</span> {catalogCoords.dec}</div>
        <h3>{catalog.title}</h3><p>{catalog.body || "A thought marked in the sky."}</p>
        <span className={s.date}>{stamp(catalog.date)} · {catalogCoords.distance} light-years</span>
        <h4>Orbital links</h4><div className={s.related}>{neighbors(catalog, notes).map(n => <button key={n.id} onClick={() => setRegisterId(n.id)}>✧ &nbsp;{n.title}</button>)}</div>
        <button className={s.quiet} onClick={() => returnToSky(catalog)}>Locate in sky <Glyph name="orbit" size={18} /></button>
      </article></div>
    </section>
    <p className={s.sr} role="status">{status}</p>
    <dialog ref={dialog} className={s.dialog} aria-labelledby="sidereal-dialog-title" onClose={() => opener.current?.focus({ preventScroll: true })}>
      <button type="button" className={s.dialogClose} aria-label="Close dialog" onClick={() => dialog.current?.close()}><Glyph name="close" /></button>
      {dialogMode === "guide" ? <><Glyph name="orbit" size={32} /><h2 id="sidereal-dialog-title">Sky controls</h2>
        <dl className={s.guide}><dt>Orbit</dt><dd>Drag or use arrow keys</dd><dt>Pan</dt><dd>Hold Shift and drag or use arrows</dd><dt>Zoom</dt><dd>Use + and −, or choose Drag to zoom and drag vertically</dd><dt>Visit a star</dt><dd>Click or Tab to its name</dd><dt>Return home</dt><dd>Focus the sky and press Home</dd></dl>
      </> : <form onSubmit={commit}>
        <span className={s.readout}><Glyph name="rose" size={20} /> {coordinates(position).ra} / {coordinates(position).dec}</span>
        <h2 id="sidereal-dialog-title">Plant a star.</h2>
        <label>Note title<input required maxLength={80} value={text} placeholder="Name this thought" onChange={e => setText(e.target.value)} /></label>
        <label>Observation <span>(optional)</span><textarea rows={3} maxLength={2400} value={body} onChange={e => setBody(e.target.value)} /></label>
        <button className={s.primary} disabled={!text.trim()}>Plant in the atlas <Glyph name="plus" /></button>
      </form>}
    </dialog>
    <IterationSwitcher current={2} theme="dark" label="Milky Way" />
  </div>;
}
