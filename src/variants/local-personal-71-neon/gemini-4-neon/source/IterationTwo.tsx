"use client";

import {
  FormEvent,
  KeyboardEvent,
  PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import clsx from "clsx";
import { iterationTwoFonts } from "./fonts";
import { IterationSwitcher, useInputModality } from "./IterationSwitcher";
import styles from "./IterationTwo.module.css";

type ClusterKey = "all" | "systems" | "reading" | "drafts" | "questions";
type NodeCluster = Exclude<ClusterKey, "all">;

interface StarNode {
  id: string;
  title: string;
  cluster: NodeCluster;
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  vx: number;
  vy: number;
  ra: string;
  dec: string;
  resonance: number; // 0..100
  body: string;
  updated: string;
}

interface StarEdge {
  from: string;
  to: string;
  weight: number;
}

const CLUSTER_META: Record<
  NodeCluster,
  { label: string; color: string; dotLabel: string }
> = {
  systems: { label: "Systems", color: "#e2b35a", dotLabel: "Brass" },
  reading: { label: "Reading", color: "#98c1d1", dotLabel: "Quartz" },
  drafts: { label: "Drafts", color: "#e6ebe8", dotLabel: "Starlight" },
  questions: { label: "Questions", color: "#d9946e", dotLabel: "Copper" },
};

const INITIAL_NODES: StarNode[] = [
  {
    id: "gravity",
    title: "Contextual Gravity",
    cluster: "systems",
    x: 0.48,
    y: 0.47,
    vx: 0,
    vy: 0,
    ra: "14h 22m",
    dec: "+18° 04′",
    resonance: 96,
    body: "Notes shouldn’t wait inside silent folders for you to remember their filenames. Every time two thoughts share a concept or appear in the same study session, their orbital distance tightens.",
    updated: "Today · 09:12",
  },
  {
    id: "slipbox",
    title: "Luhmann’s Slip-Box",
    cluster: "reading",
    x: 0.24,
    y: 0.3,
    vx: 0,
    vy: 0,
    ra: "09h 41m",
    dec: "+31° 18′",
    resonance: 84,
    body: "Surprising connections only happen when an archive reaches critical mass and refuses rigid top-down taxonomy. Link by argument, never by topic shelf.",
    updated: "3 days ago",
  },
  {
    id: "spatial",
    title: "Spatial Memory Maps",
    cluster: "reading",
    x: 0.72,
    y: 0.27,
    vx: 0,
    vy: 0,
    ra: "18h 10m",
    dec: "+26° 52′",
    resonance: 81,
    body: "People recall where a diagram sat on a page far longer than what folder it lived in. Stable coordinates turn a knowledge base into a familiar night sky.",
    updated: "6 days ago",
  },
  {
    id: "essay",
    title: "Draft: Quiet Tools",
    cluster: "drafts",
    x: 0.74,
    y: 0.67,
    vx: 0,
    vy: 0,
    ra: "19h 05m",
    dec: "−14° 33′",
    resonance: 91,
    body: "Software built for thinking should resemble an optical instrument—calibrated, calm under dim lighting, and generous with the space between ideas.",
    updated: "Yesterday",
  },
  {
    id: "decay",
    title: "Why Archives Go Cold?",
    cluster: "questions",
    x: 0.26,
    y: 0.72,
    vx: 0,
    vy: 0,
    ra: "10h 17m",
    dec: "−22° 09′",
    resonance: 77,
    body: "Open question: once a personal wiki crosses 1,500 files, how do older observations re-enter active attention without noisy algorithmic feeds?",
    updated: "11 days ago",
  },
  {
    id: "local",
    title: "Local SQLite + .md",
    cluster: "systems",
    x: 0.5,
    y: 0.8,
    vx: 0,
    vy: 0,
    ra: "14h 48m",
    dec: "−31° 40′",
    resonance: 88,
    body: "Store notes as plain human-readable Markdown on disk while indexing backlinks, timestamps, and graph coordinates inside an instantaneous local SQLite layer.",
    updated: "5 days ago",
  },
  {
    id: "evergreen",
    title: "Iterative Synthesis",
    cluster: "drafts",
    x: 0.52,
    y: 0.19,
    vx: 0,
    vy: 0,
    ra: "14h 55m",
    dec: "+42° 15′",
    resonance: 73,
    body: "Rough fleeting notes stay distinct from distilled evergreen claims. Watching a question migrate toward an essay makes intellectual progress visible.",
    updated: "2 weeks ago",
  },
];

const INITIAL_EDGES: StarEdge[] = [
  { from: "gravity", to: "slipbox", weight: 0.92 },
  { from: "gravity", to: "spatial", weight: 0.88 },
  { from: "gravity", to: "essay", weight: 0.95 },
  { from: "gravity", to: "decay", weight: 0.82 },
  { from: "gravity", to: "local", weight: 0.78 },
  { from: "slipbox", to: "evergreen", weight: 0.71 },
  { from: "spatial", to: "essay", weight: 0.76 },
  { from: "decay", to: "local", weight: 0.68 },
  { from: "evergreen", to: "spatial", weight: 0.65 },
];

// Seeded micro-starfield dust for deterministic zero-flicker background texture
const DUST_STARS = Array.from({ length: 58 }, (_, i) => {
  const s1 = Math.sin((i + 1) * 12.9898) * 43758.5453;
  const s2 = Math.sin((i + 1) * 78.233) * 43758.5453;
  const s3 = Math.sin((i + 1) * 39.425) * 43758.5453;
  return {
    x: s1 - Math.floor(s1),
    y: s2 - Math.floor(s2),
    r: 0.55 + (s3 - Math.floor(s3)) * 1.15,
    a: 0.14 + (s3 - Math.floor(s3)) * 0.32,
  };
});

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function formatCoords(x: number, y: number): { ra: string; dec: string } {
  const hours = Math.floor(x * 23);
  const mins = Math.floor(((x * 23) % 1) * 60);
  const deg = Math.round((0.5 - y) * 90);
  const sign = deg >= 0 ? "+" : "−";
  return {
    ra: `${String(hours).padStart(2, "0")}h ${String(mins).padStart(2, "0")}m`,
    dec: `${sign}${String(Math.abs(deg)).padStart(2, "0")}° 12′`,
  };
}

export function PageTwo() {
  const modality = useInputModality();
  const [nodes, setNodes] = useState<StarNode[]>(INITIAL_NODES);
  const [edges, setEdges] = useState<StarEdge[]>(INITIAL_EDGES);
  const [selectedId, setSelectedId] = useState<string>("gravity");
  const [clusterFilter, setClusterFilter] = useState<ClusterKey>("all");
  const [newTitle, setNewTitle] = useState<string>("");
  const [newCluster, setNewCluster] = useState<NodeCluster>("systems");
  const [monthsElapsed, setMonthsElapsed] = useState<number>(14);
  const [inviteEmail, setInviteEmail] = useState<string>("");
  const [inviteSaved, setInviteSaved] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const nodesRef = useRef<StarNode[]>(INITIAL_NODES);
  const edgesRef = useRef<StarEdge[]>(INITIAL_EDGES);
  const selectedIdRef = useRef<string>("gravity");
  const filterRef = useRef<ClusterKey>("all");
  const hoveredIdRef = useRef<string | null>(null);
  const draggingIdRef = useRef<string | null>(null);
  const sizeRef = useRef<{ width: number; height: number }>({
    width: 680,
    height: 450,
  });
  const reducedMotionRef = useRef<boolean>(false);
  const starSeqRef = useRef<number>(1);

  const selectedNode = nodes.find((n) => n.id === selectedId) ?? nodes[0];

  useEffect(() => {
    nodesRef.current = nodes;
  }, [nodes]);

  useEffect(() => {
    edgesRef.current = edges;
  }, [edges]);

  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  useEffect(() => {
    filterRef.current = clusterFilter;
  }, [clusterFilter]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotionRef.current = mq.matches;
    const onChange = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const drawCanvas = useCallback((timeMs: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { width, height } = sizeRef.current;
    if (width <= 0 || height <= 0) return;

    const dpr = Math.min(Math.max(window.devicePixelRatio || 1, 2), 3);
    const targetW = Math.round(width * dpr);
    const targetH = Math.round(height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    // 1. Deep observatory radial backdrop with subtle oblique illumination
    const skyGrad = ctx.createRadialGradient(
      width * 0.44,
      height * 0.36,
      10,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.8
    );
    skyGrad.addColorStop(0, "#192231");
    skyGrad.addColorStop(0.55, "#10151f");
    skyGrad.addColorStop(1, "#0b0e14");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    // 2. Seeded micro-starfield dust
    for (const star of DUST_STARS) {
      ctx.beginPath();
      ctx.arc(star.x * width, star.y * height, star.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(242, 239, 233, ${star.a})`;
      ctx.fill();
    }

    // 3. Engraved astrolabe graticule rings & degree ticks
    const cx = width * 0.5;
    const cy = height * 0.5;
    const baseR = Math.min(width, height) * 0.43;

    ctx.strokeStyle = "rgba(226, 179, 90, 0.12)";
    ctx.lineWidth = 1;
    [0.42, 0.72, 1.0].forEach((mult) => {
      ctx.beginPath();
      ctx.arc(cx, cy, baseR * mult, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Subtle meridian crosshairs
    ctx.strokeStyle = "rgba(242, 239, 233, 0.06)";
    ctx.beginPath();
    ctx.moveTo(cx - baseR * 1.12, cy);
    ctx.lineTo(cx + baseR * 1.12, cy);
    ctx.moveTo(cx, cy - baseR * 1.05);
    ctx.lineTo(cx, cy + baseR * 1.05);
    ctx.stroke();

    // Fine compass ticks on outer ring
    ctx.strokeStyle = "rgba(226, 179, 90, 0.22)";
    for (let deg = 0; deg < 360; deg += 15) {
      const rad = (deg * Math.PI) / 180;
      const inner = baseR * (deg % 45 === 0 ? 0.96 : 0.985);
      const outer = baseR * 1.02;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(rad) * inner, cy + Math.sin(rad) * inner);
      ctx.lineTo(cx + Math.cos(rad) * outer, cy + Math.sin(rad) * outer);
      ctx.stroke();
    }

    const currentNodes = nodesRef.current;
    const currentEdges = edgesRef.current;
    const activeId = selectedIdRef.current;
    const hoverId = hoveredIdRef.current;
    const activeFilter = filterRef.current;

    const nodeMap = new Map<string, StarNode>();
    for (const n of currentNodes) {
      nodeMap.set(n.id, n);
    }

    const padX = 48;
    const padY = 42;
    const toPx = (n: StarNode) => ({
      px: padX + n.x * (width - padX * 2),
      py: padY + n.y * (height - padY * 2),
    });

    // 4. Curved gravitational orbital arcs
    for (const edge of currentEdges) {
      const a = nodeMap.get(edge.from);
      const b = nodeMap.get(edge.to);
      if (!a || !b) continue;

      const pa = toPx(a);
      const pb = toPx(b);
      const touchesActive = edge.from === activeId || edge.to === activeId;
      const touchesHover = edge.from === hoverId || edge.to === hoverId;
      const dimByFilter =
        activeFilter !== "all" &&
        a.cluster !== activeFilter &&
        b.cluster !== activeFilter;

      const mx = (pa.px + pb.px) / 2;
      const my = (pa.py + pb.py) / 2;
      const dx = pb.px - pa.px;
      const dy = pb.py - pa.py;
      // Gentle perpendicular curve proportional to distance
      const curveOffset = Math.min(28, Math.hypot(dx, dy) * 0.12);
      const nx = -dy / (Math.hypot(dx, dy) || 1);
      const ny = dx / (Math.hypot(dx, dy) || 1);
      const cpx = mx + nx * curveOffset;
      const cpy = my + ny * curveOffset;

      ctx.beginPath();
      ctx.moveTo(pa.px, pa.py);
      ctx.quadraticCurveTo(cpx, cpy, pb.px, pb.py);

      if (touchesActive) {
        ctx.strokeStyle = "rgba(226, 179, 90, 0.72)";
        ctx.lineWidth = 1.65;
      } else if (touchesHover) {
        ctx.strokeStyle = "rgba(242, 239, 233, 0.45)";
        ctx.lineWidth = 1.25;
      } else {
        ctx.strokeStyle = dimByFilter
          ? "rgba(178, 185, 199, 0.08)"
          : "rgba(178, 185, 199, 0.22)";
        ctx.lineWidth = 1;
      }
      ctx.stroke();
    }

    // 5. Star nodes + calibrated brass reticles + halo-backed labels
    const rot = reducedMotionRef.current ? 0.35 : (timeMs * 0.00035) % (Math.PI * 2);

    for (const node of currentNodes) {
      const { px, py } = toPx(node);
      const isSelected = node.id === activeId;
      const isHovered = node.id === hoverId;
      const matchesFilter =
        activeFilter === "all" || node.cluster === activeFilter;
      const clusterColor = CLUSTER_META[node.cluster].color;
      const radius = isSelected ? 7.5 : isHovered ? 6.5 : 5.2;

      ctx.save();
      ctx.globalAlpha = matchesFilter || isSelected ? 1 : 0.28;

      // Soft zenith aura for selected or hovered star
      if (isSelected || isHovered) {
        const aura = ctx.createRadialGradient(px, py, 2, px, py, 28);
        aura.addColorStop(
          0,
          isSelected
            ? "rgba(226, 179, 90, 0.36)"
            : "rgba(242, 239, 233, 0.22)"
        );
        aura.addColorStop(1, "rgba(226, 179, 90, 0)");
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(px, py, 28, 0, Math.PI * 2);
        ctx.fill();
      }

      // Precision brass reticle around active star
      if (isSelected) {
        ctx.strokeStyle = "#e2b35a";
        ctx.lineWidth = 1.4;
        for (let k = 0; k < 4; k++) {
          const start = rot + k * (Math.PI / 2) + 0.22;
          const end = start + Math.PI / 2 - 0.44;
          ctx.beginPath();
          ctx.arc(px, py, 14.5, start, end);
          ctx.stroke();
        }
      }

      // Outer crisp ring
      ctx.beginPath();
      ctx.arc(px, py, radius + 2.5, 0, Math.PI * 2);
      ctx.fillStyle = "#0e1117";
      ctx.fill();
      ctx.strokeStyle = isSelected
        ? "#e2b35a"
        : "rgba(242, 239, 233, 0.38)";
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // Core star body
      ctx.beginPath();
      ctx.arc(px, py, radius, 0, Math.PI * 2);
      ctx.fillStyle = clusterColor;
      ctx.fill();

      // Crisp dark-haloed label positioned safely below/above node
      ctx.font = isSelected
        ? "600 12.5px system-ui, -apple-system, sans-serif"
        : "500 11.5px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      const labelY = py > height - 64 ? py - 26 : py + 15;
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(11, 14, 20, 0.92)";
      ctx.strokeText(node.title, px, labelY);
      ctx.fillStyle = isSelected ? "#f6ecd4" : "#dde3ee";
      ctx.fillText(node.title, px, labelY);

      ctx.restore();
    }

    ctx.restore();
  }, []);

  // Animation loop + ResizeObserver
  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl) return;

    const updateSize = () => {
      const rect = stageEl.getBoundingClientRect();
      sizeRef.current = { width: rect.width, height: rect.height };
      drawCanvas(performance.now());
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(stageEl);

    let rafId = 0;
    const tick = (time: number) => {
      // Gently relax neighboring springs while dragging
      const dragId = draggingIdRef.current;
      if (dragId && !reducedMotionRef.current) {
        const list = nodesRef.current;
        const dragged = list.find((n) => n.id === dragId);
        if (dragged) {
          for (const edge of edgesRef.current) {
            const otherId =
              edge.from === dragId
                ? edge.to
                : edge.to === dragId
                  ? edge.from
                  : null;
            if (!otherId) continue;
            const other = list.find((n) => n.id === otherId);
            if (!other) continue;
            const dx = dragged.x - other.x;
            const dy = dragged.y - other.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 0.34) {
              other.x = clamp(other.x + dx * 0.015, 0.08, 0.92);
              other.y = clamp(other.y + dy * 0.015, 0.1, 0.9);
            }
          }
        }
      }
      drawCanvas(time);
      if (!reducedMotionRef.current) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    if (!reducedMotionRef.current) {
      rafId = window.requestAnimationFrame(tick);
    } else {
      drawCanvas(0);
    }

    return () => {
      ro.disconnect();
      window.cancelAnimationFrame(rafId);
    };
  }, [drawCanvas, nodes, edges, selectedId, clusterFilter]);

  const hitTest = (clientX: number, clientY: number): StarNode | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const padX = 48;
    const padY = 42;
    const innerW = rect.width - padX * 2;
    const innerH = rect.height - padY * 2;

    let closest: StarNode | null = null;
    let bestDist = 26;
    for (const node of nodesRef.current) {
      const px = padX + node.x * innerW;
      const py = padY + node.y * innerH;
      const dist = Math.hypot(px - x, py - y);
      if (dist < bestDist) {
        bestDist = dist;
        closest = node;
      }
    }
    return closest;
  };

  const handleCanvasPointerDown = (
    event: ReactPointerEvent<HTMLCanvasElement>
  ) => {
    const hit = hitTest(event.clientX, event.clientY);
    if (!hit) return;
    setSelectedId(hit.id);
    draggingIdRef.current = hit.id;
    event.currentTarget.setPointerCapture(event.pointerId);
    drawCanvas(performance.now());
  };

  const handleCanvasPointerMove = (
    event: ReactPointerEvent<HTMLCanvasElement>
  ) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dragId = draggingIdRef.current;

    if (dragId) {
      const padX = 48;
      const padY = 42;
      const nx = clamp((event.clientX - rect.left - padX) / (rect.width - padX * 2), 0.06, 0.94);
      const ny = clamp((event.clientY - rect.top - padY) / (rect.height - padY * 2), 0.08, 0.92);
      const target = nodesRef.current.find((n) => n.id === dragId);
      if (target) {
        target.x = nx;
        target.y = ny;
        const coords = formatCoords(nx, ny);
        target.ra = coords.ra;
        target.dec = coords.dec;
      }
      drawCanvas(performance.now());
      return;
    }

    const hit = hitTest(event.clientX, event.clientY);
    const nextHover = hit ? hit.id : null;
    if (hoveredIdRef.current !== nextHover) {
      hoveredIdRef.current = nextHover;
      canvas.style.cursor = nextHover ? "grab" : "default";
      drawCanvas(performance.now());
    }
  };

  const handleCanvasPointerUp = (
    event: ReactPointerEvent<HTMLCanvasElement>
  ) => {
    if (!draggingIdRef.current) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    draggingIdRef.current = null;
    // Sync final dragged positions cleanly into React state for inspector coordinates
    setNodes(nodesRef.current.map((n) => ({ ...n })));
  };

  const handleNudgeSelected = (dx: number, dy: number) => {
    setNodes((prev) =>
      prev.map((n) => {
        if (n.id !== selectedId) return n;
        const nx = clamp(n.x + dx, 0.06, 0.94);
        const ny = clamp(n.y + dy, 0.08, 0.92);
        const coords = formatCoords(nx, ny);
        return { ...n, x: nx, y: ny, ra: coords.ra, dec: coords.dec };
      })
    );
  };

  const handleCanvasKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = 0.045;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      handleNudgeSelected(-step, 0);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      handleNudgeSelected(step, 0);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      handleNudgeSelected(0, -step);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      handleNudgeSelected(0, step);
    }
  };

  const handlePlantStar = (event: FormEvent) => {
    event.preventDefault();
    const title = newTitle.trim();
    if (!title) return;
    const angle = (nodes.length * 1.45) % (Math.PI * 2);
    const nx = clamp(0.5 + Math.cos(angle) * 0.28, 0.12, 0.88);
    const ny = clamp(0.5 + Math.sin(angle) * 0.28, 0.14, 0.86);
    const coords = formatCoords(nx, ny);
    starSeqRef.current += 1;
    const id = `star-${starSeqRef.current}`;

    const created: StarNode = {
      id,
      title,
      cluster: newCluster,
      x: nx,
      y: ny,
      vx: 0,
      vy: 0,
      ra: coords.ra,
      dec: coords.dec,
      resonance: 92,
      body: `Planted into the ${CLUSTER_META[newCluster].label.toLowerCase()} orbit and automatically linked to ${selectedNode.title}. Drag it on the chart or use arrow keys to position its constellation neighborhood.`,
      updated: "Just planted",
    };

    const peer = nodes.find(
      (n) => n.cluster === newCluster && n.id !== selectedId
    );
    const nextEdges: StarEdge[] = [{ from: id, to: selectedId, weight: 0.9 }];
    if (peer) {
      nextEdges.push({ from: id, to: peer.id, weight: 0.72 });
    }

    setNodes((prev) => [...prev, created]);
    setEdges((prev) => [...prev, ...nextEdges]);
    setSelectedId(id);
    setNewTitle("");
  };

  const connectedNodes = useMemo(() => {
    const ids = new Set<string>();
    for (const edge of edges) {
      if (edge.from === selectedNode.id) ids.add(edge.to);
      if (edge.to === selectedNode.id) ids.add(edge.from);
    }
    return nodes.filter((n) => ids.has(n.id));
  }, [edges, nodes, selectedNode.id]);

  const visibleCount = useMemo(
    () =>
      clusterFilter === "all"
        ? nodes.length
        : nodes.filter((n) => n.cluster === clusterFilter).length,
    [nodes, clusterFilter]
  );

  // Decay vs Orbital Resonance math derived from monthsElapsed (1..36)
  const folderDepthPx = Math.round(18 + (monthsElapsed / 36) * 110);
  const folderRecallPct = Math.max(8, Math.round(92 - monthsElapsed * 2.3));
  const orbitalRecallPct = Math.min(96, Math.round(86 + Math.sin(monthsElapsed * 0.25) * 6 + 4));
  const orbitRadius = Math.round(52 - (orbitalRecallPct - 80) * 1.1);

  const handleInviteSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!inviteEmail.trim()) return;
    setInviteSaved(true);
    setInviteEmail("");
  };

  return (
    <div
      className={clsx(styles.page, iterationTwoFonts)}
      data-input-modality={modality}
    >
      <header className={styles.topBar}>
        <div className={styles.topBarInner}>
          <a href="#observatory" className={styles.brand}>
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className={styles.brandMark}
            >
              <circle
                cx="12"
                cy="12"
                r="9.25"
                stroke="currentColor"
                strokeWidth="1.25"
                strokeDasharray="3 2"
              />
              <circle cx="12" cy="12" r="3" fill="#e2b35a" />
              <line
                x1="12"
                y1="2"
                x2="12"
                y2="6.5"
                stroke="#e2b35a"
                strokeWidth="1.4"
              />
              <line
                x1="17.5"
                y1="12"
                x2="22"
                y2="12"
                stroke="currentColor"
                strokeWidth="1.2"
              />
            </svg>
            <span className={styles.brandWord}>Astraea</span>
            <span className={styles.brandCoord}>
              {selectedNode.ra} · {selectedNode.dec}
            </span>
          </a>

          <nav className={styles.topNav} aria-label="Primary sections">
            <a href="#observatory" className={styles.navLink}>
              Atlas
            </a>
            <a href="#resonance" className={styles.navLink}>
              Recall Curve
            </a>
            <a href="#architecture" className={styles.navLink}>
              Vault
            </a>
            <a href="#join" className={styles.navBtn}>
              Get desktop preview
            </a>
          </nav>
        </div>
      </header>

      <main className={styles.main}>
        <section id="observatory" className={styles.observatorySection}>
          <div className={styles.heroHeader}>
            <div className={styles.heroHeadlineCol}>
              <span className={styles.eyebrow}>Spatial Knowledge Observatory</span>
              <h1 className={styles.heroTitle}>
                Every thought holds <em>its own gravity</em>.
              </h1>
            </div>
            <p className={styles.heroLead}>
              Astraea maps your notes as a navigable constellation on local
              disk. Drag ideas closer together, trace hidden backlinks, and let
              older insights return to orbit when a new project begins.
            </p>
          </div>

          <div className={styles.atlasToolbar}>
            <div className={styles.filterScroller}>
              <div
                className={styles.filterGroup}
                role="group"
                aria-label="Filter constellation clusters"
              >
                {(
                  ["all", "systems", "reading", "drafts", "questions"] as ClusterKey[]
                ).map((key) => {
                  const active = clusterFilter === key;
                  const label = key === "all" ? "All Bodies" : CLUSTER_META[key].label;
                  return (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={active}
                      className={clsx(
                        styles.filterPill,
                        active && styles.filterPillActive
                      )}
                      onClick={() => setClusterFilter(key)}
                    >
                      {key !== "all" && (
                        <span
                          className={clsx(
                            styles.clusterDot,
                            key === "systems" && styles.dotSystems,
                            key === "reading" && styles.dotReading,
                            key === "drafts" && styles.dotDrafts,
                            key === "questions" && styles.dotQuestions
                          )}
                          aria-hidden="true"
                        />
                      )}
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className={styles.atlasReadout}>
              <span className={styles.monoStat}>
                <strong className={styles.tabularNum}>{visibleCount}</strong>{" "}
                visible ·{" "}
                <strong className={styles.tabularNum}>{edges.length}</strong>{" "}
                arcs
              </span>
            </div>
          </div>

          <div className={styles.observatoryGrid}>
            <div className={styles.canvasColumn}>
              <div
                ref={stageRef}
                tabIndex={0}
                role="application"
                aria-label={`Interactive star atlas. Selected thought: ${selectedNode.title}. Use arrow keys to nudge its coordinates, or drag any star directly.`}
                onKeyDown={handleCanvasKeyDown}
                className={styles.canvasStage}
              >
                <canvas
                  ref={canvasRef}
                  className={styles.atlasCanvas}
                  onPointerDown={handleCanvasPointerDown}
                  onPointerMove={handleCanvasPointerMove}
                  onPointerUp={handleCanvasPointerUp}
                  onPointerCancel={handleCanvasPointerUp}
                />
                <div className={styles.canvasCaption}>
                  Drag stars directly on the chart · Arrow keys nudge selected
                  star
                </div>
              </div>

              <div className={styles.nodeRailScroller}>
                <div
                  className={styles.nodeRail}
                  role="group"
                  aria-label="Select any thought node by keyboard"
                >
                  {nodes.map((node) => {
                    const isSel = node.id === selectedNode.id;
                    return (
                      <button
                        key={node.id}
                        type="button"
                        aria-pressed={isSel}
                        className={clsx(
                          styles.nodeChip,
                          isSel && styles.nodeChipActive
                        )}
                        onClick={() => setSelectedId(node.id)}
                      >
                        {node.title}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <aside
              className={styles.inspectorPanel}
              aria-label="Selected star details and note composer"
            >
              <div className={styles.inspectorCard}>
                <div className={styles.inspectorTop}>
                  <span className={styles.clusterTag}>
                    {CLUSTER_META[selectedNode.cluster].label}
                  </span>
                  <span className={styles.monoCoord}>
                    {selectedNode.ra} / {selectedNode.dec}
                  </span>
                </div>

                <h2 className={styles.inspectorTitle}>{selectedNode.title}</h2>
                <p className={styles.inspectorBody}>{selectedNode.body}</p>

                <div className={styles.inspectorMetrics}>
                  <div className={styles.metricCell}>
                    <span className={styles.metricLabel}>Resonance</span>
                    <strong className={styles.metricVal}>
                      {selectedNode.resonance}%
                    </strong>
                  </div>
                  <div className={styles.metricCell}>
                    <span className={styles.metricLabel}>Linked orbits</span>
                    <strong className={styles.metricVal}>
                      {connectedNodes.length}
                    </strong>
                  </div>
                  <div className={styles.metricCell}>
                    <span className={styles.metricLabel}>Last visited</span>
                    <strong className={styles.metricValSmall}>
                      {selectedNode.updated}
                    </strong>
                  </div>
                </div>

                <div className={styles.orbitsBlock}>
                  <span className={styles.orbitsHeading}>Connected bodies</span>
                  <div className={styles.orbitsList}>
                    {connectedNodes.map((peer) => (
                      <button
                        key={peer.id}
                        type="button"
                        className={styles.orbitBtn}
                        onClick={() => setSelectedId(peer.id)}
                      >
                        {peer.title}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <form onSubmit={handlePlantStar} className={styles.plantForm}>
                <div className={styles.plantHeader}>
                  <label htmlFor="astraea-star-title" className={styles.plantTitle}>
                    Plant a new thought in orbit
                  </label>
                  <span className={styles.plantSub}>
                    Links to {selectedNode.title}
                  </span>
                </div>

                <input
                  id="astraea-star-title"
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Memory Palaces in Cities"
                  className={styles.plantInput}
                />

                <div className={styles.plantRow}>
                  <div className={styles.selectWrap}>
                    <label htmlFor="astraea-cluster" className={styles.srOnly}>
                      Select constellation cluster
                    </label>
                    <select
                      id="astraea-cluster"
                      value={newCluster}
                      onChange={(e) =>
                        setNewCluster(e.target.value as NodeCluster)
                      }
                      className={styles.clusterSelect}
                    >
                      <option value="systems">Systems</option>
                      <option value="reading">Reading</option>
                      <option value="drafts">Drafts</option>
                      <option value="questions">Questions</option>
                    </select>
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 14 14"
                      fill="none"
                      aria-hidden="true"
                      className={styles.selectChevron}
                    >
                      <path
                        d="M3.5 5.25L7 8.75L10.5 5.25"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>

                  <button type="submit" className={styles.plantSubmit}>
                    Chart star
                  </button>
                </div>
              </form>
            </aside>
          </div>
        </section>

        <section
          id="resonance"
          className={styles.resonanceSection}
          aria-labelledby="resonance-heading"
        >
          <div className={styles.resonanceHeader}>
            <div>
              <span className={styles.eyebrow}>Orbital Recall Simulation</span>
              <h2 id="resonance-heading" className={styles.sectionHeading}>
                Scrub time forward. Watch what stays reachable.
              </h2>
            </div>

            <div className={styles.epochPresets} role="group" aria-label="Time presets">
              {[
                { label: "Month 1", value: 1 },
                { label: "Month 12", value: 12 },
                { label: "Month 36", value: 36 },
              ].map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  aria-pressed={monthsElapsed === preset.value}
                  className={clsx(
                    styles.presetBtn,
                    monthsElapsed === preset.value && styles.presetBtnActive
                  )}
                  onClick={() => setMonthsElapsed(preset.value)}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className={styles.scrubberBox}>
            <div className={styles.scrubberControlRow}>
              <label htmlFor="astraea-time-slider" className={styles.scrubberLabel}>
                Archive age:{" "}
                <strong className={styles.tabularNum}>
                  Month {monthsElapsed}
                </strong>
              </label>
              <input
                id="astraea-time-slider"
                type="range"
                min={1}
                max={36}
                step={1}
                value={monthsElapsed}
                onChange={(e) => setMonthsElapsed(Number(e.target.value))}
                className={styles.rangeSlider}
              />
            </div>

            <div className={styles.resonanceCompare}>
              <div className={styles.comparePanel}>
                <div className={styles.comparePanelTop}>
                  <span className={styles.compareLabel}>Nested Folder Tree</span>
                  <span className={styles.compareScoreMuted}>
                    {folderRecallPct}% reachable
                  </span>
                </div>
                <svg
                  viewBox="0 0 360 156"
                  className={styles.diagramSvg}
                  role="img"
                  aria-label={`Folder archive after ${monthsElapsed} months: note buried at depth showing ${folderRecallPct}% recall`}
                >
                  <line
                    x1="28"
                    y1="26"
                    x2="332"
                    y2="26"
                    stroke="rgba(242,239,233,0.16)"
                    strokeDasharray="3 3"
                  />
                  <text
                    x="28"
                    y="18"
                    fill="#b2b9c7"
                    fontSize="10"
                    fontFamily="monospace"
                  >
                    Active viewport
                  </text>
                  <rect
                    x="36"
                    y={folderDepthPx}
                    width="288"
                    height="24"
                    rx="4"
                    fill="#1c2432"
                    stroke="rgba(178,185,199,0.34)"
                  />
                  <text
                    x="48"
                    y={folderDepthPx + 15}
                    fill="#b2b9c7"
                    fontSize="11"
                    fontFamily="monospace"
                  >
                    /archive/2025/misc/reading-note.md
                  </text>
                </svg>
                <p className={styles.compareNote}>
                  Older notes sink beneath new folders and stay invisible unless
                  you guess their exact title.
                </p>
              </div>

              <div className={styles.comparePanelHighlight}>
                <div className={styles.comparePanelTop}>
                  <span className={styles.compareLabelBrass}>
                    Astraea Orbital Graph
                  </span>
                  <span className={styles.compareScoreBrass}>
                    {orbitalRecallPct}% reachable
                  </span>
                </div>
                <svg
                  viewBox="0 0 360 156"
                  className={styles.diagramSvg}
                  role="img"
                  aria-label={`Astraea orbital recall after ${monthsElapsed} months: related notes pulled into inner orbit at ${orbitalRecallPct}% recall`}
                >
                  <circle
                    cx="180"
                    cy="78"
                    r="60"
                    fill="none"
                    stroke="rgba(226,179,90,0.16)"
                  />
                  <circle
                    cx="180"
                    cy="78"
                    r={orbitRadius}
                    fill="none"
                    stroke="rgba(226,179,90,0.5)"
                    strokeDasharray="4 3"
                  />
                  <line
                    x1="180"
                    y1="78"
                    x2={180 + orbitRadius}
                    y2="78"
                    stroke="#e2b35a"
                    strokeWidth="1.4"
                  />
                  <circle cx="180" cy="78" r="8" fill="#e2b35a" />
                  <circle
                    cx={180 + orbitRadius}
                    cy="78"
                    r="5.5"
                    fill="#98c1d1"
                    stroke="#0e1117"
                    strokeWidth="2"
                  />
                  <circle
                    cx={180 - orbitRadius * 0.72}
                    cy={78 - orbitRadius * 0.65}
                    r="4.5"
                    fill="#f2efe9"
                  />
                  <text
                    x="180"
                    y="150"
                    textAnchor="middle"
                    fill="#ecc67d"
                    fontSize="10.5"
                    fontFamily="monospace"
                  >
                    Shared concepts pull old notes back to inner orbit
                  </text>
                </svg>
                <p className={styles.compareNote}>
                  Starting a related draft pulls older notes back into visible
                  orbit regardless of the year you wrote them.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section
          id="architecture"
          className={styles.archSection}
          aria-labelledby="arch-heading"
        >
          <span className={styles.eyebrow}>Observatory Architecture</span>
          <h2 id="arch-heading" className={styles.sectionHeading}>
            Built to outlast cloud note apps.
          </h2>

          <div className={styles.archRows}>
            <div className={styles.archRow}>
              <span className={styles.archKey}>Coordinates on Disk</span>
              <p className={styles.archDesc}>
                Your star positions, backlinks, and full-text index live in a
                local SQLite file beside standard Markdown notes—zero cloud
                round-trips to pan a ten-thousand-note constellation.
              </p>
            </div>
            <div className={styles.archRow}>
              <span className={styles.archKey}>End-to-End Encrypted Sync</span>
              <p className={styles.archDesc}>
                Optional peer sync encrypts every file before it leaves your
                machine. Or sync purely with Git, Syncthing, or iCloud Drive.
              </p>
            </div>
            <div className={styles.archRow}>
              <span className={styles.archKey}>Keyboard-First Cartography</span>
              <p className={styles.archDesc}>
                Navigate between orbits, plant new thoughts, and jump across
                backlinks without lifting your hands—while keeping direct canvas
                drag when you want to think visually.
              </p>
            </div>
          </div>
        </section>

        <section id="join" className={styles.joinSection}>
          <div className={styles.joinCard}>
            <div>
              <span className={styles.eyebrow}>Desktop Beta</span>
              <h2 className={styles.joinTitle}>
                Chart your own second brain.
              </h2>
              <p className={styles.joinDesc}>
                Open your existing Markdown folder inside Astraea and explore
                its constellation in under a second.
              </p>
            </div>
            <form onSubmit={handleInviteSubmit} className={styles.joinForm}>
              <label htmlFor="astraea-email" className={styles.srOnly}>
                Email address for desktop beta
              </label>
              <input
                id="astraea-email"
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => {
                  setInviteEmail(e.target.value);
                  if (inviteSaved) setInviteSaved(false);
                }}
                placeholder="astronomer@domain.org"
                className={styles.joinInput}
              />
              <button type="submit" className={styles.joinBtn}>
                Request beta access
              </button>
              {inviteSaved && (
                <p className={styles.joinStatus} role="status">
                  Recorded. We will send the desktop download link when the next
                  build opens.
                </p>
              )}
            </form>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <span className={styles.footerBrand}>Astraea · Star-Atlas Notes</span>
          <span className={styles.footerMeta}>
            Local SQLite + Markdown · Edition 2 of 5
          </span>
        </div>
      </footer>

      <IterationSwitcher current={2} theme="dark" modality={modality} />
    </div>
  );
}
