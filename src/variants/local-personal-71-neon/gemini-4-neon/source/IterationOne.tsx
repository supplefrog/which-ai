"use client";

import {
  FormEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import clsx from "clsx";
import { iterationOneFonts } from "./fonts";
import { IterationSwitcher, useInputModality } from "./IterationSwitcher";
import styles from "./IterationOne.module.css";

interface MarginAnnotation {
  id: string;
  folioId: string;
  phrase: string;
  code: string;
  noteTitle: string;
  noteBody: string;
  recordedAt: string;
  tags: string[];
  linkedTo?: { folioId: string; annotationId: string; label: string }[];
}

interface FolioPassage {
  id: string;
  shelfMark: string;
  shortTitle: string;
  sourceAuthor: string;
  sourceWork: string;
  year: string;
  pageRef: string;
  segments: Array<{ text: string; annotationId?: string }>;
}

const FOLIOS: readonly FolioPassage[] = [
  {
    id: "memory",
    shelfMark: "FOL. 14b",
    shortTitle: "Architecture of Memory",
    sourceAuthor: "Frances A. Yates",
    sourceWork: "Notes on Spatial Loci & Commonplace Books",
    year: "1966 / excerpt",
    pageRef: "pp. 208–209",
    segments: [
      {
        text: "A notebook fails the moment it becomes a warehouse of isolated clippings. What survives across decades is never the raw volume of saved text, but ",
      },
      {
        text: "the visible bridge between a borrowed sentence and the question you were carrying when you underlined it",
        annotationId: "m-bridge",
      },
      {
        text: ". Renaissance scholars kept wide margins deliberately: the white border was not wasted paper, it was ",
      },
      {
        text: "an active workshop where two authors could argue on the same spread",
        annotationId: "m-workshop",
      },
      {
        text: ". When an idea returns six months later in an unrelated monograph, ",
      },
      {
        text: "recognition happens in the margin before it ever reaches a formal outline",
        annotationId: "m-recognition",
      },
      {
        text: ".",
      },
    ],
  },
  {
    id: "cybernetics",
    shelfMark: "FOL. 27a",
    shortTitle: "Cybernetic Feedback",
    sourceAuthor: "W. Ross Ashby",
    sourceWork: "Notebook on Requisite Variety",
    year: "1956 / excerpt",
    pageRef: "pp. 114–115",
    segments: [
      {
        text: "Every personal archive eventually hits an inflection point where filing consumes more energy than thinking. To stay useful, ",
      },
      {
        text: "the indexing structure must absorb variety without asking the writer to invent a new folder every afternoon",
        annotationId: "c-variety",
      },
      {
        text: ". Fixed hierarchies fracture whenever a concept belongs equally to biology, economics, and interface craft. Instead, ",
      },
      {
        text: "small atomic observations linked by context self-organize as your vocabulary matures",
        annotationId: "c-atomic",
      },
      {
        text: ", turning yesterday’s stray remark into ",
      },
      {
        text: "a steering signal for today’s draft",
        annotationId: "c-signal",
      },
      {
        text: ".",
      },
    ],
  },
  {
    id: "taxonomy",
    shelfMark: "FOL. 41c",
    shortTitle: "Botanical Specimen Sheets",
    sourceAuthor: "Carl Linnaeus",
    sourceWork: "Herbarium Cabinets & Slip Indexing",
    year: "1758 / study note",
    pageRef: "cabinet IV",
    segments: [
      {
        text: "Before bound reference volumes froze species in a single page order, naturalists pinned dried specimens onto loose folio sheets. The brilliance of loose leaves lay in ",
      },
      {
        text: "re-arranging physical sheets side by side whenever a new specimen challenged an old family boundary",
        annotationId: "t-loose",
      },
      {
        text: ". Each sheet kept its collection date, field locality, and ",
      },
      {
        text: "handwritten corrections layered cleanly in the lower corner without erasing the original field note",
        annotationId: "t-layers",
      },
      {
        text: ". A trustworthy second brain preserves both ",
      },
      {
        text: "the primary quotation and the trail of how your own mind changed",
        annotationId: "t-trail",
      },
      {
        text: ".",
      },
    ],
  },
];

const INITIAL_ANNOTATIONS: Record<string, MarginAnnotation> = {
  "m-bridge": {
    id: "m-bridge",
    folioId: "memory",
    phrase:
      "the visible bridge between a borrowed sentence and the question you were carrying when you underlined it",
    code: "M·14.1",
    noteTitle: "Keep the question attached to the quote",
    noteBody:
      "Bare highlights go stale within two weeks because you forget why a line mattered. Anchoring a one-line question beside the quote preserves its utility months later.",
    recordedAt: "14 Oct · 09:18",
    tags: ["reading-craft", "context"],
    linkedTo: [
      {
        folioId: "taxonomy",
        annotationId: "t-trail",
        label: "FOL. 41c · Trail of revision",
      },
    ],
  },
  "m-workshop": {
    id: "m-workshop",
    folioId: "memory",
    phrase: "an active workshop where two authors could argue on the same spread",
    code: "M·14.2",
    noteTitle: "Dialogue beats passive clipping",
    noteBody:
      "When Margina detects a shared citation or tag across folios, it pins the conflicting excerpt quietly in the opposite rail instead of burying it behind search.",
    recordedAt: "18 Oct · 21:04",
    tags: ["synthesis", "commonplace"],
    linkedTo: [
      {
        folioId: "cybernetics",
        annotationId: "c-atomic",
        label: "FOL. 27a · Atomic observations",
      },
    ],
  },
  "m-recognition": {
    id: "m-recognition",
    folioId: "memory",
    phrase:
      "recognition happens in the margin before it ever reaches a formal outline",
    code: "M·14.3",
    noteTitle: "Drafts emerge from dense margins",
    noteBody:
      "Three margin notes clustered around the same tension are usually the real skeleton of an essay—no blank-page anxiety required.",
    recordedAt: "02 Nov · 11:42",
    tags: ["writing", "emergence"],
    linkedTo: [
      {
        folioId: "cybernetics",
        annotationId: "c-signal",
        label: "FOL. 27a · Steering signal",
      },
    ],
  },
  "c-variety": {
    id: "c-variety",
    folioId: "cybernetics",
    phrase:
      "the indexing structure must absorb variety without asking the writer to invent a new folder every afternoon",
    code: "M·27.1",
    noteTitle: "Folders punish interdisciplinary work",
    noteBody:
      "Filing a note about botanical slip-boxes under History hides it when designing software. Contextual cross-references keep both paths open.",
    recordedAt: "24 Oct · 16:30",
    tags: ["taxonomy", "systems"],
    linkedTo: [
      {
        folioId: "taxonomy",
        annotationId: "t-loose",
        label: "FOL. 41c · Loose folio leaves",
      },
    ],
  },
  "c-atomic": {
    id: "c-atomic",
    folioId: "cybernetics",
    phrase:
      "small atomic observations linked by context self-organize as your vocabulary matures",
    code: "M·27.2",
    noteTitle: "Let structure crystallize late",
    noteBody:
      "Capture small observations quickly in plain Markdown. Wait until five notes share a theme before naming an index folio.",
    recordedAt: "29 Oct · 08:55",
    tags: ["atomic-notes", "synthesis"],
    linkedTo: [
      {
        folioId: "memory",
        annotationId: "m-workshop",
        label: "FOL. 14b · Margin workshop",
      },
    ],
  },
  "c-signal": {
    id: "c-signal",
    folioId: "cybernetics",
    phrase: "a steering signal for today’s draft",
    code: "M·27.3",
    noteTitle: "Old notes redirect active writing",
    noteBody:
      "Whenever a draft stalls, open the concordance rail: your past self often solved the exact transition in an earlier reading note.",
    recordedAt: "06 Nov · 14:12",
    tags: ["writing", "feedback"],
    linkedTo: [
      {
        folioId: "memory",
        annotationId: "m-recognition",
        label: "FOL. 14b · Recognition in margins",
      },
    ],
  },
  "t-loose": {
    id: "t-loose",
    folioId: "taxonomy",
    phrase:
      "re-arranging physical sheets side by side whenever a new specimen challenged an old family boundary",
    code: "M·41.1",
    noteTitle: "Side-by-side comparison reveals gaps",
    noteBody:
      "Linnaeus invented index cards specifically because bound notebooks couldn’t be re-ordered. Digital folios should preserve that effortless juxtaposition.",
    recordedAt: "11 Nov · 19:20",
    tags: ["taxonomy", "history"],
    linkedTo: [
      {
        folioId: "cybernetics",
        annotationId: "c-variety",
        label: "FOL. 27a · Absorbing variety",
      },
    ],
  },
  "t-layers": {
    id: "t-layers",
    folioId: "taxonomy",
    phrase:
      "handwritten corrections layered cleanly in the lower corner without erasing the original field note",
    code: "M·41.2",
    noteTitle: "Append thinking rather than overwriting",
    noteBody:
      "Seeing an earlier hypothesis beside a later correction teaches you how your reasoning evolved instead of pretending you always knew.",
    recordedAt: "15 Nov · 10:05",
    tags: ["provenance", "reading-craft"],
    linkedTo: [
      {
        folioId: "memory",
        annotationId: "m-bridge",
        label: "FOL. 14b · Question beside quote",
      },
    ],
  },
  "t-trail": {
    id: "t-trail",
    folioId: "taxonomy",
    phrase: "the primary quotation and the trail of how your own mind changed",
    code: "M·41.3",
    noteTitle: "Provenance builds intellectual trust",
    noteBody:
      "Every margin entry carries its exact page locator and local Markdown path so nothing turns into an unverified orphan fragment.",
    recordedAt: "19 Nov · 17:48",
    tags: ["provenance", "markdown"],
    linkedTo: [
      {
        folioId: "memory",
        annotationId: "m-bridge",
        label: "FOL. 14b · Question beside quote",
      },
    ],
  },
};

interface ReaderNote {
  id: string;
  annotationId: string;
  text: string;
  stamp: string;
}

interface LeaderGeometry {
  width: number;
  height: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  visible: boolean;
}

export function PageOne() {
  const modality = useInputModality();
  const [activeFolioId, setActiveFolioId] = useState<string>("memory");
  const [activeAnnotationId, setActiveAnnotationId] = useState<string>("m-bridge");
  const [markStyle, setMarkStyle] = useState<"underline" | "wash">("underline");
  const [draftNote, setDraftNote] = useState<string>("");
  const [readerNotes, setReaderNotes] = useState<ReaderNote[]>([]);
  const [waitlistEmail, setWaitlistEmail] = useState<string>("");
  const [waitlistStatus, setWaitlistStatus] = useState<"idle" | "saved">("idle");

  const deskRef = useRef<HTMLDivElement>(null);
  const marginCardRef = useRef<HTMLDivElement>(null);
  const phraseRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const noteSeqRef = useRef<number>(1);

  const [leader, setLeader] = useState<LeaderGeometry>({
    width: 0,
    height: 0,
    x1: 0,
    y1: 0,
    x2: 0,
    y2: 0,
    visible: false,
  });

  const activeFolio = useMemo(
    () => FOLIOS.find((f) => f.id === activeFolioId) ?? FOLIOS[0],
    [activeFolioId]
  );

  const activeAnnotation =
    INITIAL_ANNOTATIONS[activeAnnotationId] ?? INITIAL_ANNOTATIONS["m-bridge"];

  const notesForActive = useMemo(
    () => readerNotes.filter((n) => n.annotationId === activeAnnotation.id),
    [readerNotes, activeAnnotation.id]
  );

  const totalNotesInFolio = useMemo(() => {
    const baseCount = activeFolio.segments.filter((s) => s.annotationId).length;
    const addedCount = readerNotes.filter((n) =>
      activeFolio.segments.some((s) => s.annotationId === n.annotationId)
    ).length;
    return baseCount + addedCount;
  }, [activeFolio, readerNotes]);

  const measureLeader = useCallback(() => {
    const deskEl = deskRef.current;
    const phraseEl = phraseRefs.current[activeAnnotationId];
    const cardEl = marginCardRef.current;

    if (!deskEl || !phraseEl || !cardEl) {
      setLeader((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      return;
    }

    const deskRect = deskEl.getBoundingClientRect();
    const phraseRect = phraseEl.getBoundingClientRect();
    const cardRect = cardEl.getBoundingClientRect();

    // Only draw horizontal leader when the margin rail sits beside the folio sheet
    const sideBySide = cardRect.left > phraseRect.right - 20;
    if (!sideBySide) {
      setLeader((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      return;
    }

    const x1 = Math.min(phraseRect.right - deskRect.left + 4, cardRect.left - deskRect.left - 18);
    const y1 = phraseRect.top - deskRect.top + Math.min(phraseRect.height * 0.5, 14);
    const x2 = cardRect.left - deskRect.left - 2;
    const y2 = cardRect.top - deskRect.top + 34;

    setLeader({
      width: deskRect.width,
      height: deskRect.height,
      x1,
      y1,
      x2,
      y2,
      visible: true,
    });
  }, [activeAnnotationId]);

  useLayoutEffect(() => {
    const raf = window.requestAnimationFrame(measureLeader);
    return () => window.cancelAnimationFrame(raf);
  }, [measureLeader, activeFolioId, activeAnnotationId, notesForActive.length, markStyle]);

  useEffect(() => {
    const deskEl = deskRef.current;
    if (!deskEl) return;

    const ro = new ResizeObserver(() => {
      measureLeader();
    });
    ro.observe(deskEl);

    const onResize = () => measureLeader();
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, [measureLeader]);

  const handleSelectFolio = (folioId: string) => {
    setActiveFolioId(folioId);
    const targetFolio = FOLIOS.find((f) => f.id === folioId);
    const firstAnn = targetFolio?.segments.find((s) => s.annotationId)?.annotationId;
    if (firstAnn) {
      setActiveAnnotationId(firstAnn);
    }
  };

  const handleJumpCrossRef = (folioId: string, annotationId: string) => {
    setActiveFolioId(folioId);
    setActiveAnnotationId(annotationId);
  };

  const handleAddNote = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = draftNote.trim();
    if (!trimmed) return;
    noteSeqRef.current += 1;
    const nextId = `usr-${noteSeqRef.current}`;
    setReaderNotes((prev) => [
      ...prev,
      {
        id: nextId,
        annotationId: activeAnnotation.id,
        text: trimmed,
        stamp: "Just added · You",
      },
    ]);
    setDraftNote("");
  };

  const handleWaitlistSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!waitlistEmail.trim()) return;
    setWaitlistStatus("saved");
    setWaitlistEmail("");
  };

  const midX = leader.x1 + (leader.x2 - leader.x1) * 0.52;
  const leaderPath = `M ${leader.x1} ${leader.y1} C ${midX} ${leader.y1}, ${midX} ${leader.y2}, ${leader.x2} ${leader.y2}`;

  return (
    <div
      className={clsx(styles.page, iterationOneFonts)}
      data-input-modality={modality}
    >
      <header className={styles.masthead}>
        <div className={styles.mastheadInner}>
          <a href="#folio-desk" className={styles.brand}>
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className={styles.brandMark}
            >
              <path
                d="M5 19C5 10.5 10.5 5 19 5C19 13.5 13.5 19 5 19Z"
                stroke="currentColor"
                strokeWidth="1.6"
              />
              <path
                d="M5 19L15.5 8.5"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
              <circle cx="15.5" cy="8.5" r="2" fill="#b83227" />
            </svg>
            <span className={styles.brandName}>Margina</span>
            <span className={styles.brandEdition}>Commonplace Desk</span>
          </a>

          <nav className={styles.topNav} aria-label="Page sections">
            <a href="#folio-desk" className={styles.navLink}>
              Desk
            </a>
            <a href="#concordance" className={styles.navLink}>
              Principles
            </a>
            <a href="#comparison" className={styles.navLink}>
              Compare
            </a>
            <a href="#colophon" className={styles.navCta}>
              Request macOS &amp; Linux build
            </a>
          </nav>
        </div>
      </header>

      <main className={styles.main}>
        <section className={styles.heroIntro}>
          <div className={styles.heroEyebrowRow}>
            <span className={styles.eyebrow}>Local-first Commonplace Vault</span>
            <span className={styles.eyebrowRule} aria-hidden="true" />
            <span className={styles.monoMeta}>Markdown + Marginalia Index</span>
          </div>

          <div className={styles.heroHeaderGrid}>
            <h1 className={styles.heroTitle}>
              Read once. Keep <em>every thread</em> anchored in the margin.
            </h1>
            <div className={styles.heroLeadBlock}>
              <p className={styles.heroLead}>
                Margina turns clippings, PDFs, and field notes into a living desk
                of connected folios—so the question that made you underline a
                sentence resurfaces the next time you write.
              </p>
              <div className={styles.heroActions}>
                <a href="#colophon" className={styles.primaryBtn}>
                  Start a local vault
                </a>
                <a href="#folio-desk" className={styles.quietBtn}>
                  Inspect live folio
                </a>
              </div>
            </div>
          </div>
        </section>

        <section
          id="folio-desk"
          className={styles.deskSection}
          aria-labelledby="desk-heading"
        >
          <div className={styles.deskToolbar}>
            <div className={styles.folioTabScroller}>
              <div
                className={styles.folioTabs}
                role="tablist"
                aria-label="Choose a sample commonplace folio"
              >
                {FOLIOS.map((folio) => {
                  const isActive = folio.id === activeFolio.id;
                  return (
                    <button
                      key={folio.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      className={clsx(
                        styles.folioTab,
                        isActive && styles.folioTabActive
                      )}
                      onClick={() => handleSelectFolio(folio.id)}
                    >
                      <span className={styles.tabCode}>{folio.shelfMark}</span>
                      <span className={styles.tabTitle}>{folio.shortTitle}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className={styles.deskControls}>
              <div
                className={styles.markSwitch}
                role="group"
                aria-label="Highlight mark style"
              >
                <button
                  type="button"
                  aria-pressed={markStyle === "underline"}
                  className={clsx(
                    styles.markBtn,
                    markStyle === "underline" && styles.markBtnActive
                  )}
                  onClick={() => setMarkStyle("underline")}
                >
                  Ink rule
                </button>
                <button
                  type="button"
                  aria-pressed={markStyle === "wash"}
                  className={clsx(
                    styles.markBtn,
                    markStyle === "wash" && styles.markBtnActive
                  )}
                  onClick={() => setMarkStyle("wash")}
                >
                  Sage wash
                </button>
              </div>
              <span className={styles.folioCount}>
                <strong className={styles.tabularNum}>{totalNotesInFolio}</strong>{" "}
                margin entries
              </span>
            </div>
          </div>

          <h2 id="desk-heading" className={styles.srOnly}>
            Interactive commonplace folio and marginalia inspector
          </h2>

          <div ref={deskRef} className={styles.deskSpread}>
            {leader.visible && (
              <svg
                className={styles.leaderOverlay}
                width={leader.width}
                height={leader.height}
                viewBox={`0 0 ${leader.width} ${leader.height}`}
                fill="none"
                aria-hidden="true"
              >
                <path
                  d={leaderPath}
                  stroke="#b83227"
                  strokeWidth="1.5"
                  strokeDasharray="4 3"
                />
                <circle cx={leader.x1} cy={leader.y1} r="3.5" fill="#b83227" />
                <circle
                  cx={leader.x2}
                  cy={leader.y2}
                  r="4"
                  fill="#f3f7f5"
                  stroke="#b83227"
                  strokeWidth="1.8"
                />
              </svg>
            )}

            <article className={styles.folioSheet}>
              <header className={styles.sheetHeader}>
                <div>
                  <span className={styles.sheetShelf}>{activeFolio.shelfMark}</span>
                  <h3 className={styles.sheetTitle}>{activeFolio.shortTitle}</h3>
                </div>
                <div className={styles.sheetCitation}>
                  <span>{activeFolio.sourceAuthor}</span>
                  <span className={styles.sheetMetaDetail}>
                    {activeFolio.sourceWork} · {activeFolio.pageRef}
                  </span>
                </div>
              </header>

              <p className={styles.sheetHint}>
                Select any marked phrase to trace its margin commentary and
                cross-folio links.
              </p>

              <div className={styles.proseBody}>
                <p className={styles.excerptParagraph}>
                  {activeFolio.segments.map((seg, idx) => {
                    if (!seg.annotationId) {
                      return <span key={idx}>{seg.text}</span>;
                    }
                    const isSelected = seg.annotationId === activeAnnotation.id;
                    return (
                      <button
                        key={seg.annotationId}
                        ref={(el) => {
                          if (seg.annotationId) {
                            phraseRefs.current[seg.annotationId] = el;
                          }
                        }}
                        type="button"
                        aria-pressed={isSelected}
                        className={clsx(
                          styles.annotatedPhrase,
                          markStyle === "wash"
                            ? styles.markWash
                            : styles.markUnderline,
                          isSelected && styles.annotatedPhraseActive
                        )}
                        onClick={() =>
                          seg.annotationId &&
                          setActiveAnnotationId(seg.annotationId)
                        }
                      >
                        {seg.text}
                      </button>
                    );
                  })}
                </p>
              </div>

              <footer className={styles.sheetFooter}>
                <span className={styles.monoMeta}>
                  Source: {activeFolio.year}
                </span>
                <span className={styles.monoMeta}>
                  Vault path: /folios/{activeFolio.id}.md
                </span>
              </footer>
            </article>

            <aside
              className={styles.marginRail}
              aria-label="Active marginalia inspector"
            >
              <div ref={marginCardRef} className={styles.marginCard}>
                <div className={styles.marginCardTop}>
                  <span className={styles.marginCode}>
                    {activeAnnotation.code}
                  </span>
                  <span className={styles.marginTimestamp}>
                    {activeAnnotation.recordedAt}
                  </span>
                </div>

                <h3 className={styles.marginNoteTitle}>
                  {activeAnnotation.noteTitle}
                </h3>
                <p className={styles.marginNoteBody}>
                  {activeAnnotation.noteBody}
                </p>

                <div className={styles.tagRow}>
                  {activeAnnotation.tags.map((tag) => (
                    <span key={tag} className={styles.tagPill}>
                      #{tag}
                    </span>
                  ))}
                </div>

                {activeAnnotation.linkedTo &&
                  activeAnnotation.linkedTo.length > 0 && (
                    <div className={styles.crossRefBlock}>
                      <span className={styles.crossRefLabel}>
                        Linked across folios
                      </span>
                      <div className={styles.crossRefList}>
                        {activeAnnotation.linkedTo.map((link) => (
                          <button
                            key={link.annotationId}
                            type="button"
                            className={styles.crossRefBtn}
                            onClick={() =>
                              handleJumpCrossRef(link.folioId, link.annotationId)
                            }
                          >
                            {link.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                {notesForActive.length > 0 && (
                  <div className={styles.readerNotesList}>
                    <span className={styles.crossRefLabel}>
                      Your added marginalia ({notesForActive.length})
                    </span>
                    {notesForActive.map((item) => (
                      <div key={item.id} className={styles.readerNoteItem}>
                        <p className={styles.readerNoteText}>{item.text}</p>
                        <span className={styles.readerNoteStamp}>
                          {item.stamp}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <form onSubmit={handleAddNote} className={styles.composerForm}>
                <label htmlFor="margina-note-input" className={styles.composerLabel}>
                  Append a margin note to {activeAnnotation.code}
                </label>
                <textarea
                  id="margina-note-input"
                  rows={2}
                  value={draftNote}
                  onChange={(e) => setDraftNote(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                      e.preventDefault();
                      handleAddNote(e);
                    }
                  }}
                  placeholder="Write a counter-example, question, or citation..."
                  className={styles.composerTextarea}
                />
                <div className={styles.composerActions}>
                  <span className={styles.composerHint}>
                    Saved locally in plain Markdown
                  </span>
                  <button type="submit" className={styles.composerSubmit}>
                    Pin to margin
                  </button>
                </div>
              </form>
            </aside>
          </div>
        </section>

        <section
          id="concordance"
          className={styles.principlesSection}
          aria-labelledby="principles-heading"
        >
          <div className={styles.sectionHeader}>
            <span className={styles.eyebrow}>Editorial Architecture</span>
            <h2 id="principles-heading" className={styles.sectionHeading}>
              Built for slow reading and sharp recall.
            </h2>
          </div>

          <div className={styles.principlesGrid}>
            <div className={styles.principleCol}>
              <h3 className={styles.principleTitle}>
                Marginalia stays bound to its source
              </h3>
              <p className={styles.principleCopy}>
                Clip from PDFs, web articles, or book notes without losing page
                locators. Every thought in the margin retains a live tether to
                the paragraph that sparked it.
              </p>
            </div>
            <div className={styles.principleCol}>
              <h3 className={styles.principleTitle}>
                Cross-references without folder tax
              </h3>
              <p className={styles.principleCopy}>
                Stop debating whether a quote belongs in Architecture or Design
                History. Tag once or link a phrase, and Margina surfaces kindred
                passages beside your current spread.
              </p>
            </div>
            <div className={styles.principleCol}>
              <h3 className={styles.principleTitle}>
                Plain files you own forever
              </h3>
              <p className={styles.principleCopy}>
                Your entire desk lives in readable Markdown folders on disk with
                standard YAML citations. Inspect it with Git, grep, or any text
                editor twenty years from now.
              </p>
            </div>
          </div>
        </section>

        <section
          id="comparison"
          className={styles.comparisonSection}
          aria-labelledby="comparison-heading"
        >
          <div className={styles.sectionHeader}>
            <span className={styles.eyebrow}>Structural Comparison</span>
            <h2 id="comparison-heading" className={styles.sectionHeading}>
              How a commonplace desk differs from folders and feeds.
            </h2>
          </div>

          <div className={styles.tableWrap}>
            <table className={styles.compareTable}>
              <thead>
                <tr>
                  <th scope="col">Dimension</th>
                  <th scope="col">Folder Docs</th>
                  <th scope="col">Stream Journals</th>
                  <th scope="col" className={styles.colHighlight}>
                    Margina Desk
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Reading context</th>
                  <td>Quotes copied out of context into separate files</td>
                  <td>Buried chronologically under newer daily entries</td>
                  <td className={styles.colHighlightCell}>
                    Anchored live beside the primary passage with page citation
                  </td>
                </tr>
                <tr>
                  <th scope="row">Cross-topic ideas</th>
                  <td>Forced into a single branch of a folder tree</td>
                  <td>Relies on exact keyword recall during search</td>
                  <td className={styles.colHighlightCell}>
                    Bidirectional folio bridges appear automatically in the margin
                  </td>
                </tr>
                <tr>
                  <th scope="row">Drafting readiness</th>
                  <td>Blank document separated from reference material</td>
                  <td>Requires manual copy-paste assembly from past days</td>
                  <td className={styles.colHighlightCell}>
                    Export any linked margin thread straight into an outline
                  </td>
                </tr>
                <tr>
                  <th scope="row">Data durability</th>
                  <td>Proprietary cloud blocks or brittle exports</td>
                  <td>Vendor database with partial Markdown dumps</td>
                  <td className={styles.colHighlightCell}>
                    Plain local .md folios on your machine, offline-first
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section id="colophon" className={styles.colophonSection}>
          <div className={styles.colophonBox}>
            <div className={styles.colophonCopy}>
              <span className={styles.eyebrow}>Desktop Release</span>
              <h2 className={styles.colophonTitle}>
                Set up your own commonplace desk.
              </h2>
              <p className={styles.colophonDesc}>
                Native builds for macOS, Windows, and Linux. Zero cloud account
                required to read, annotate, and link local Markdown folios.
              </p>
            </div>

            <form
              onSubmit={handleWaitlistSubmit}
              className={styles.colophonForm}
            >
              <label htmlFor="margina-email" className={styles.srOnly}>
                Email address for release notes
              </label>
              <input
                id="margina-email"
                type="email"
                required
                value={waitlistEmail}
                onChange={(e) => {
                  setWaitlistEmail(e.target.value);
                  if (waitlistStatus === "saved") setWaitlistStatus("idle");
                }}
                placeholder="reader@domain.org"
                className={styles.emailInput}
              />
              <button type="submit" className={styles.primaryBtn}>
                Send desktop build link
              </button>
              {waitlistStatus === "saved" && (
                <p className={styles.confirmLine} role="status">
                  Noted. Your preview link request is queued for the next
                  desktop build.
                </p>
              )}
            </form>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <span className={styles.footerBrand}>Margina · Folio Desk</span>
          <span className={styles.monoMeta}>
            Local Markdown · Zero Telemetry · Edition 1 of 5
          </span>
        </div>
      </footer>

      <IterationSwitcher current={1} theme="light" modality={modality} />
    </div>
  );
}
