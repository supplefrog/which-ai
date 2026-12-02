"use client";

import {
  memo,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import Image from "next/image";
import { fontVarsClass } from "./fonts";
import { IterationSwitcher, useInputModality } from "./IterationSwitcher";
import {
  angles,
  camera,
  createPavilionRenderer,
  dot,
  nearestChamber,
  pavilion,
  pavilionArt,
  pigments,
  turnDistance,
} from "./iter5-pavilion";
import type { Point } from "./iter5-pavilion";
import { inscribe, sampleNotes, snapshotNotes, subscribeNotes } from "./iter5-inscriptions";
import type { Inscription } from "./iter5-inscriptions";
import s from "./IterationFive.module.css";

const chambers = [
  {
    name: "Oculus",
    kind: "Observations",
    roman: "I",
    description: "A room for things you notice before you know why they matter.",
  },
  {
    name: "Passage",
    kind: "Connections",
    roman: "II",
    description: "Keep the thread between a new idea and something you already know.",
  },
  {
    name: "Vault",
    kind: "Recollections",
    roman: "III",
    description: "Give the thoughts you want to come back to a permanent address.",
  },
] as const;

function Arrow({ direction = "right" }: { direction?: "right" | "left" | "down" | "out" }) {
  return (
    <svg className={s.arrow} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <g
        transform={`rotate(${{ right: 0, left: 180, down: 90, out: -45 }[direction]} 12 12)`}
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="square"
        strokeLinejoin="miter"
      >
        <path d="M3 12h17M13 5l7 7-7 7" />
      </g>
    </svg>
  );
}

function Mark() {
  return (
    <svg className={s.mark} viewBox="0 0 36 36" fill="currentColor" aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M1 28.7 17.8 1l16.9 27.7h-6.4L17.8 11.3 7.4 28.7H1Zm9.4 0 7.4-12.4 7.6 12.4h-5.1l-2.5-4.1-2.4 4.1h-5ZM1 31h33.7v3.1H1Z"
      />
    </svg>
  );
}

const Motes = memo(function Motes() {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const animations = Array.from(svg.children).map((el, i) =>
      el.animate(
        [{ transform: "translate(0,0)" }, { transform: `translate(${7 + i * 4}px,${-10 - i * 3}px)` }],
        {
          duration: 11500 + i * 2600,
          iterations: Infinity,
          direction: "alternate",
          easing: "ease-in-out",
        },
      ),
    );
    let visible = false;
    const sync = () =>
      animations.forEach((a) => {
        if (visible && !media.matches && !document.hidden) a.play();
        else a.pause();
      });
    const observer = new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      sync();
    });
    observer.observe(svg);
    media.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      observer.disconnect();
      media.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      animations.forEach((a) => a.cancel());
    };
  }, []);
  return (
    <svg ref={ref} className={s.motes} viewBox="0 0 400 270" aria-hidden="true">
      {[0, 1, 2].map((layer) => (
        <g key={layer} fill="#fff1c9" opacity={0.37 + layer * 0.08}>
          {Array.from({ length: 12 }, (_, i) => (
            <circle
              key={i}
              cx={12 + ((i * 89 + layer * 53) % 369)}
              cy={13 + ((i * i * 43 + layer * 91) % 245)}
              r={0.38 + ((i + layer) % 3) * 0.21}
            />
          ))}
        </g>
      ))}
    </svg>
  );
});

function printFaces(angle: number, selected: number, counts: Point) {
  const c = camera(1000, 800, angle);
  const sun: Point = [-0.45, 0.7, 0.55];
  return pavilion
    .filter((f) => dot(f.normal, c.depth) > 0.002 && (f.slot === undefined || f.slot < counts[f.wing]))
    .map((f) => {
      const shifted = f.points.map(
        (p) => p.map((v, i) => v + (f.wing === selected ? f.travel[i] : 0)) as Point,
      );
      const coords = shifted.map((p) => [dot(p, c.right), -dot(p, c.up)]);
      const light = 0.5 + Math.max(0, dot(f.normal, sun)) * 0.6;
      const hex = pigments[f.material === 6 ? 3 : f.material];
      const color =
        "rgb(" +
        [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * light)).join(",") +
        ")";
      return {
        d: "M" + coords.map((pt) => pt.map((n) => n.toFixed(3)).join(" ")).join("L") + "Z",
        color,
        z: shifted.reduce((z, p) => z + dot(p, c.depth), 0) / 4,
      };
    })
    .sort((a, b) => a.z - b.z);
}

function PrintPavilion({ angle, selected, counts }: { angle: number; selected: number; counts: Point }) {
  const shadowId = useId();
  return (
    <svg className={s.print} viewBox="-4 -7 8 8" aria-hidden="true">
      <defs>
        <radialGradient id={shadowId}>
          <stop offset=".4" stopColor="#523e2c" stopOpacity=".32" />
          <stop offset="1" stopColor="#523e2c" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx=".4" cy=".12" rx="3.55" ry=".83" fill={`url(#${shadowId})`} />
      {printFaces(angle, selected, counts).map((f, i) => (
        <path key={i} d={f.d} fill={f.color} stroke={f.color} strokeWidth=".006" />
      ))}
    </svg>
  );
}

type Target = { angle: number; selected: number };
function Pavilion({
  target,
  counts,
  lines,
  onOrbit,
  onStep,
  onEnter,
}: {
  target: Target;
  counts: Point;
  lines: readonly string[];
  onOrbit: (angle: number) => void;
  onStep: (dir: number) => void;
  onEnter: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engine = useRef<{ aim: (target: Target) => void } | null>(null);
  const drag = useRef<{ id: number; x: number; angle: number; moved: boolean } | null>(null);
  const swallowClick = useRef(false);
  const latest = useRef<Target>(target);
  const displayedAngle = useRef(target.angle);
  const plateCounts = useRef(counts);
  const inscriptions = useRef(lines);
  const [live, setLive] = useState(false);
  useEffect(() => {
    latest.current = target;
    plateCounts.current = counts;
    inscriptions.current = lines;
    engine.current?.aim(target);
  }, [target, counts, lines]);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let angle = latest.current.angle;
    const opened: Point = [0, 0, 0];
    opened[latest.current.selected] = 1;
    let raf = 0,
      prev = 0,
      nextDraw = 0,
      w = 0,
      h = 0,
      onScreen = false,
      disposed = false;
    let renderer = createPavilionRenderer(canvas, requestFrame);
    function frame(now: number) {
      raf = 0;
      if (disposed || !onScreen || document.hidden || !renderer || !w || !h) return;
      if (prev && !motion.matches && now < nextDraw - 0.4) {
        requestFrame();
        return;
      }
      const interval = 1000 / 60;
      nextDraw = prev ? Math.max(now, nextDraw + interval) : now + interval;
      const target = latest.current;
      const t = motion.matches ? 1 : 1 - Math.exp(-Math.min(50, prev ? now - prev : 16) / 95);
      prev = now;
      const delta = turnDistance(angle, target.angle);
      angle += Math.abs(delta) < 0.001 ? delta : delta * t;
      for (let i = 0; i < 3; i++) {
        const d = Number(i === target.selected) - opened[i];
        opened[i] += Math.abs(d) < 0.001 ? d : d * t;
      }
      displayedAngle.current = angle;
      renderer.draw(w, h, angle, opened, plateCounts.current, inscriptions.current);
      setLive(true);
      if (
        Math.abs(turnDistance(angle, target.angle)) > 0.0001 ||
        opened.some((v, i) => Math.abs(v - Number(i === target.selected)) > 0.0001)
      )
        requestFrame();
      else prev = 0;
    }
    function requestFrame() {
      if (!raf && !disposed && onScreen && !document.hidden && renderer)
        raf = requestAnimationFrame(frame);
    }
    function pause() {
      cancelAnimationFrame(raf);
      raf = 0;
      prev = 0;
    }
    function visible() {
      if (document.hidden) pause();
      else requestFrame();
    }
    function lost(e: Event) {
      e.preventDefault();
      pause();
      renderer?.dispose();
      renderer = null;
      setLive(false);
    }
    function restored() {
      renderer = createPavilionRenderer(canvas!, requestFrame);
      requestFrame();
    }
    const size = new ResizeObserver((entries) => {
      const box = entries[0].contentRect;
      w = box.width;
      h = box.height;
      requestFrame();
    });
    const observer = new IntersectionObserver(
      (entries) => {
        onScreen = entries[0].isIntersecting && entries[0].intersectionRatio >= 0.001;
        if (onScreen) requestFrame();
        else pause();
      },
      { threshold: [0, 0.001] },
    );
    size.observe(canvas);
    observer.observe(canvas);
    engine.current = { aim: requestFrame };
    motion.addEventListener("change", requestFrame);
    document.addEventListener("visibilitychange", visible);
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", restored);
    return () => {
      disposed = true;
      pause();
      renderer?.dispose();
      size.disconnect();
      observer.disconnect();
      engine.current = null;
      document.removeEventListener("visibilitychange", visible);
      motion.removeEventListener("change", requestFrame);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restored);
    };
  }, []);
  function pointerDown(e: ReactPointerEvent<HTMLButtonElement>) {
    if (!e.isPrimary || e.button !== 0) return;
    drag.current = {
      id: e.pointerId,
      x: e.clientX,
      angle: live ? displayedAngle.current : target.angle,
      moved: false,
    };
    swallowClick.current = false;
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function pointerMove(e: ReactPointerEvent<HTMLButtonElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 4) d.moved = true;
    if (d.moved) onOrbit(d.angle - dx * 0.009);
  }
  function finish(e: ReactPointerEvent<HTMLButtonElement>) {
    if (drag.current?.id !== e.pointerId) return;
    swallowClick.current = drag.current.moved;
    drag.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
  }
  return (
    <>
      {!live && <PrintPavilion angle={target.angle} selected={target.selected} counts={counts} />}
      <canvas ref={canvasRef} className={s.canvas} aria-hidden="true" />
      <button
        className={s.orbit}
        type="button"
        aria-label={`Open the ${chambers[target.selected].name} chamber. Drag to orbit, or use the left and right arrow keys.`}
        onPointerDown={pointerDown}
        onPointerMove={pointerMove}
        onPointerUp={finish}
        onPointerCancel={finish}
        onLostPointerCapture={finish}
        onClick={(e) => {
          if (e.detail === 0 || !swallowClick.current) onEnter();
          swallowClick.current = false;
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            onStep(e.key === "ArrowRight" ? 1 : -1);
          }
        }}
      />
    </>
  );
}

function Hero({
  target,
  counts,
  lines,
  onOrbit,
  onStep,
  onEnter,
  onCapture,
}: {
  target: Target;
  counts: Point;
  lines: readonly string[];
  onOrbit: (angle: number) => void;
  onStep: (dir: number) => void;
  onEnter: () => void;
  onCapture: () => void;
}) {
  const ch = chambers[target.selected];
  return (
    <section className={s.hero} aria-label="Strata memory pavilion">
      <Image
        className={s.land}
        src={`${pavilionArt}/iter5-desert-horizon.webp`}
        alt=""
        width={1536}
        height={1024}
        loading="eager"
        fetchPriority="high"
        unoptimized
      />
      <header className={s.header}>
        <div className={s.signature}>
          <Mark />
          <span>Memory Pavilion</span>
        </div>
        <nav className={s.nav} aria-label="Pavilion">
          <button type="button" onClick={onEnter}>
            Chamber index <Arrow direction="down" />
          </button>
          <button type="button" onClick={onCapture}>
            Inscribe a note <Arrow direction="out" />
          </button>
        </nav>
      </header>
      <h1 className={s.wordmark}>
        <span className={s.sr}>Strata</span>
        <svg viewBox="0 0 1000 198" preserveAspectRatio="none" aria-hidden="true">
          <text x="0" y="184" textLength="994" lengthAdjust="spacingAndGlyphs">
            STRATA
          </text>
        </svg>
      </h1>
      <Pavilion
        target={target}
        counts={counts}
        lines={lines}
        onOrbit={onOrbit}
        onStep={onStep}
        onEnter={onEnter}
      />
      <Motes />
      <div className={s.grain} aria-hidden="true" />
      <div className={s.intro}>
        <h2>Room to think.</h2>
        <p>
          A spatial notebook for the things you notice, the ideas you connect, and the thoughts you keep.
        </p>
        <button type="button" className={s.enter} onClick={onEnter}>
          Enter the pavilion <Arrow direction="down" />
        </button>
      </div>
      <div className={s.specimen}>
        <span className={s.leader} aria-hidden="true" />
        <span className={s.figure}>Fig. 0{target.selected + 1}</span>
        <button type="button" onClick={onEnter}>
          The {ch.name} <Arrow direction="out" />
        </button>
      </div>
      <div className={s.orbitControls}>
        <svg className={s.orbitIcon} viewBox="0 0 29 25" fill="none" aria-hidden="true">
          <ellipse
            cx="14"
            cy="14"
            rx="12"
            ry="4.6"
            transform="rotate(-18 14 14)"
            stroke="currentColor"
          />
          <path d="M14 2v14m-3-11 3-3 3 3" stroke="currentColor" />
          <circle cx="14" cy="15" r="1.7" fill="currentColor" />
        </svg>
        <span>Drag to orbit</span>
        <button type="button" onClick={() => onStep(-1)} aria-label="Previous chamber">
          <Arrow direction="left" />
        </button>
        <button type="button" onClick={() => onStep(1)} aria-label="Next chamber">
          <Arrow />
        </button>
      </div>
    </section>
  );
}

function SectionDrawing({ room, plates }: { room: number; plates: number }) {
  const ch = chambers[room];
  return (
    <figure className={s.survey}>
      <svg
        viewBox="0 0 510 330"
        role="img"
        aria-label={`Architectural section through the ${ch.name} with its memory plate highlighted`}
      >
        <defs>
          <pattern id="st5-cut" width="7" height="7" patternUnits="userSpaceOnUse">
            <path d="m-2 2 4-4m-2 9 7-7m-2 9 4-4" stroke="#c0a38a" strokeWidth=".65" />
          </pattern>
          <pattern id="st5-iron" width="4" height="5" patternUnits="userSpaceOnUse">
            <path d="M1 0v5" stroke="#dba17b" strokeWidth=".6" />
          </pattern>
        </defs>
        <g className={s.surveyGrid} strokeWidth=".6" fill="none">
          <path
            d="M34 280h448M61 263h390M102 72h308M69 186h381M137 39v253m93-274v274m94-259v252m54-249v250"
            strokeDasharray="4 6"
          />
          <path d="M90 67v203m-5-198h12m-12 192h12m38 33h241m-237-6v11m185-11v11m50-11v11" />
          <circle cx="230" cy="128" r="84" strokeDasharray="2 6" />
        </g>
        <g stroke="#d6bda3" strokeWidth="1.35" strokeLinejoin="round" fill="url(#st5-cut)">
          <path d="M100 264h307v6H100zM110 258h287v6H110zM122 251h265v7H122z" />
          {room === 0 ? (
            <>
              <path
                fillRule="evenodd"
                d="M153 49h151v143H153z M279 120a50 50 0 1 1-100 0 50 50 0 1 1 100 0Z"
              />
              <path d="M138 192h186v13H138zM149 206h22v44h-22zM291 205h19v46h-19z" />
              <path fill="url(#st5-iron)" d="M311 69h43v181h-43z" />
              <path fill="none" d="M153 49l13-9h147v146l-9 6m9-152-9 9m-124 83a49 49 0 0 1 82-43" />
              <path className={s.drawnPlate} d="M169 212h119v7H169z" />
            </>
          ) : room === 1 ? (
            <>
              <path d="M145 77h34v119h-34zM145 197h182v12H145zM156 209h18v42h-18zM286 209h28v42h-28z" />
              <path fill="url(#st5-iron)" d="M209 63h116v188H209z" />
              <path fill="none" d="M209 63l12-12h113v188l-9 12m9-200-9 12" />
              {Array.from({ length: 11 }, (_, i) => (
                <path key={i} fill="none" d={`M${216 + i * 10} 66v182`} />
              ))}
              <path className={s.drawnPlate} d="M180 138h167v13H180z" />
              <path fill="none" d="M143 250v-7h9v-7h9v-7h9v-7h9v-7h9v-7h9" />
            </>
          ) : (
            <>
              <path d="M157 73h141v19H157zM157 92h22v108h-22zM276 92h22v109h-22zM139 194h187v16H139z" />
              <path fill="url(#st5-iron)" d="M302 80h33v170h-33z" />
              <path d="M148 210h23v41h-23zm110 0h24v41h-24z" />
              <path fill="none" d="M158 73l15-11h142v126l-17 9m17-135-17 11" />
              <path className={s.drawnPlate} d="M129 224h126v10H129z" />
            </>
          )}
        </g>
        <g fill="none" stroke="#edaa78" strokeWidth="1">
          <path d={["M282 216h65l27-27h45", "M274 145h78l27-27h40", "M246 229h103l30-30h40"][room]} />
          <circle cx="421" cy={[189, 118, 199][room]} r="3" />
        </g>
        <g stroke="#eec299" strokeWidth="2">
          {Array.from({ length: Math.min(plates, 9) }, (_, i) => (
            <path key={i} d={`M${[174, 185, 134][room] + i * 10} ${[213, 140, 226][room]}v4`} />
          ))}
        </g>
      </svg>
      <figcaption>
        <span>
          Section {ch.roman} <i>/</i> {ch.name}
        </span>
        <span>Archive elevation</span>
      </figcaption>
    </figure>
  );
}

const Archive = memo(function Archive({
  room,
  notes,
  select,
  captureId,
  archiveRef,
}: {
  room: number;
  notes: Inscription[];
  select: (room: number) => void;
  captureId: string;
  archiveRef: React.RefObject<HTMLElement | null>;
}) {
  const ch = chambers[room];
  const [drafts, setDrafts] = useState(["", "", ""]);
  const [feedback, setFeedback] = useState("");
  const [feedbackRoom, setFeedbackRoom] = useState(-1);
  const roomNotes = notes.filter((n) => n.room === room);
  function draft(text: string) {
    setDrafts((prev) => prev.map((v, i) => (i === room ? text : v)));
    setFeedback("");
  }
  function save(e: React.FormEvent) {
    e.preventDefault();
    const value = drafts[room].trim();
    if (!value) {
      setFeedbackRoom(room);
      setFeedback("Write a thought before inscribing it.");
      return;
    }
    const persisted = inscribe(room, value);
    draft("");
    setFeedbackRoom(room);
    setFeedback(
      persisted
        ? `Inscribed in the ${ch.name} and saved on this device.`
        : "Inscribed for this visit. Device storage is unavailable.",
    );
  }
  return (
    <section className={s.archive} ref={archiveRef} tabIndex={-1} aria-label="Chamber index">
      <div className={s.index}>
        <div className={s.indexCopy}>
          <h2>Chamber index</h2>
          <p>Three rooms for a second brain. Choose a chamber to read its plates or leave a thought.</p>
          <div className={s.roomList} role="group" aria-label="Choose a chamber">
            {chambers.map((c, i) => (
              <button type="button" key={c.name} onClick={() => select(i)} aria-pressed={room === i}>
                <span className={s.roman}>{c.roman}</span>
                <span className={s.roomName}>{c.name}</span>
                <span className={s.kind}>{c.kind}</span>
                <Arrow direction={room === i ? "down" : "right"} />
              </button>
            ))}
          </div>
        </div>
        <SectionDrawing room={room} plates={roomNotes.length} />
      </div>
      <div className={s.folio}>
        <div className={s.folioHead}>
          <div>
            <span className={s.folioNumber}>Chamber {ch.roman}</span>
            <h3>The {ch.name}</h3>
          </div>
          <p>{ch.description}</p>
        </div>
        <div className={s.inscriptions}>
          <div className={s.entries}>
            <h4>
              Inscribed plates <span>({roomNotes.length})</span>
            </h4>
            <ol>
              {roomNotes.map((n, i) => (
                <li key={n.id}>
                  <span className={s.plateNo}>
                    Plate {String(roomNotes.length - i).padStart(2, "0")}
                  </span>
                  <p>{n.text}</p>
                </li>
              ))}
            </ol>
          </div>
          <form className={s.carve} onSubmit={save}>
            <label htmlFor={captureId}>Inscribe a note</label>
            <textarea
              id={captureId}
              value={drafts[room]}
              onChange={(e) => draft(e.target.value)}
              rows={3}
              placeholder="What would you like to remember?"
              required
            />
            <div className={s.carveActions}>
              <span>Stored on this device</span>
              <button type="submit">
                Inscribe in {ch.name} <Arrow direction="out" />
              </button>
            </div>
            <div className={s.feedback} role="status">
              {feedbackRoom === room ? feedback : ""}
            </div>
          </form>
        </div>
      </div>
    </section>
  );
});

const emptyNotebook = () => "[]";

export function PageFive() {
  const modality = useInputModality();
  const [target, setTarget] = useState<Target>({ angle: angles[0], selected: 0 });
  const archive = useRef<HTMLElement>(null);
  const captureId = useId();
  const raw = useSyncExternalStore(subscribeNotes, snapshotNotes, emptyNotebook);
  const notes = useMemo<Inscription[]>(() => [...JSON.parse(raw), ...sampleNotes], [raw]);
  const counts = useMemo<Point>(
    () => [0, 1, 2].map((i) => notes.filter((n) => n.room === i).length) as Point,
    [notes],
  );
  const lines = useMemo(
    () => chambers.map((_, i) => notes.find((n) => n.room === i)?.text ?? ""),
    [notes],
  );
  const select = useCallback((i: number) => setTarget({ selected: i, angle: angles[i] }), []);
  const step = (dir: number) =>
    setTarget((t) => {
      const i = (t.selected + dir + 3) % 3;
      return { selected: i, angle: angles[i] };
    });
  const orbit = (angle: number) => setTarget({ angle, selected: nearestChamber(angle) });
  const enter = () => {
    archive.current?.focus({ preventScroll: true });
    archive.current?.scrollIntoView({ block: "start" });
  };
  const capture = () => document.getElementById(captureId)?.focus();
  return (
    <div className={`${s.page} ${fontVarsClass}`} data-input-modality={modality}>
      <Hero
        target={target}
        counts={counts}
        lines={lines}
        onOrbit={orbit}
        onStep={step}
        onEnter={enter}
        onCapture={capture}
      />
      <Archive
        room={target.selected}
        notes={notes}
        select={select}
        captureId={captureId}
        archiveRef={archive}
      />
      <IterationSwitcher current={5} theme="dark" label="Monolith" />
    </div>
  );
}
