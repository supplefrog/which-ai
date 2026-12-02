"use client";

import {
  FormEvent,
  PointerEvent as ReactPointerEvent,
  useMemo,
  useRef,
  useState,
} from "react";
import clsx from "clsx";
import { iterationFourFonts } from "./fonts";
import { IterationSwitcher, useInputModality } from "./IterationSwitcher";
import styles from "./IterationFour.module.css";

type ThreadTopic = "architecture" | "fieldwork" | "synthesis";

interface StratumNote {
  id: string;
  layerIndex: 0 | 1 | 2 | 3; // 0 = top (Today), 3 = deepest (2025)
  xPct: number; // 8..92 along cross-section
  dateLabel: string;
  title: string;
  excerpt: string;
  topic: ThreadTopic;
}

const LAYERS = [
  { id: 0, name: "This Morning", span: "Dec 2026", yBase: 54 },
  { id: 1, name: "Late Autumn", span: "Oct–Nov 2026", yBase: 120 },
  { id: 2, name: "Summer Study", span: "Jun–Aug 2026", yBase: 188 },
  { id: 3, name: "Archive Floor", span: "2025 Ledger", yBase: 256 },
] as const;

const INITIAL_STRATA_NOTES: StratumNote[] = [
  // Thread 1: Architecture (~x = 22)
  {
    id: "st-a0",
    layerIndex: 0,
    xPct: 22,
    dateLabel: "Today · 08:45",
    title: "Spatial Acoustic Sketches",
    excerpt:
      "Comparing how quiet reading rooms shape focus—re-opened the reverberation measurements from Kyoto without searching by filename.",
    topic: "architecture",
  },
  {
    id: "st-a1",
    layerIndex: 1,
    xPct: 25,
    dateLabel: "19 Oct 2026",
    title: "Library Daylight Sections",
    excerpt:
      "North-facing clerestory windows eliminate glare on paper and ink while keeping seasonal light shifts legible across the afternoon.",
    topic: "architecture",
  },
  {
    id: "st-a2",
    layerIndex: 2,
    xPct: 19,
    dateLabel: "14 Jul 2026",
    title: "Kyoto Timber Joinery Notes",
    excerpt:
      "Interlocking cypress joints hold tension without steel brackets; structure itself becomes the legible seam.",
    topic: "architecture",
  },
  {
    id: "st-a3",
    layerIndex: 3,
    xPct: 24,
    dateLabel: "08 Nov 2025",
    title: "Acoustic Decay in Stone Halls",
    excerpt:
      "Initial field notebook entries recorded before the studio renovation—automatically surfaced whenever spatial acoustics appear today.",
    topic: "architecture",
  },

  // Thread 2: Fieldwork (~x = 54)
  {
    id: "st-f0",
    layerIndex: 0,
    xPct: 54,
    dateLabel: "Today · 10:15",
    title: "Offline Voice-to-Log Pipeline",
    excerpt:
      "Short spoken field memos transcribe locally in 1.4 s and stamp themselves directly onto today’s chronological stratum.",
    topic: "fieldwork",
  },
  {
    id: "st-f1",
    layerIndex: 1,
    xPct: 51,
    dateLabel: "28 Oct 2026",
    title: "Train Ride Interviews",
    excerpt:
      "Captured three researcher stories between Osaka and Kanazawa; calendar proximity kept the route photos attached to the quotes.",
    topic: "fieldwork",
  },
  {
    id: "st-f2",
    layerIndex: 2,
    xPct: 58,
    dateLabel: "03 Aug 2026",
    title: "Waterproof Pocket Notebooks",
    excerpt:
      "Scanning two pages each evening works only when OCR lands directly in chronological context rather than an unsorted inbox.",
    topic: "fieldwork",
  },
  {
    id: "st-f3",
    layerIndex: 3,
    xPct: 52,
    dateLabel: "17 Sep 2025",
    title: "First Field Recording Index",
    excerpt:
      "Early convention for pairing timestamped audio files with short location cues so interviews stay findable years later.",
    topic: "fieldwork",
  },

  // Thread 3: Synthesis (~x = 82)
  {
    id: "st-s0",
    layerIndex: 0,
    xPct: 82,
    dateLabel: "Today · 11:30",
    title: "Essay Draft: Chronological Recall",
    excerpt:
      "People rarely remember which folder they invented in 2025, yet they immediately remember 'that week after the autumn rain.'",
    topic: "synthesis",
  },
  {
    id: "st-s1",
    layerIndex: 1,
    xPct: 79,
    dateLabel: "04 Nov 2026",
    title: "Why Tag Trees Rot",
    excerpt:
      "Taxonomy ages faster than curiosity. Time is the one coordinate that never requires refactoring when your work changes direction.",
    topic: "synthesis",
  },
  {
    id: "st-s2",
    layerIndex: 2,
    xPct: 85,
    dateLabel: "22 Jun 2026",
    title: "Episodic vs. Semantic Memory",
    excerpt:
      "Cognitive notes on why anchoring ideas to lived seasons makes retrieval far stronger than sterile hierarchical outlines.",
    topic: "synthesis",
  },
  {
    id: "st-s3",
    layerIndex: 3,
    xPct: 80,
    dateLabel: "12 Dec 2025",
    title: "Year-End Reading Ledger",
    excerpt:
      "Distilled twelve months of marginalia into five recurring questions—each linked straight back to the week it first emerged.",
    topic: "synthesis",
  },
];

const MEMORY_QUERIES = [
  {
    id: "kyoto",
    prompt: "“What was I noticing during the Kyoto timber study?”",
    window: "Jul 10 – Jul 18, 2026",
    probeTarget: 22,
    summary:
      "Reconstructs your summer study stratum alongside the autumn daylight sketches and today’s acoustic notes that evolved from it.",
  },
  {
    id: "train",
    prompt: "“Field interviews recorded on the October train trip”",
    window: "Oct 26 – Oct 30, 2026",
    probeTarget: 54,
    summary:
      "Pulls the Kansai route transcripts together with your waterproof notebook scans and today’s local transcription workflow.",
  },
  {
    id: "taxonomy",
    prompt: "“Notes on why folders fail before I started this essay”",
    window: "Jun 20 – Nov 06, 2026",
    probeTarget: 82,
    summary:
      "Threads episodic memory research from June through November’s tag critique right up to this morning’s essay draft.",
  },
] as const;

const TOPIC_LABELS: Record<ThreadTopic, string> = {
  architecture: "#architecture",
  fieldwork: "#fieldwork",
  synthesis: "#synthesis",
};

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function PageFour() {
  const modality = useInputModality();
  const [notes, setNotes] = useState<StratumNote[]>(INITIAL_STRATA_NOTES);
  const [probePct, setProbePct] = useState<number>(22);
  const [selectedLayer, setSelectedLayer] = useState<number>(0);
  const [newText, setNewText] = useState<string>("");
  const [newTopic, setNewTopic] = useState<ThreadTopic>("architecture");
  const [activeQueryId, setActiveQueryId] = useState<string>("kyoto");
  const [email, setEmail] = useState<string>("");
  const [submitted, setSubmitted] = useState<boolean>(false);

  const svgRef = useRef<SVGSVGElement>(null);
  const draggingRef = useRef<boolean>(false);
  const depositSeqRef = useRef<number>(1);

  // Pick the nearest note in each of the 4 strata to form the vertical core sample
  const coreSample = useMemo(() => {
    return LAYERS.map((layer) => {
      const candidates = notes.filter((n) => n.layerIndex === layer.id);
      let best = candidates[0];
      let bestDist = Infinity;
      for (const item of candidates) {
        const d = Math.abs(item.xPct - probePct);
        if (d < bestDist) {
          bestDist = d;
          best = item;
        }
      }
      return best;
    }).filter((n): n is StratumNote => Boolean(n));
  }, [notes, probePct]);

  const focusedNote = coreSample[selectedLayer] ?? coreSample[0];
  const activeTopic = focusedNote?.topic ?? "architecture";

  // Build copper suture line connecting notes matching the active topic across strata
  const sutureNotes = useMemo(() => {
    return LAYERS.map((layer) => {
      const sameTopic = notes.filter(
        (n) => n.layerIndex === layer.id && n.topic === activeTopic
      );
      if (sameTopic.length === 0) return null;
      return sameTopic.reduce((best, curr) =>
        Math.abs(curr.xPct - probePct) < Math.abs(best.xPct - probePct)
          ? curr
          : best
      );
    }).filter((n): n is StratumNote => n !== null);
  }, [notes, activeTopic, probePct]);

  const updateProbeFromClientX = (clientX: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const pct = clamp(((clientX - rect.left) / rect.width) * 100, 8, 92);
    setProbePct(Math.round(pct));
  };

  const handleSvgPointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    draggingRef.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    updateProbeFromClientX(event.clientX);
  };

  const handleSvgPointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (!draggingRef.current) return;
    updateProbeFromClientX(event.clientX);
  };

  const handleSvgPointerUp = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handleDepositNote = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = newText.trim();
    if (!trimmed) return;
    const anchorX =
      newTopic === "architecture" ? 28 : newTopic === "fieldwork" ? 56 : 78;
    const jitter = ((notes.length * 7) % 11) - 5;
    const xPct = clamp(anchorX + jitter, 12, 88);

    depositSeqRef.current += 1;
    const created: StratumNote = {
      id: `dep-${depositSeqRef.current}`,
      layerIndex: 0,
      xPct,
      dateLabel: "Just deposited",
      title: trimmed.length > 34 ? `${trimmed.slice(0, 34).trim()}…` : trimmed,
      excerpt: trimmed,
      topic: newTopic,
    };

    setNotes((prev) => [created, ...prev]);
    setProbePct(xPct);
    setSelectedLayer(0);
    setNewText("");
  };

  const handleMemoryQueryClick = (
    queryId: string,
    probeTarget: number
  ) => {
    setActiveQueryId(queryId);
    setProbePct(probeTarget);
    setSelectedLayer(0);
  };

  const handleEarlyAccess = (event: FormEvent) => {
    event.preventDefault();
    if (!email.trim()) return;
    setSubmitted(true);
    setEmail("");
  };

  const svgWidth = 840;
  const toSvgX = (pct: number) => (pct / 100) * svgWidth;
  const probeSvgX = toSvgX(probePct);

  const suturePath = useMemo(() => {
    if (sutureNotes.length < 2) return "";
    return sutureNotes
      .map((n, idx) => {
        const x = toSvgX(n.xPct);
        const y = LAYERS[n.layerIndex].yBase;
        if (idx === 0) return `M ${x} ${y}`;
        const prev = sutureNotes[idx - 1];
        const px = toSvgX(prev.xPct);
        const py = LAYERS[prev.layerIndex].yBase;
        const midY = (py + y) / 2;
        return `C ${px} ${midY}, ${x} ${midY}, ${x} ${y}`;
      })
      .join(" ");
  }, [sutureNotes]);

  const activeQuery =
    MEMORY_QUERIES.find((q) => q.id === activeQueryId) ?? MEMORY_QUERIES[0];

  return (
    <div
      className={clsx(styles.page, iterationFourFonts)}
      data-input-modality={modality}
    >
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <a href="#strata-probe" className={styles.brand}>
            <svg
              width="24"
              height="20"
              viewBox="0 0 24 20"
              fill="none"
              aria-hidden="true"
              className={styles.brandMark}
            >
              <path
                d="M2 5C7 3 17 7 22 4"
                stroke="#e57a54"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <path
                d="M2 10.5C8 8.5 16 12.5 22 10"
                stroke="#85cbc1"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <path
                d="M2 16C9 14.5 15 17.5 22 15.5"
                stroke="#a6bfc5"
                strokeWidth="1.3"
                strokeLinecap="round"
              />
            </svg>
            <span className={styles.brandName}>Strata</span>
            <span className={styles.brandTag}>Chronological Core Index</span>
          </a>

          <nav className={styles.nav} aria-label="Primary navigation">
            <a href="#strata-probe" className={styles.navLink}>
              Cross-Section
            </a>
            <a href="#memory-queries" className={styles.navLink}>
              Memory Queries
            </a>
            <a href="#layers" className={styles.navLink}>
              Design
            </a>
            <a href="#access" className={styles.navCta}>
              Start your timeline
            </a>
          </nav>
        </div>
      </header>

      <main className={styles.main}>
        <section className={styles.heroIntro}>
          <span className={styles.eyebrow}>Temporal Second Brain</span>
          <div className={styles.heroSplit}>
            <h1 className={styles.heroTitle}>
              Memory is layered in time, not filed in drawers.
            </h1>
            <p className={styles.heroLead}>
              Strata deposits every reading note, voice memo, and draft along a
              continuous chronological cross-section—stitching recurring ideas
              automatically across months and years.
            </p>
          </div>
        </section>

        <section
          id="strata-probe"
          className={styles.probeSection}
          aria-labelledby="probe-heading"
        >
          <div className={styles.probeToolbar}>
            <div>
              <h2 id="probe-heading" className={styles.probeTitle}>
                Geological Thought Cross-Section
              </h2>
              <p className={styles.probeSubtitle}>
                Drag the copper core-probe across the strata—or use the slider
                below—to inspect linked eras.
              </p>
            </div>

            <div className={styles.threadJumpGroup} role="group" aria-label="Jump to concept suture">
              {(
                [
                  { topic: "architecture", label: "Architecture", x: 22 },
                  { topic: "fieldwork", label: "Fieldwork", x: 54 },
                  { topic: "synthesis", label: "Synthesis", x: 82 },
                ] as const
              ).map((item) => (
                <button
                  key={item.topic}
                  type="button"
                  aria-pressed={activeTopic === item.topic}
                  className={clsx(
                    styles.threadBtn,
                    activeTopic === item.topic && styles.threadBtnActive
                  )}
                  onClick={() => {
                    setProbePct(item.x);
                    setSelectedLayer(0);
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className={styles.strataStage}>
            <svg
              ref={svgRef}
              viewBox="0 0 840 302"
              className={styles.strataSvg}
              role="img"
              aria-label={`Interactive geological strata cross-section. Core probe positioned at ${probePct}%, aligned on ${TOPIC_LABELS[activeTopic]} thread.`}
              onPointerDown={handleSvgPointerDown}
              onPointerMove={handleSvgPointerMove}
              onPointerUp={handleSvgPointerUp}
              onPointerCancel={handleSvgPointerUp}
            >
              <defs>
                <linearGradient id="strata-band-0" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1e3139" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#17262d" stopOpacity="0.95" />
                </linearGradient>
                <linearGradient id="strata-band-1" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#18272e" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#142127" stopOpacity="0.95" />
                </linearGradient>
                <linearGradient id="strata-band-2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#152228" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#111c21" stopOpacity="0.95" />
                </linearGradient>
                <linearGradient id="strata-band-3" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#111b20" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#0d1519" stopOpacity="0.95" />
                </linearGradient>
              </defs>

              {/* Contoured sedimentary bands */}
              <path
                d="M0 18 Q210 10 420 20 T840 16 L840 88 Q630 96 420 84 T0 90 Z"
                fill="url(#strata-band-0)"
                stroke="rgba(166,191,197,0.18)"
                strokeWidth="1"
              />
              <path
                d="M0 90 Q210 82 420 92 T840 88 L840 156 Q630 164 420 152 T0 158 Z"
                fill="url(#strata-band-1)"
                stroke="rgba(166,191,197,0.14)"
                strokeWidth="1"
              />
              <path
                d="M0 158 Q210 150 420 160 T840 156 L840 224 Q630 232 420 222 T0 226 Z"
                fill="url(#strata-band-2)"
                stroke="rgba(166,191,197,0.12)"
                strokeWidth="1"
              />
              <path
                d="M0 226 Q210 218 420 228 T840 224 L840 296 L0 296 Z"
                fill="url(#strata-band-3)"
                stroke="rgba(166,191,197,0.1)"
                strokeWidth="1"
              />

              {/* Layer labels pinned cleanly on left edge */}
              {LAYERS.map((layer) => (
                <g key={layer.id}>
                  <text
                    x="14"
                    y={layer.yBase - 14}
                    fill="#9eb8be"
                    fontSize="10.5"
                    fontFamily="monospace"
                    fontWeight="600"
                  >
                    {layer.name}
                  </text>
                  <text
                    x="14"
                    y={layer.yBase}
                    fill="#8da9b0"
                    fontSize="9.5"
                    fontFamily="monospace"
                  >
                    {layer.span}
                  </text>
                </g>
              ))}

              {/* Active copper suture thread stitching across eras */}
              {suturePath && (
                <path
                  d={suturePath}
                  fill="none"
                  stroke="#e57a54"
                  strokeWidth="2.2"
                  strokeDasharray="5 4"
                />
              )}

              {/* Vertical draggable Core-Probe line */}
              <line
                x1={probeSvgX}
                y1="10"
                x2={probeSvgX}
                y2="294"
                stroke="#f29b7b"
                strokeWidth="1.6"
              />
              <rect
                x={probeSvgX - 24}
                y="4"
                width="48"
                height="18"
                rx="4"
                fill="#e57a54"
              />
              <text
                x={probeSvgX}
                y="16"
                textAnchor="middle"
                fill="#0f171b"
                fontSize="9.5"
                fontFamily="monospace"
                fontWeight="700"
              >
                PROBE
              </text>

              {/* Plotted note crystals across strata */}
              {notes.map((note) => {
                const cx = toSvgX(note.xPct);
                const cy = LAYERS[note.layerIndex].yBase;
                const isInSuture = sutureNotes.some((s) => s.id === note.id);
                const isFocused = focusedNote?.id === note.id;
                return (
                  <g
                    key={note.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      setProbePct(note.xPct);
                      setSelectedLayer(note.layerIndex);
                    }}
                    className={styles.crystalGroup}
                  >
                    {isFocused && (
                      <circle
                        cx={cx}
                        cy={cy}
                        r="14"
                        fill="rgba(229, 122, 84, 0.22)"
                        stroke="#f29b7b"
                        strokeWidth="1.2"
                      />
                    )}
                    <polygon
                      points={`${cx},${cy - 7} ${cx + 7},${cy} ${cx},${cy + 7} ${cx - 7},${cy}`}
                      fill={
                        isFocused
                          ? "#e57a54"
                          : isInSuture
                            ? "#f29b7b"
                            : "#85cbc1"
                      }
                      stroke="#0f171b"
                      strokeWidth="1.5"
                    />
                  </g>
                );
              })}
            </svg>

            <div className={styles.sliderStrip}>
              <label htmlFor="strata-probe-slider" className={styles.sliderLabel}>
                Core probe position:{" "}
                <strong className={styles.tabularNum}>{probePct}%</strong> ·{" "}
                <span className={styles.topicReadout}>
                  {TOPIC_LABELS[activeTopic]}
                </span>
              </label>
              <input
                id="strata-probe-slider"
                type="range"
                min={8}
                max={92}
                step={1}
                value={probePct}
                onChange={(e) => setProbePct(Number(e.target.value))}
                className={styles.probeSlider}
              />
            </div>
          </div>

          <div className={styles.coreLayout}>
            <div className={styles.coreStack} aria-label="Extracted vertical core sample">
              <div className={styles.coreStackHeader}>
                <span className={styles.coreLabel}>Extracted Core Sample</span>
                <span className={styles.coreMeta}>
                  4 chronological strata aligned
                </span>
              </div>
              <div className={styles.layerCards}>
                {coreSample.map((item) => {
                  const isSel = item.layerIndex === selectedLayer;
                  const layerMeta = LAYERS[item.layerIndex];
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={isSel}
                      className={clsx(
                        styles.layerCard,
                        isSel && styles.layerCardActive
                      )}
                      onClick={() => setSelectedLayer(item.layerIndex)}
                    >
                      <div className={styles.layerCardTop}>
                        <span className={styles.layerBadge}>
                          {layerMeta.name}
                        </span>
                        <span className={styles.layerDate}>
                          {item.dateLabel}
                        </span>
                      </div>
                      <span className={styles.layerCardTitle}>{item.title}</span>
                      <span className={styles.layerCardTopic}>
                        {TOPIC_LABELS[item.topic]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className={styles.detailColumn}>
              {focusedNote && (
                <article className={styles.detailCard}>
                  <div className={styles.detailMeta}>
                    <span className={styles.detailEpoch}>
                      {LAYERS[focusedNote.layerIndex].name} ·{" "}
                      {focusedNote.dateLabel}
                    </span>
                    <span className={styles.detailTopic}>
                      {TOPIC_LABELS[focusedNote.topic]}
                    </span>
                  </div>
                  <h3 className={styles.detailHeading}>{focusedNote.title}</h3>
                  <p className={styles.detailExcerpt}>{focusedNote.excerpt}</p>
                  <div className={styles.detailFooter}>
                    Stitched across{" "}
                    <strong className={styles.tabularNum}>
                      {sutureNotes.length}
                    </strong>{" "}
                    strata on the {TOPIC_LABELS[activeTopic]} thread.
                  </div>
                </article>
              )}

              <form onSubmit={handleDepositNote} className={styles.depositForm}>
                <label htmlFor="strata-deposit" className={styles.depositLabel}>
                  Deposit a note into today’s top stratum
                </label>
                <input
                  id="strata-deposit"
                  type="text"
                  value={newText}
                  onChange={(e) => setNewText(e.target.value)}
                  placeholder="Write an observation to stitch down into past eras..."
                  className={styles.depositInput}
                />
                <div className={styles.depositRow}>
                  <div
                    className={styles.topicChoices}
                    role="group"
                    aria-label="Choose thread tag"
                  >
                    {(["architecture", "fieldwork", "synthesis"] as ThreadTopic[]).map(
                      (topic) => (
                        <button
                          key={topic}
                          type="button"
                          aria-pressed={newTopic === topic}
                          className={clsx(
                            styles.topicChoiceBtn,
                            newTopic === topic && styles.topicChoiceActive
                          )}
                          onClick={() => setNewTopic(topic)}
                        >
                          {TOPIC_LABELS[topic]}
                        </button>
                      )
                    )}
                  </div>
                  <button type="submit" className={styles.depositSubmit}>
                    Deposit
                  </button>
                </div>
              </form>
            </div>
          </div>
        </section>

        <section
          id="memory-queries"
          className={styles.memorySection}
          aria-labelledby="memory-heading"
        >
          <div className={styles.sectionHeader}>
            <span className={styles.eyebrow}>Query by Season, Not Filename</span>
            <h2 id="memory-heading" className={styles.sectionHeading}>
              Ask the way you actually remember.
            </h2>
          </div>

          <div className={styles.memoryGrid}>
            <div className={styles.queryList} role="group" aria-label="Sample memory prompts">
              {MEMORY_QUERIES.map((q) => {
                const isSelected = q.id === activeQuery.id;
                return (
                  <button
                    key={q.id}
                    type="button"
                    aria-pressed={isSelected}
                    className={clsx(
                      styles.queryBtn,
                      isSelected && styles.queryBtnActive
                    )}
                    onClick={() => handleMemoryQueryClick(q.id, q.probeTarget)}
                  >
                    <span className={styles.queryPrompt}>{q.prompt}</span>
                    <span className={styles.queryWindow}>{q.window}</span>
                  </button>
                );
              })}
            </div>

            <div className={styles.queryResultPanel}>
              <span className={styles.resultWindow}>
                Reconstructed window · {activeQuery.window}
              </span>
              <p className={styles.resultSummary}>{activeQuery.summary}</p>
              <a href="#strata-probe" className={styles.resultJump}>
                Inspect aligned core sample above
              </a>
            </div>
          </div>
        </section>

        <section
          id="layers"
          className={styles.principlesSection}
          aria-labelledby="layers-heading"
        >
          <span className={styles.eyebrow}>Core Principles</span>
          <h2 id="layers-heading" className={styles.sectionHeading}>
            A timeline that grows sharper every year.
          </h2>

          <div className={styles.strataBands}>
            <div className={styles.strataBandRow}>
              <h3 className={styles.bandTitle}>Zero folder decisions at capture</h3>
              <p className={styles.bandCopy}>
                Every thought enters at the current timestamp. You never stall a
                train of thought trying to decide where a note belongs in a
                nested tree.
              </p>
            </div>
            <div className={styles.strataBandRow}>
              <h3 className={styles.bandTitle}>Automatic cross-era sutures</h3>
              <p className={styles.bandCopy}>
                Recurring themes weave vertical threads through past seasons, so
                revisiting an old topic immediately exposes how your earlier
                self approached it.
              </p>
            </div>
            <div className={styles.strataBandRow}>
              <h3 className={styles.bandTitle}>Local ledger on your machine</h3>
              <p className={styles.bandCopy}>
                Stored as chronological Markdown logs indexed locally with zero
                cloud lock-in and full offline speed.
              </p>
            </div>
          </div>
        </section>

        <section id="access" className={styles.accessSection}>
          <div className={styles.accessCard}>
            <div>
              <span className={styles.eyebrow}>Desktop Release</span>
              <h2 className={styles.accessTitle}>
                Start laying down your own strata.
              </h2>
              <p className={styles.accessDesc}>
                Import existing daily journals or Markdown vaults and explore
                their chronological cross-section offline.
              </p>
            </div>
            <form onSubmit={handleEarlyAccess} className={styles.accessForm}>
              <label htmlFor="strata-email" className={styles.srOnly}>
                Email address for early build
              </label>
              <input
                id="strata-email"
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (submitted) setSubmitted(false);
                }}
                placeholder="fieldnotes@domain.org"
                className={styles.accessInput}
              />
              <button type="submit" className={styles.accessBtn}>
                Request desktop build
              </button>
              {submitted && (
                <p className={styles.accessConfirm} role="status">
                  Saved. You are on the list for the next offline desktop
                  release.
                </p>
              )}
            </form>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <span className={styles.footerBrand}>Strata · Temporal Second Brain</span>
          <span className={styles.footerMeta}>
            Chronological Markdown Ledger · Edition 4 of 5
          </span>
        </div>
      </footer>

      <IterationSwitcher current={4} theme="dark" modality={modality} />
    </div>
  );
}
