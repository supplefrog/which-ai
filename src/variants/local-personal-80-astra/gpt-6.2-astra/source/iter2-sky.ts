import type { Point, StarNote } from "./iter2-atlas";

type Camera = Point & { yaw: number; pitch: number; zoom: number };
type Pixel = { x: number; y: number; scale: number };
const home: Camera = { x: 0, y: 0, z: 0, yaw: -.025, pitch: .035, zoom: 1 };
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const tau = Math.PI * 2;
function randomSource() {
  let seed = 21517;
  return () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
}

function makeFarStars(w: number, h: number, dpr: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(w * dpr);
  canvas.height = Math.ceil(h * dpr);
  const pen = canvas.getContext("2d");
  if (!pen) return canvas;
  pen.scale(dpr, dpr);
  const rand = randomSource();
  for (let i = 0; i < w * h / 280; i++) {
    const x = rand() * w, y = rand() * h;
    const r = .25 + Math.pow(rand(), 5) * .92;
    pen.fillStyle = ["#c5c3eb", "#a9bdf9", "#ffe5cc", "#ebe1ff"][i % 4];
    pen.globalAlpha = .19 + rand() * .61;
    pen.beginPath(); pen.arc(x, y, r, 0, tau); pen.fill();
  }
  return canvas;
}

export function createSky(view: HTMLCanvasElement, plate: HTMLDivElement, hero: HTMLElement, labelPlane: HTMLElement, pins: Map<string, HTMLButtonElement>) {
  let ctx = view.getContext("2d");
  let w = 1, h = 1, dpr = 1, midX = 0, midY = 0, unit = 1;
  let far: HTMLCanvasElement | undefined;
  let notes: StarNote[] = [], active: string | null = null;
  let current = { ...home }, target = { ...home };
  let scrollFrame = 0, frame = 0, last = 0, visible = true, disposed = false;
  let clock = 0, starfieldDirty = true;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const rand = randomSource();
  const foreground = Array.from({ length: 186 }, (_, i) => ({
    x: (rand() - .56) * 4.9, y: (rand() - .48) * 3, z: (rand() - .55) * 1.2,
    r: .37 + rand() ** 3 * 1.0, phase: rand() * tau,
    color: ["#d5d0ff", "#ffd8ad", "#9bb8ff", "#f4ecff"][i % 4],
  }));
  const rings = [
    { a: .81, b: .55, tilt: -.53, alpha: .31, ticks: true },
    { a: .78, b: .53, tilt: -.53, alpha: .12, ticks: false },
    { a: .95, b: .24, tilt: .69, alpha: .32, ticks: false },
  ].map(ring => {
    const point = (t: number, offset = 0) => {
      const a = (ring.a + offset) * Math.cos(t), b = (ring.b + offset) * Math.sin(t);
      return { x: a * Math.cos(ring.tilt) - b * Math.sin(ring.tilt), y: a * Math.sin(ring.tilt) + b * Math.cos(ring.tilt), z: Math.sin(t) * .25 - .16 };
    };
    return { ...ring, points: Array.from({ length: 181 }, (_, i) => point(i / 180 * tau)),
      marks: ring.ticks ? Array.from({ length: 96 }, (_, i) => [point(i / 96 * tau), point(i / 96 * tau, i % 8 ? .006 : .015)]) : [] };
  });

  function project(p: Point): Pixel {
    const x = p.x - current.x, y = p.y - current.y, z = p.z - current.z;
    const cy = Math.cos(current.yaw), sy = Math.sin(current.yaw);
    const cp = Math.cos(current.pitch), sp = Math.sin(current.pitch);
    const rx = cy * x + sy * z, rz = cy * z - sy * x;
    const ry = cp * y - sp * rz, depth = sp * y + cp * rz;
    const scale = unit * 2.7 / Math.max(.45, 2.7 / current.zoom - depth);
    return { x: midX + rx * scale, y: midY - ry * scale, scale };
  }

  function alignLabels() {
    scrollFrame = 0;
    const offset = view.getBoundingClientRect().top - hero.getBoundingClientRect().top;
    const fade = clamp(1 - Math.max(0, offset) / (h * .21), 0, 1);
    labelPlane.style.opacity = String(fade);
    labelPlane.hidden = fade === 0;
    labelPlane.style.transform = `translate3d(0,${offset.toFixed(2)}px,0)`;
  }
  function scroll() {
    if (visible && !scrollFrame) scrollFrame = requestAnimationFrame(alignLabels);
  }
  function render(now: number) {
    frame = 0;
    if (disposed || document.hidden) return;
    const dt = Math.min(50, last ? now - last : 16.7);
    last = now;
    const factor = motion.matches ? 1 : 1 - Math.exp(-dt / 150);
    let moving = false;
    for (const key of Object.keys(home) as (keyof Camera)[]) {
      const diff = target[key] - current[key];
      if (Math.abs(diff) < .0001 || motion.matches) current[key] = target[key];
      else { current[key] += diff * factor; moving = true; }
    }
    if (!motion.matches && visible) clock += dt * .001;
    if (moving || starfieldDirty || motion.matches) {
      const dx = (-current.x * .19 + Math.sin(current.yaw) * .13) * unit;
      const dy = (current.y * .17 - Math.sin(current.pitch) * .10) * unit;
      plate.style.transform = `translate3d(${dx.toFixed(2)}px,${dy.toFixed(2)}px,0) rotate(${(current.yaw * 4).toFixed(2)}deg) scale(${(1 + (current.zoom - 1) * .17).toFixed(4)})`;
      starfieldDirty = false;
    }
    const pen = ctx;
    if (pen) {
      pen.setTransform(dpr, 0, 0, dpr, 0, 0);
      pen.clearRect(0, 0, w, h);
      if (far) {
        const dx = -current.x * 16 + Math.sin(current.yaw) * 15;
        const dy = current.y * 13 - Math.sin(current.pitch) * 13;
        pen.drawImage(far, dx - 40, dy - 40, w + 80, h + 80);
      }
      for (const star of foreground) {
        const p = project(star);
        if (p.x < -4 || p.x > w + 4 || p.y < -4 || p.y > h + 4) continue;
        const radius = clamp(star.r * p.scale / unit, .27, 3.2);
        pen.globalAlpha = .64 + .25 * Math.sin(clock * .65 + star.phase);
        pen.fillStyle = star.color;
        pen.beginPath(); pen.arc(p.x, p.y, radius, 0, tau); pen.fill();
        if (star.r > 1.22) {
          pen.globalAlpha = .23;
          pen.fillRect(p.x - radius * 3.9, p.y, radius * 7.8, .7);
          pen.fillRect(p.x, p.y - radius * 3.9, .7, radius * 7.8);
        }
      }
      pen.globalAlpha = 1;
      pen.lineWidth = .7;
      for (const ring of rings) {
        pen.strokeStyle = `rgba(226,202,162,${ring.alpha})`;
        pen.beginPath();
        ring.points.forEach((pos, i) => { const p = project(pos); if (i) pen.lineTo(p.x, p.y); else pen.moveTo(p.x, p.y); });
        for (const [a, b] of ring.marks) {
          const p = project(a), q = project(b); pen.moveTo(p.x, p.y); pen.lineTo(q.x, q.y);
        }
        pen.stroke();
      }
    }

    const positions = new Map(notes.map(note => [note.id, project(note)]));
    const drawn = new Set<string>();
    for (const note of notes) {
      const p = positions.get(note.id)!;
      const pin = pins.get(note.id);
      if (pin) {
        pin.style.transform = `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,0)`;
        pin.dataset.side = p.x > w - (w < 680 ? 100 : 160) ? "left" : "right";
        // A keyboard flight can bring an outlying star back into the field.
        const inside = p.x > -25 && p.x < w + 25 && p.y > 26 && p.y < h - 18;
        pin.style.visibility = "visible";
        pin.style.opacity = inside ? "1" : "0";
        pin.style.pointerEvents = inside ? "" : "none";
      }
      if (!pen) continue;
      // The stars stay on the plate as their clickable labels pass behind the index.
      pen.fillStyle = "#fff4dc";
      pen.beginPath(); pen.arc(p.x, p.y, active === note.id ? 2.35 : 1.55, 0, tau); pen.fill();
      for (const linked of note.links) {
        const other = positions.get(linked), key = [linked, note.id].sort().join(":");
        if (!other || drawn.has(key)) continue;
        drawn.add(key);
        const lit = active === note.id || active === linked;
        pen.strokeStyle = lit ? "rgba(255,225,166,.84)" : "rgba(228,209,251,.54)";
        pen.lineWidth = lit ? 1.25 : .9;
        pen.beginPath(); pen.moveTo(p.x, p.y);
        const bend = lit ? (other.x - p.x) * .09 : 0;
        pen.quadraticCurveTo((p.x + other.x) / 2, (p.y + other.y) / 2 - bend, other.x, other.y);
        pen.stroke();
      }
    }
    if (visible && (moving || (ctx && !motion.matches))) frame = requestAnimationFrame(render);
  }

  function redraw() {
    starfieldDirty = true;
    if (!frame && !document.hidden && !disposed) frame = requestAnimationFrame(render);
  }
  function resize() {
    w = view.clientWidth; h = view.clientHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    view.width = Math.max(1, Math.round(w * dpr)); view.height = Math.max(1, Math.round(h * dpr));
    const mobile = w < 680 && !(w >= 530 && window.innerHeight <= 530);
    midX = w * (mobile ? .53 : .724); midY = h * (mobile ? .305 : .472);
    unit = mobile ? Math.min(w * .80, h * .337) : Math.min(w * .433, h * .685);
    far = makeFarStars(w + 80, h + 80, dpr);
    alignLabels();
    redraw();
  }
  const size = new ResizeObserver(resize);
  size.observe(view);
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && entry.intersectionRect.height > 0;
    if (!visible) { cancelAnimationFrame(frame); frame = 0; current = { ...target }; }
    last = 0; alignLabels(); redraw();
  }, { threshold: [0, .001] });
  observer.observe(hero);
  const visibility = () => {
    cancelAnimationFrame(frame); frame = 0; last = 0;
    if (!document.hidden) redraw();
  };
  const lost = (event: Event) => { event.preventDefault(); ctx = null; redraw(); };
  const restored = () => { ctx = view.getContext("2d"); resize(); };
  view.addEventListener("contextlost", lost);
  view.addEventListener("contextrestored", restored);
  document.addEventListener("visibilitychange", visibility);
  motion.addEventListener("change", redraw);
  document.addEventListener("scroll", scroll, { passive: true, capture: true });
  resize();

  return {
    scene(next: StarNote[], selected: string | null) { notes = next; active = selected; redraw(); },
    fly(note: Point) {
      target = { ...home, x: note.x, y: note.y, z: note.z, yaw: note.x * .74 - .2, pitch: note.y * .45, zoom: 1.36 };
      redraw();
    },
    reset() { target = { ...home }; redraw(); },
    drag(dx: number, dy: number, pan: boolean) {
      if (pan) {
        target.x = clamp(target.x - dx / unit / target.zoom, -1.6, 1.6);
        target.y = clamp(target.y + dy / unit / target.zoom, -1.2, 1.2);
      } else {
        target.yaw += dx * .006; target.pitch = clamp(target.pitch + dy * .005, -1.18, 1.18);
      }
      redraw();
    },
    zoom(by: number) { target.zoom = clamp(target.zoom * by, .68, 2.25); redraw(); },
    locate(px?: number, py?: number): Point {
      const x = ((px ?? midX) - midX) / (unit * current.zoom);
      const y = (midY - (py ?? midY)) / (unit * current.zoom);
      const cp = Math.cos(current.pitch), sp = Math.sin(current.pitch), cy = Math.cos(current.yaw), sy = Math.sin(current.yaw);
      const rz = -sp * y;
      return { x: current.x + cy * x - sy * rz, y: current.y + cp * y, z: current.z + sy * x + cy * rz };
    },
    dispose() {
      disposed = true; cancelAnimationFrame(scrollFrame); cancelAnimationFrame(frame);
      document.removeEventListener("scroll", scroll, true); observer.disconnect(); size.disconnect();
      motion.removeEventListener("change", redraw); document.removeEventListener("visibilitychange", visibility);
      view.removeEventListener("contextlost", lost); view.removeEventListener("contextrestored", restored);
    },
  };
}

export type Sky = ReturnType<typeof createSky>;
