"use client";

import {
  FormEvent,
  KeyboardEvent,
  PointerEvent as ReactPointerEvent,
  useMemo,
  useRef,
  useState,
} from "react";
import clsx from "clsx";
import { iterationFiveFonts } from "./fonts";
import { IterationSwitcher, useInputModality } from "./IterationSwitcher";
import styles from "./IterationFive.module.css";

type CardKind = "claim" | "diagram" | "excerpt" | "question" | "reference";
type LayoutMode = "scatter" | "critique" | "linear";

interface BoardCard {
  id: string;
  code: string;
  kind: CardKind;
  title: string;
  body: string;
  x: number; // percentage 2..66 (left edge on desktop board)
  y: number; // percentage 4..68 (top edge on desktop board)
  z: number;
}

interface BoardThread {
  from: string;
  to: string;
}

const KIND_LABELS: Record<CardKind, string> = {
  claim: "Thesis",
  diagram: "Schematic",
  excerpt: "Excerpt",
  question: "Question",
  reference: "Source",
};

const INITIAL_CARDS: BoardCard[] = [
  {
    id: "thesis",
    code: "A·01",
    kind: "claim",
    title: "Spatial proximity exposes argument gaps",
    body: "Pinning competing claims side by side reveals missing transitions long before you wrestle with a linear document.",
    x: 4,
    y: 7,
    z: 3,
  },
  {
    id: "diagram",
    code: "B·02",
    kind: "diagram",
    title: "Board-to-Draft Flow",
    body: "Two-dimensional clusters compile cleanly into ordered Markdown headings based on where you place each card.",
    x: 37,
    y: 5,
    z: 2,
  },
  {
    id: "excerpt",
    code: "C·03",
    kind: "excerpt",
    title: "Wall vs. Scrolling Window",
    body: "“A studio pinboard holds an entire monograph in a single glance; a narrow scrolling window hides everything past twenty lines.”",
    x: 68,
    y: 12,
    z: 2,
  },
  {
    id: "question",
    code: "D·04",
    kind: "question",
    title: "Preserve positions after publishing?",
    body: "Keep board coordinates in a lightweight sidecar file so revisiting an essay six months later reopens the exact studio table.",
    x: 15,
    y: 54,
    z: 2,
  },
  {
    id: "reference",
    code: "E·05",
    kind: "reference",
    title: "Plain Markdown + Local Coordinates",
    body: "Each card is a standard .md file in your folder; Plinth stores only x/y geometry and thread pointers locally.",
    x: 52,
    y: 56,
    z: 2,
  },
];

const INITIAL_THREADS: BoardThread[] = [
  { from: "thesis", to: "diagram" },
  { from: "diagram", to: "excerpt" },
  { from: "thesis", to: "question" },
  { from: "diagram", to: "reference" },
  { from: "question", to: "reference" },
];

const PRESET_COORDS: Record<LayoutMode, Record<string, { x: number; y: number }>> = {
  scatter: {
    thesis: { x: 4, y: 7 },
    diagram: { x: 37, y: 5 },
    excerpt: { x: 68, y: 12 },
    question: { x: 15, y: 54 },
    reference: { x: 52, y: 56 },
  },
  critique: {
    thesis: { x: 5, y: 8 },
    question: { x: 5, y: 52 },
    diagram: { x: 38, y: 28 },
    excerpt: { x: 68, y: 8 },
    reference: { x: 68, y: 52 },
  },
  linear: {
    thesis: { x: 4, y: 8 },
    excerpt: { x: 36, y: 8 },
    diagram: { x: 68, y: 8 },
    question: { x: 18, y: 54 },
    reference: { x: 54, y: 54 },
  },
};

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function PageFive() {
  const modality = useInputModality();
  const [cards, setCards] = useState<BoardCard[]>(INITIAL_CARDS);
  const [threads, setThreads] = useState<BoardThread[]>(INITIAL_THREADS);
  const [selectedId, setSelectedId] = useState<string>("thesis");
  const [layoutMode, setLayoutMode] = useState<LayoutMode>("scatter");
  const [showOutline, setShowOutline] = useState<boolean>(true);
  const [newCardTitle, setNewCardTitle] = useState<string>("");
  const [newCardKind, setNewCardKind] = useState<CardKind>("claim");
  const [copyFeedback, setCopyFeedback] = useState<string>("");
  const [studioEmail, setStudioEmail] = useState<string>("");
  const [studioSaved, setStudioSaved] = useState<boolean>(false);

  const boardRef = useRef<HTMLDivElement>(null);
  const zCounterRef = useRef<number>(10);
  const pinSeqRef = useRef<number>(1);
  const dragStateRef = useRef<{
    id: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const selectedCard = cards.find((c) => c.id === selectedId) ?? cards[0];

  const selectAndElevate = (id: string) => {
    setSelectedId(id);
    zCounterRef.current += 1;
    const nextZ = zCounterRef.current;
    setCards((prev) =>
      prev.map((c) => (c.id === id ? { ...c, z: nextZ } : c))
    );
  };

  const handleCardPointerDown = (
    event: ReactPointerEvent<HTMLDivElement>,
    card: BoardCard
  ) => {
    // Only initiate spatial drag when desktop board layout is active (width >= 760px)
    const board = boardRef.current;
    if (!board || board.getBoundingClientRect().width < 680) {
      selectAndElevate(card.id);
      return;
    }
    selectAndElevate(card.id);
    dragStateRef.current = {
      id: card.id,
      startClientX: event.clientX,
      startClientY: event.clientY,
      origX: card.x,
      origY: card.y,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handleCardPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    const board = boardRef.current;
    if (!drag || !board) return;

    const rect = board.getBoundingClientRect();
    const deltaXPct = ((event.clientX - drag.startClientX) / rect.width) * 100;
    const deltaYPct = ((event.clientY - drag.startClientY) / rect.height) * 100;
    const nx = clamp(Math.round((drag.origX + deltaXPct) * 10) / 10, 2, 70);
    const ny = clamp(Math.round((drag.origY + deltaYPct) * 10) / 10, 4, 70);

    setCards((prev) =>
      prev.map((c) => (c.id === drag.id ? { ...c, x: nx, y: ny } : c))
    );
  };

  const handleCardPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    dragStateRef.current = null;
  };

  const handleCardKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    card: BoardCard
  ) => {
    const step = 4;
    let dx = 0;
    let dy = 0;
    if (event.key === "ArrowLeft") dx = -step;
    else if (event.key === "ArrowRight") dx = step;
    else if (event.key === "ArrowUp") dy = -step;
    else if (event.key === "ArrowDown") dy = step;
    else return;

    event.preventDefault();
    setSelectedId(card.id);
    setCards((prev) =>
      prev.map((c) =>
        c.id === card.id
          ? {
              ...c,
              x: clamp(Math.round((c.x + dx) * 10) / 10, 2, 70),
              y: clamp(Math.round((c.y + dy) * 10) / 10, 4, 70),
            }
          : c
      )
    );
  };

  const handleApplyLayout = (mode: LayoutMode) => {
    setLayoutMode(mode);
    const preset = PRESET_COORDS[mode];
    setCards((prev) =>
      prev.map((card, idx) => {
        const mapped = preset[card.id];
        if (mapped) {
          return { ...card, x: mapped.x, y: mapped.y };
        }
        return {
          ...card,
          x: clamp(8 + ((idx * 24) % 60), 4, 68),
          y: clamp(28 + ((idx * 17) % 40), 8, 66),
        };
      })
    );
  };

  const handlePinNewCard = (event: FormEvent) => {
    event.preventDefault();
    const title = newCardTitle.trim();
    if (!title) return;

    zCounterRef.current += 1;
    pinSeqRef.current += 1;
    const id = `pin-${pinSeqRef.current}`;
    const letter = String.fromCharCode(65 + (cards.length % 26));
    const num = String(cards.length + 1).padStart(2, "0");
    const created: BoardCard = {
      id,
      code: `${letter}·${num}`,
      kind: newCardKind,
      title,
      body: `Pinned onto the studio board and linked to ${selectedCard.code}. Drag or nudge with arrow keys to reorder its position in the synthesized outline.`,
      x: clamp(22 + ((cards.length * 13) % 44), 4, 68),
      y: clamp(26 + ((cards.length * 11) % 38), 6, 66),
      z: zCounterRef.current,
    };

    setCards((prev) => [...prev, created]);
    setThreads((prev) => [...prev, { from: selectedId, to: id }]);
    setSelectedId(id);
    setNewCardTitle("");
  };

  // Reading order derived strictly from live spatial board coordinates (rows of 24% height, then left-to-right)
  const synthesizedOutline = useMemo(() => {
    return [...cards].sort((a, b) => {
      const rowA = Math.floor(a.y / 26);
      const rowB = Math.floor(b.y / 26);
      if (rowA !== rowB) return rowA - rowB;
      return a.x - b.x;
    });
  }, [cards]);

  const handleCopyOutline = async () => {
    const markdown = synthesizedOutline
      .map(
        (card, index) =>
          `## ${index + 1}. ${card.title}\n\n${card.body}\n`
      )
      .join("\n");

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(markdown);
        setCopyFeedback("Copied Markdown");
      } else {
        setCopyFeedback("Clipboard unavailable");
      }
    } catch {
      setCopyFeedback("Copy blocked by browser");
    }
    window.setTimeout(() => setCopyFeedback(""), 2200);
  };

  const handleStudioSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!studioEmail.trim()) return;
    setStudioSaved(true);
    setStudioEmail("");
  };

  const cardById = useMemo(() => {
    const map = new Map<string, BoardCard>();
    for (const c of cards) map.set(c.id, c);
    return map;
  }, [cards]);

  return (
    <div
      className={clsx(styles.page, iterationFiveFonts)}
      data-input-modality={modality}
    >
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <a href="#pinboard" className={styles.brand}>
            <svg
              width="22"
              height="22"
              viewBox="0 0 22 22"
              fill="none"
              aria-hidden="true"
              className={styles.brandMark}
            >
              <rect
                x="2.5"
                y="2.5"
                width="17"
                height="17"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <line
                x1="7"
                y1="7"
                x2="15"
                y2="15"
                stroke="#1d4ed8"
                strokeWidth="1.5"
              />
              <circle cx="7" cy="7" r="2.2" fill="#1d4ed8" />
              <circle cx="15" cy="15" r="2.2" fill="#101828" />
            </svg>
            <span className={styles.brandWord}>Plinth</span>
            <span className={styles.brandSub}>Spatial Studio Table</span>
          </a>

          <nav className={styles.nav} aria-label="Primary navigation">
            <a href="#pinboard" className={styles.navLink}>
              Pinboard
            </a>
            <a href="#dual-mode" className={styles.navLink}>
              Synthesis
            </a>
            <a href="#studio-invite" className={styles.navCta}>
              Open studio preview
            </a>
          </nav>
        </div>
      </header>

      <main className={styles.main}>
        <section className={styles.heroIntro}>
          <div className={styles.heroMetaRow}>
            <span className={styles.eyebrow}>Architectural Second Brain</span>
            <span className={styles.monoCoords}>
              Selected {selectedCard.code} · x:{Math.round(selectedCard.x)} y:
              {Math.round(selectedCard.y)}
            </span>
          </div>

          <div className={styles.heroBanner}>
            <h1 className={styles.heroTitle}>
              Think in <em>space</em>. Publish in sequence.
            </h1>
            <p className={styles.heroLead}>
              Plinth gives visual thinkers a sunlit drafting table for excerpts,
              diagrams, and questions—then compiles your spatial arrangement
              directly into an ordered Markdown outline.
            </p>
          </div>
        </section>

        <section
          id="pinboard"
          className={styles.pinboardSection}
          aria-labelledby="pinboard-heading"
        >
          <h2 id="pinboard-heading" className={styles.srOnly}>
            Interactive spatial pinboard and real-time linear outline synthesizer
          </h2>

          <div className={styles.boardToolbar}>
            <div className={styles.presetScroller}>
              <div
                className={styles.presetGroup}
                role="group"
                aria-label="Arrange board layout presets"
              >
                {(
                  [
                    { id: "scatter", label: "Studio Scatter" },
                    { id: "critique", label: "Two-Column Critique" },
                    { id: "linear", label: "Linear Grid" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={layoutMode === item.id}
                    className={clsx(
                      styles.presetBtn,
                      layoutMode === item.id && styles.presetBtnActive
                    )}
                    onClick={() => handleApplyLayout(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.toolbarRight}>
              <span className={styles.boardHint}>
                Drag cards on desktop · Arrow keys nudge selected card
              </span>
              <button
                type="button"
                aria-pressed={showOutline}
                className={clsx(
                  styles.outlineToggleBtn,
                  showOutline && styles.outlineToggleActive
                )}
                onClick={() => setShowOutline((prev) => !prev)}
              >
                {showOutline ? "Hide Essay Outline" : "Synthesize Outline"}
              </button>
            </div>
          </div>

          <div
            className={clsx(
              styles.workspaceGrid,
              !showOutline && styles.workspaceFull
            )}
          >
            <div className={styles.tableColumn}>
              <div ref={boardRef} className={styles.draftingBoard}>
                {/* Shared-geometry blueprint SVG threads drawn directly from live card percentages */}
                <svg
                  className={styles.threadSvg}
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  {threads.map((edge, idx) => {
                    const a = cardById.get(edge.from);
                    const b = cardById.get(edge.to);
                    if (!a || !b) return null;
                    const ax = a.x + 14;
                    const ay = a.y + 14;
                    const bx = b.x + 14;
                    const by = b.y + 14;
                    const active =
                      edge.from === selectedId || edge.to === selectedId;
                    return (
                      <line
                        key={`${edge.from}-${edge.to}-${idx}`}
                        x1={ax}
                        y1={ay}
                        x2={bx}
                        y2={by}
                        className={
                          active ? styles.threadLineActive : styles.threadLine
                        }
                        vectorEffect="non-scaling-stroke"
                      />
                    );
                  })}
                </svg>

                {cards.map((card) => {
                  const isSel = card.id === selectedId;
                  return (
                    <div
                      key={card.id}
                      style={{
                        left: `${card.x}%`,
                        top: `${card.y}%`,
                        zIndex: card.z,
                      }}
                      className={clsx(
                        styles.boardCard,
                        isSel && styles.boardCardSelected
                      )}
                      onPointerDown={(e) => handleCardPointerDown(e, card)}
                      onPointerMove={handleCardPointerMove}
                      onPointerUp={handleCardPointerUp}
                      onPointerCancel={handleCardPointerUp}
                    >
                      <button
                        type="button"
                        aria-pressed={isSel}
                        aria-label={`${card.code} ${card.title}. Select or use arrow keys to nudge position on the studio board.`}
                        onKeyDown={(e) => handleCardKeyDown(e, card)}
                        onClick={() => selectAndElevate(card.id)}
                        className={styles.cardHeaderBtn}
                      >
                        <span className={styles.cardCode}>{card.code}</span>
                        <span className={styles.cardKind}>
                          {KIND_LABELS[card.kind]}
                        </span>
                      </button>

                      <h3 className={styles.cardTitle}>{card.title}</h3>

                      {card.kind === "diagram" ? (
                        <div className={styles.cardSchematic}>
                          <svg
                            viewBox="0 0 180 56"
                            className={styles.schematicSvg}
                            role="img"
                            aria-label="Schematic showing spatial cards compiling into sequential document outline"
                          >
                            <rect
                              x="6"
                              y="8"
                              width="34"
                              height="16"
                              rx="2"
                              fill="#ebeef3"
                              stroke="#1d4ed8"
                              strokeWidth="1.2"
                            />
                            <rect
                              x="48"
                              y="28"
                              width="34"
                              height="16"
                              rx="2"
                              fill="#ebeef3"
                              stroke="#101828"
                              strokeWidth="1.2"
                            />
                            <line
                              x1="40"
                              y1="16"
                              x2="48"
                              y2="36"
                              stroke="#1d4ed8"
                              strokeWidth="1.2"
                              strokeDasharray="2 2"
                            />
                            <line
                              x1="92"
                              y1="28"
                              x2="112"
                              y2="28"
                              stroke="#1d4ed8"
                              strokeWidth="1.4"
                            />
                            <polyline
                              points="107,23 113,28 107,33"
                              fill="none"
                              stroke="#1d4ed8"
                              strokeWidth="1.4"
                            />
                            <rect
                              x="122"
                              y="8"
                              width="50"
                              height="40"
                              rx="2"
                              fill="#ffffff"
                              stroke="#101828"
                              strokeWidth="1.2"
                            />
                            <line
                              x1="130"
                              y1="18"
                              x2="162"
                              y2="18"
                              stroke="#1d4ed8"
                              strokeWidth="2"
                            />
                            <line
                              x1="130"
                              y1="28"
                              x2="158"
                              y2="28"
                              stroke="#475467"
                              strokeWidth="1.5"
                            />
                            <line
                              x1="130"
                              y1="38"
                              x2="154"
                              y2="38"
                              stroke="#475467"
                              strokeWidth="1.5"
                            />
                          </svg>
                          <p className={styles.cardBody}>{card.body}</p>
                        </div>
                      ) : (
                        <p className={styles.cardBody}>{card.body}</p>
                      )}
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handlePinNewCard} className={styles.pinComposer}>
                <label htmlFor="plinth-new-card" className={styles.pinLabel}>
                  Pin a card onto the table (links to {selectedCard.code})
                </label>
                <div className={styles.pinControls}>
                  <input
                    id="plinth-new-card"
                    type="text"
                    value={newCardTitle}
                    onChange={(e) => setNewCardTitle(e.target.value)}
                    placeholder="e.g. Counter-argument on linear drafts..."
                    className={styles.pinInput}
                  />
                  <div className={styles.selectWrap}>
                    <label htmlFor="plinth-card-kind" className={styles.srOnly}>
                      Card type
                    </label>
                    <select
                      id="plinth-card-kind"
                      value={newCardKind}
                      onChange={(e) =>
                        setNewCardKind(e.target.value as CardKind)
                      }
                      className={styles.kindSelect}
                    >
                      <option value="claim">Thesis</option>
                      <option value="excerpt">Excerpt</option>
                      <option value="question">Question</option>
                      <option value="reference">Source</option>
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
                  <button type="submit" className={styles.pinSubmit}>
                    Pin card
                  </button>
                </div>
              </form>
            </div>

            {showOutline && (
              <aside
                className={styles.outlineDrawer}
                aria-label="Live synthesized linear outline"
              >
                <div className={styles.outlineHeader}>
                  <div>
                    <span className={styles.outlineEyebrow}>
                      Live Linear Synthesis
                    </span>
                    <h3 className={styles.outlineTitle}>
                      Draft Order ({synthesizedOutline.length} sections)
                    </h3>
                  </div>
                  <button
                    type="button"
                    className={styles.copyBtn}
                    onClick={handleCopyOutline}
                  >
                    {copyFeedback || "Copy .md"}
                  </button>
                </div>

                <p className={styles.outlineNote}>
                  Drag or nudge any card on the board to watch your document’s
                  reading sequence update automatically.
                </p>

                <ol className={styles.outlineList}>
                  {synthesizedOutline.map((card, idx) => {
                    const isSel = card.id === selectedId;
                    return (
                      <li key={card.id}>
                        <button
                          type="button"
                          aria-pressed={isSel}
                          className={clsx(
                            styles.outlineItemBtn,
                            isSel && styles.outlineItemActive
                          )}
                          onClick={() => selectAndElevate(card.id)}
                        >
                          <span className={styles.outlineIndex}>
                            {idx + 1}
                          </span>
                          <span className={styles.outlineTextCol}>
                            <span className={styles.outlineItemTitle}>
                              {card.title}
                            </span>
                            <span className={styles.outlineItemMeta}>
                              {card.code} · {KIND_LABELS[card.kind]}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </aside>
            )}
          </div>
        </section>

        <section
          id="dual-mode"
          className={styles.dualSection}
          aria-labelledby="dual-heading"
        >
          <span className={styles.eyebrow}>Spatial-to-Linear Craft</span>
          <h2 id="dual-heading" className={styles.sectionHeading}>
            Never choose between a whiteboard and a clean Markdown folder.
          </h2>

          <div className={styles.dualGrid}>
            <div className={styles.dualCol}>
              <h3 className={styles.dualTitle}>Two dimensions for discovery</h3>
              <p className={styles.dualCopy}>
                Spread excerpts, sketches, and open questions across an infinite
                drafting mat. Group contradictory evidence physically before you
                commit to a thesis or outline hierarchy.
              </p>
            </div>
            <div className={styles.dualCol}>
              <h3 className={styles.dualTitle}>One dimension for writing</h3>
              <p className={styles.dualCopy}>
                Compile any selection of cards into a clean sequential Markdown
                draft with a single toggle—while every card remains linked back
                to its spatial canvas on disk.
              </p>
            </div>
          </div>
        </section>

        <section id="studio-invite" className={styles.inviteSection}>
          <div className={styles.inviteBox}>
            <div>
              <span className={styles.eyebrow}>Local Studio App</span>
              <h2 className={styles.inviteTitle}>
                Bring a drafting table to your Markdown vault.
              </h2>
              <p className={styles.inviteDesc}>
                Native desktop builds for macOS, Windows, and Linux. Works on
                any local directory of Markdown notes with zero cloud lock-in.
              </p>
            </div>

            <form onSubmit={handleStudioSubmit} className={styles.inviteForm}>
              <label htmlFor="plinth-email" className={styles.srOnly}>
                Email address for studio preview
              </label>
              <input
                id="plinth-email"
                type="email"
                required
                value={studioEmail}
                onChange={(e) => {
                  setStudioEmail(e.target.value);
                  if (studioSaved) setStudioSaved(false);
                }}
                placeholder="architect@studio.org"
                className={styles.inviteInput}
              />
              <button type="submit" className={styles.inviteBtn}>
                Request desktop preview
              </button>
              {studioSaved && (
                <p className={styles.inviteConfirm} role="status">
                  Noted. We will email the local desktop installer when the next
                  release opens.
                </p>
              )}
            </form>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <span className={styles.footerBrand}>Plinth · Spatial Pinboard</span>
          <span className={styles.footerMeta}>
            Local Markdown + Canvas Coordinates · Edition 5 of 5
          </span>
        </div>
      </footer>

      <IterationSwitcher current={5} theme="light" modality={modality} />
    </div>
  );
}
