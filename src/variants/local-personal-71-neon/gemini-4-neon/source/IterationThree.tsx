"use client";

import { FormEvent, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { iterationThreeFonts } from "./fonts";
import { IterationSwitcher, useInputModality } from "./IterationSwitcher";
import styles from "./IterationThree.module.css";

interface VaultNote {
  id: string;
  slug: string;
  title: string;
  tag: "architecture" | "craft" | "daily" | "reading";
  updated: string;
  blocks: string[];
}

const INITIAL_NOTES: VaultNote[] = [
  {
    id: "local-index",
    slug: "2026-11-18-local-index",
    title: "Local-First Indexing",
    tag: "architecture",
    updated: "18 Nov · 09:40",
    blocks: [
      "A second brain breaks down the second opening a note takes more than a blink. Keeping an incremental SQLite FTS5 index beside plain Markdown files keeps full-vault queries under 12 ms.",
      "See [[Wikilink Graph Mechanics]] for how backlinks stay synchronized on every keystroke without a background cloud daemon.",
      "Related reading: [[Vannevar Bush Memex Trails]] on associative indexing over rigid hierarchies.",
    ],
  },
  {
    id: "wikilink-graph",
    slug: "2026-11-15-wikilink-mechanics",
    title: "Wikilink Graph Mechanics",
    tag: "architecture",
    updated: "15 Nov · 16:12",
    blocks: [
      "Typing double brackets [[ inside any line opens an inline completion strip ranked by recency and shared tags—zero mouse detours.",
      "Renaming a note updates every inbound reference across the vault atomically. Pairs cleanly with [[Local-First Indexing]] and [[Keyboard Capture Ritual]].",
    ],
  },
  {
    id: "capture-ritual",
    slug: "2026-11-20-capture-ritual",
    title: "Keyboard Capture Ritual",
    tag: "daily",
    updated: "Today · 08:15",
    blocks: [
      "Most good observations vanish because opening a heavy web app asks you to choose a workspace, a page template, and a folder before typing a single word.",
      "Press ⌘K from anywhere, drop one plain sentence with an optional [[Local-First Indexing]] link, hit Enter, and return to what you were building.",
      "Weekly review sweeps fleeting notes into permanent notes like [[Plaintext Longevity]].",
    ],
  },
  {
    id: "plaintext",
    slug: "2026-11-04-plaintext-longevity",
    title: "Plaintext Longevity",
    tag: "craft",
    updated: "04 Nov · 19:22",
    blocks: [
      "Every file in Kex is standard UTF-8 Markdown with zero proprietary block IDs polluting your sentences.",
      "Open the exact same directory in Vim, VS Code, or git log. See [[Keyboard Capture Ritual]] for how daily logs stay human-readable.",
    ],
  },
  {
    id: "memex",
    slug: "2026-10-27-memex-trails",
    title: "Vannevar Bush Memex Trails",
    tag: "reading",
    updated: "27 Oct · 21:05",
    blocks: [
      "Bush observed in 1945 that the human mind operates by association rather than alphabetical pigeonholes.",
      "Building durable trails between [[Plaintext Longevity]] and [[Wikilink Graph Mechanics]] makes old study sessions immediately actionable.",
    ],
  },
];

type TagFilter = "all" | VaultNote["tag"];
type ModeTab = "capture" | "traverse" | "script";

const MODE_DETAILS: Record<
  ModeTab,
  { heading: string; copy: string; command: string; output: string }
> = {
  capture: {
    heading: "Global capture in two keystrokes",
    copy: "Invoke the command bar from any desktop window, type a raw thought with inline [[wikilinks]] and #tags, and save directly to today’s Markdown log without leaving your current task.",
    command: 'kex capture "Compare FTS5 prefix vs trigram" --link "Local-First Indexing"',
    output: "appended -> vault/2026-12-02.md (9 ms · 1 backlink updated)",
  },
  traverse: {
    heading: "Jump across ideas without touching a pointer",
    copy: "Cycle ledger items with arrow keys, press Enter on any bracketed [[wikilink]] to jump forward, and step backward through your reading trail like a code editor.",
    command: "kex backlinks \"Local-First Indexing\" --depth 2",
    output: "3 inbound links · Wikilink Graph Mechanics, Keyboard Capture Ritual",
  },
  script: {
    heading: "First-class CLI alongside the desktop workbench",
    copy: "Because your vault is ordinary Markdown plus a local read-only SQLite index, shell scripts, Git hooks, and editor macros integrate with zero proprietary API tokens.",
    command: "kex query \"tag:architecture\" --format json | jq length",
    output: "2 matching notes · 0 network calls",
  },
};

function parseWikilinks(text: string): Array<{ type: "text" | "link"; value: string }> {
  const parts: Array<{ type: "text" | "link"; value: string }> = [];
  const regex = /\[\[([^\]]+)\]\]/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null = regex.exec(text);
  while (match !== null) {
    if (match.index > lastIndex) {
      parts.push({ type: "text", value: text.slice(lastIndex, match.index) });
    }
    parts.push({ type: "link", value: match[1] });
    lastIndex = regex.lastIndex;
    match = regex.exec(text);
  }
  if (lastIndex < text.length) {
    parts.push({ type: "text", value: text.slice(lastIndex) });
  }
  return parts;
}

export function PageThree() {
  const modality = useInputModality();
  const [notes, setNotes] = useState<VaultNote[]>(INITIAL_NOTES);
  const [activeId, setActiveId] = useState<string>("local-index");
  const [historyStack, setHistoryStack] = useState<string[]>([]);
  const [query, setQuery] = useState<string>("");
  const [tagFilter, setTagFilter] = useState<TagFilter>("all");
  const [showBacklinks, setShowBacklinks] = useState<boolean>(true);
  const [captureInput, setCaptureInput] = useState<string>("");
  const [pressedKey, setPressedKey] = useState<string | null>(null);
  const [workflowTab, setWorkflowTab] = useState<ModeTab>("capture");
  const [releaseEmail, setReleaseEmail] = useState<string>("");
  const [releaseConfirmed, setReleaseConfirmed] = useState<boolean>(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const captureInputRef = useRef<HTMLInputElement>(null);
  const idSeqRef = useRef<number>(1);

  const activeNote = useMemo(
    () => notes.find((n) => n.id === activeId) ?? notes[0],
    [notes, activeId]
  );

  const backlinksByTitle = useMemo(() => {
    const map = new Map<string, VaultNote[]>();
    for (const target of notes) {
      const needle = `[[${target.title}]]`.toLowerCase();
      const inbound = notes.filter(
        (candidate) =>
          candidate.id !== target.id &&
          candidate.blocks.some((b) => b.toLowerCase().includes(needle))
      );
      map.set(target.id, inbound);
    }
    return map;
  }, [notes]);

  const filteredNotes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notes.filter((note) => {
      if (tagFilter !== "all" && note.tag !== tagFilter) return false;
      if (!q) return true;
      return (
        note.title.toLowerCase().includes(q) ||
        note.slug.toLowerCase().includes(q) ||
        note.tag.toLowerCase().includes(q) ||
        note.blocks.some((b) => b.toLowerCase().includes(q))
      );
    });
  }, [notes, query, tagFilter]);

  const activeBacklinks = backlinksByTitle.get(activeNote.id) ?? [];

  const triggerKeyFeedback = (keyId: string) => {
    setPressedKey(keyId);
    window.setTimeout(() => {
      setPressedKey((curr) => (curr === keyId ? null : curr));
    }, 180);
  };

  const navigateToNote = (nextId: string) => {
    if (nextId === activeId) return;
    setHistoryStack((prev) => [...prev.slice(-8), activeId]);
    setActiveId(nextId);
  };

  const handleStepBack = () => {
    if (historyStack.length === 0) return;
    const previous = historyStack[historyStack.length - 1];
    setHistoryStack((prev) => prev.slice(0, -1));
    setActiveId(previous);
  };

  const handleWikilinkClick = (targetTitle: string) => {
    const existing = notes.find(
      (n) => n.title.toLowerCase() === targetTitle.toLowerCase()
    );
    if (existing) {
      navigateToNote(existing.id);
      return;
    }
    // Create stub note cleanly if user linked a new concept
    const slugTitle = targetTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    idSeqRef.current += 1;
    const created: VaultNote = {
      id: `note-${idSeqRef.current}`,
      slug: `2026-12-02-${slugTitle || "untitled"}`,
      title: targetTitle,
      tag: "daily",
      updated: "Just created",
      blocks: [
        `Created automatically from [[${activeNote.title}]]. Add observations below or keep linking concepts with [[brackets]].`,
      ],
    };
    setNotes((prev) => [created, ...prev]);
    navigateToNote(created.id);
  };

  const handleCaptureSubmit = (event: FormEvent) => {
    event.preventDefault();
    const raw = captureInput.trim();
    if (!raw) return;

    const firstSentence = raw.split(/[.!?]/)[0].trim();
    const title =
      firstSentence.length > 42
        ? `${firstSentence.slice(0, 42).trim()}…`
        : firstSentence;
    const hasLink = raw.includes("[[");
    const blockText = hasLink
      ? raw
      : `${raw} Connected to [[${activeNote.title}]].`;

    idSeqRef.current += 1;
    const created: VaultNote = {
      id: `cap-${idSeqRef.current}`,
      slug: `2026-12-02-capture-${notes.length + 1}`,
      title,
      tag: "daily",
      updated: "Just captured",
      blocks: [blockText],
    };

    setNotes((prev) => [created, ...prev]);
    navigateToNote(created.id);
    setCaptureInput("");
  };

  const handleKeyChord = (chord: "search" | "link" | "tag" | "backlinks") => {
    triggerKeyFeedback(chord);
    if (chord === "search") {
      searchInputRef.current?.focus();
    } else if (chord === "link") {
      setCaptureInput((prev) =>
        prev.includes(`[[${activeNote.title}]]`)
          ? prev
          : `${prev}${prev ? " " : ""}[[${activeNote.title}]] `
      );
      captureInputRef.current?.focus();
    } else if (chord === "tag") {
      const order: TagFilter[] = ["all", "architecture", "craft", "daily", "reading"];
      const nextIdx = (order.indexOf(tagFilter) + 1) % order.length;
      setTagFilter(order[nextIdx]);
    } else if (chord === "backlinks") {
      setShowBacklinks((prev) => !prev);
    }
  };

  const handleReleaseSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!releaseEmail.trim()) return;
    setReleaseConfirmed(true);
    setReleaseEmail("");
  };

  const currentMode = MODE_DETAILS[workflowTab];

  return (
    <div
      className={clsx(styles.page, iterationThreeFonts)}
      data-input-modality={modality}
    >
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <a href="#workbench" className={styles.brand}>
            <span className={styles.signalSquare} aria-hidden="true" />
            <span className={styles.brandWord}>KEX</span>
            <span className={styles.brandSpec}>
              Offline Vault · &lt;12 ms local index
            </span>
          </a>

          <nav className={styles.nav} aria-label="Primary navigation">
            <a href="#workbench" className={styles.navLink}>
              Workbench
            </a>
            <a href="#specs" className={styles.navLink}>
              Specifications
            </a>
            <a href="#modes" className={styles.navLink}>
              CLI + Modes
            </a>
            <a href="#download" className={styles.navAction}>
              Get Kex 1.0
            </a>
          </nav>
        </div>
      </header>

      <main className={styles.main}>
        <section className={styles.heroBand}>
          <div className={styles.heroLeft}>
            <span className={styles.eyebrow}>Keyboard-First Second Brain</span>
            <h1 className={styles.heroTitle}>
              Capture before the thought evaporates.
            </h1>
            <p className={styles.heroLead}>
              Kex is a local plaintext note workbench tuned for zero pointer
              detours. Filter thousands of notes in milliseconds, connect ideas
              with standard <code>[[wikilinks]]</code>, and keep every file in
              open Markdown.
            </p>
          </div>

          <div
            className={styles.keyChordDeck}
            role="group"
            aria-label="Interactive mechanical key-chord triggers"
          >
            <div className={styles.deckLabelRow}>
              <span className={styles.deckLabel}>Live Key Chords</span>
              <span className={styles.deckHint}>Press any switch</span>
            </div>
            <div className={styles.keyGrid}>
              <button
                type="button"
                className={clsx(
                  styles.keycapBtn,
                  pressedKey === "search" && styles.keycapDepressed
                )}
                onClick={() => handleKeyChord("search")}
              >
                <kbd className={styles.kbdFace}>⌘K</kbd>
                <span className={styles.keyAction}>Filter Vault</span>
              </button>

              <button
                type="button"
                className={clsx(
                  styles.keycapBtn,
                  pressedKey === "link" && styles.keycapDepressed
                )}
                onClick={() => handleKeyChord("link")}
              >
                <kbd className={styles.kbdFace}>[[</kbd>
                <span className={styles.keyAction}>Insert Link</span>
              </button>

              <button
                type="button"
                className={clsx(
                  styles.keycapBtn,
                  pressedKey === "tag" && styles.keycapDepressed
                )}
                onClick={() => handleKeyChord("tag")}
              >
                <kbd className={styles.kbdFace}>#</kbd>
                <span className={styles.keyAction}>Cycle Tag</span>
              </button>

              <button
                type="button"
                aria-pressed={showBacklinks}
                className={clsx(
                  styles.keycapBtn,
                  styles.keycapAccent,
                  pressedKey === "backlinks" && styles.keycapDepressed
                )}
                onClick={() => handleKeyChord("backlinks")}
              >
                <kbd className={styles.kbdFaceAccent}>⇧B</kbd>
                <span className={styles.keyAction}>Backlinks</span>
              </button>
            </div>
          </div>
        </section>

        <section
          id="workbench"
          className={styles.workbenchSection}
          aria-labelledby="workbench-title"
        >
          <h2 id="workbench-title" className={styles.srOnly}>
            Interactive command-palette and wikilink workbench
          </h2>

          <div className={styles.workbenchFrame}>
            <div className={styles.commandBar}>
              <div className={styles.searchFieldWrap}>
                <label htmlFor="kex-vault-search" className={styles.srOnly}>
                  Filter vault notes
                </label>
                <span className={styles.promptGlyph} aria-hidden="true">
                  /
                </span>
                <input
                  ref={searchInputRef}
                  id="kex-vault-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter notes by title, slug, or text..."
                  className={styles.searchInput}
                />
                {query && (
                  <button
                    type="button"
                    className={styles.clearSearchBtn}
                    onClick={() => setQuery("")}
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className={styles.tagBarScroller}>
                <div
                  className={styles.tagGroup}
                  role="group"
                  aria-label="Filter by tag"
                >
                  {(
                    ["all", "architecture", "craft", "daily", "reading"] as TagFilter[]
                  ).map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      aria-pressed={tagFilter === tag}
                      className={clsx(
                        styles.tagBtn,
                        tagFilter === tag && styles.tagBtnActive
                      )}
                      onClick={() => setTagFilter(tag)}
                    >
                      {tag === "all" ? "All" : `#${tag}`}
                    </button>
                  ))}
                </div>
              </div>

              <span className={styles.countReadout}>
                <strong className={styles.tabularNum}>
                  {filteredNotes.length}
                </strong>{" "}
                / {notes.length} notes
              </span>
            </div>

            <div className={styles.workbenchSplit}>
              <div className={styles.ledgerPane} aria-label="Vault note list">
                {filteredNotes.length === 0 ? (
                  <div className={styles.emptyLedger}>
                    No notes match <strong>{query}</strong>. Clear the filter or
                    capture a new note on the right.
                  </div>
                ) : (
                  <ul className={styles.ledgerList}>
                    {filteredNotes.map((note) => {
                      const isActive = note.id === activeNote.id;
                      const inboundCount =
                        backlinksByTitle.get(note.id)?.length ?? 0;
                      return (
                        <li key={note.id}>
                          <button
                            type="button"
                            aria-current={isActive ? "true" : undefined}
                            className={clsx(
                              styles.ledgerRow,
                              isActive && styles.ledgerRowActive
                            )}
                            onClick={() => navigateToNote(note.id)}
                          >
                            <div className={styles.ledgerRowTop}>
                              <span className={styles.ledgerTitle}>
                                {note.title}
                              </span>
                              <span className={styles.ledgerLinks}>
                                {inboundCount} in
                              </span>
                            </div>
                            <div className={styles.ledgerRowBottom}>
                              <span className={styles.ledgerSlug}>
                                {note.slug}.md
                              </span>
                              <span className={styles.ledgerTag}>
                                #{note.tag}
                              </span>
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div className={styles.editorPane}>
                <div className={styles.editorHeader}>
                  <div className={styles.editorTitleGroup}>
                    <div className={styles.editorMetaRow}>
                      <span className={styles.editorSlug}>
                        /vault/{activeNote.slug}.md
                      </span>
                      <span className={styles.editorUpdated}>
                        {activeNote.updated}
                      </span>
                    </div>
                    <h3 className={styles.editorTitle}>{activeNote.title}</h3>
                  </div>

                  <div className={styles.editorHeaderControls}>
                    <button
                      type="button"
                      disabled={historyStack.length === 0}
                      className={styles.toolBtn}
                      onClick={handleStepBack}
                    >
                      Back ({historyStack.length})
                    </button>
                    <button
                      type="button"
                      aria-expanded={showBacklinks}
                      className={styles.toolBtn}
                      onClick={() => setShowBacklinks((prev) => !prev)}
                    >
                      <svg
                        width="12"
                        height="12"
                        viewBox="0 0 12 12"
                        fill="none"
                        aria-hidden="true"
                      >
                        <line
                          x1="2"
                          y1="6"
                          x2="10"
                          y2="6"
                          stroke="currentColor"
                          strokeWidth="1.6"
                        />
                        <line
                          x1="6"
                          y1="2"
                          x2="6"
                          y2="10"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          className={clsx(
                            styles.plusVert,
                            showBacklinks && styles.plusVertHidden
                          )}
                        />
                      </svg>
                      Backlinks ({activeBacklinks.length})
                    </button>
                  </div>
                </div>

                <div className={styles.noteBlocks}>
                  {activeNote.blocks.map((block, index) => (
                    <p key={index} className={styles.noteBlock}>
                      {parseWikilinks(block).map((part, pIdx) => {
                        if (part.type === "text") {
                          return <span key={pIdx}>{part.value}</span>;
                        }
                        return (
                          <button
                            key={pIdx}
                            type="button"
                            className={styles.wikiLinkBtn}
                            onClick={() => handleWikilinkClick(part.value)}
                          >
                            [[{part.value}]]
                          </button>
                        );
                      })}
                    </p>
                  ))}
                </div>

                {showBacklinks && (
                  <div className={styles.backlinksTray}>
                    <span className={styles.trayHeading}>
                      Inbound references ({activeBacklinks.length})
                    </span>
                    {activeBacklinks.length === 0 ? (
                      <p className={styles.trayEmpty}>
                        No inbound links yet. Reference{" "}
                        <code>[[{activeNote.title}]]</code> in the capture bar
                        below to connect it.
                      </p>
                    ) : (
                      <div className={styles.backlinkChips}>
                        {activeBacklinks.map((refNote) => (
                          <button
                            key={refNote.id}
                            type="button"
                            className={styles.backlinkChip}
                            onClick={() => navigateToNote(refNote.id)}
                          >
                            <span className={styles.chipTitle}>
                              {refNote.title}
                            </span>
                            <span className={styles.chipSlug}>
                              {refNote.slug}.md
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <form
                  onSubmit={handleCaptureSubmit}
                  className={styles.captureBar}
                >
                  <label htmlFor="kex-quick-capture" className={styles.captureLabel}>
                    Quick capture (supports [[wikilinks]])
                  </label>
                  <div className={styles.captureRow}>
                    <input
                      ref={captureInputRef}
                      id="kex-quick-capture"
                      type="text"
                      value={captureInput}
                      onChange={(e) => setCaptureInput(e.target.value)}
                      placeholder={`Write a thought linking [[${activeNote.title}]]...`}
                      className={styles.captureInput}
                    />
                    <button type="submit" className={styles.captureSubmit}>
                      Capture
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </section>

        <section
          id="specs"
          className={styles.specSection}
          aria-labelledby="specs-heading"
        >
          <div className={styles.sectionHeaderRow}>
            <span className={styles.eyebrow}>Technical Specification</span>
            <h2 id="specs-heading" className={styles.sectionHeading}>
              Engineered like a precision hand tool.
            </h2>
          </div>

          <dl className={styles.specLedger}>
            <div className={styles.specCell}>
              <dt className={styles.specTerm}>Query Latency</dt>
              <dd className={styles.specValue}>&lt;12 ms</dd>
              <dd className={styles.specNote}>
                Incremental SQLite FTS5 index rebuilt on file save, never blocking
                typing.
              </dd>
            </div>
            <div className={styles.specCell}>
              <dt className={styles.specTerm}>Storage Format</dt>
              <dd className={styles.specValue}>UTF-8 .md</dd>
              <dd className={styles.specNote}>
                Zero opaque database blobs or hidden block IDs inside your
                paragraphs.
              </dd>
            </div>
            <div className={styles.specCell}>
              <dt className={styles.specTerm}>Link Resolution</dt>
              <dd className={styles.specValue}>Atomic [[ ]]</dd>
              <dd className={styles.specNote}>
                Rename any file and update every inbound reference across the
                vault safely.
              </dd>
            </div>
            <div className={styles.specCell}>
              <dt className={styles.specTerm}>Index Footprint</dt>
              <dd className={styles.specValue}>4.8 MB / 10k</dd>
              <dd className={styles.specNote}>
                Compact local index easily excluded via .gitignore while notes
                sync cleanly.
              </dd>
            </div>
          </dl>
        </section>

        <section
          id="modes"
          className={styles.modesSection}
          aria-labelledby="modes-heading"
        >
          <div className={styles.modesHeader}>
            <div>
              <span className={styles.eyebrow}>Desktop &amp; Terminal Parity</span>
              <h2 id="modes-heading" className={styles.sectionHeading}>
                Same vault from window or shell.
              </h2>
            </div>

            <div className={styles.modeTabs} role="tablist" aria-label="Workflow modes">
              {(
                [
                  { id: "capture", label: "Zero-Mouse Capture" },
                  { id: "traverse", label: "Wikilink Traversal" },
                  { id: "script", label: "Scriptable CLI" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={workflowTab === tab.id}
                  className={clsx(
                    styles.modeTab,
                    workflowTab === tab.id && styles.modeTabActive
                  )}
                  onClick={() => setWorkflowTab(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className={styles.modePanel}>
            <div className={styles.modeCopyCol}>
              <h3 className={styles.modeHeading}>{currentMode.heading}</h3>
              <p className={styles.modeCopy}>{currentMode.copy}</p>
            </div>
            <div className={styles.terminalBox} aria-label="CLI command example">
              <div className={styles.terminalLine}>
                <span className={styles.termPrompt} aria-hidden="true">
                  $
                </span>
                <code>{currentMode.command}</code>
              </div>
              <div className={styles.terminalOut}>{currentMode.output}</div>
            </div>
          </div>
        </section>

        <section id="download" className={styles.downloadSection}>
          <div className={styles.downloadStrip}>
            <div>
              <span className={styles.eyebrow}>Native Desktop + CLI</span>
              <h2 className={styles.downloadTitle}>
                Point Kex at any folder of Markdown notes.
              </h2>
              <p className={styles.downloadDesc}>
                Signed binaries for macOS, Windows, and Linux. Works completely
                offline from first launch.
              </p>
            </div>

            <form onSubmit={handleReleaseSubmit} className={styles.downloadForm}>
              <label htmlFor="kex-email" className={styles.srOnly}>
                Email address for release builds
              </label>
              <input
                id="kex-email"
                type="email"
                required
                value={releaseEmail}
                onChange={(e) => {
                  setReleaseEmail(e.target.value);
                  if (releaseConfirmed) setReleaseConfirmed(false);
                }}
                placeholder="engineer@domain.dev"
                className={styles.downloadInput}
              />
              <button type="submit" className={styles.downloadBtn}>
                Notify on release
              </button>
              {releaseConfirmed && (
                <p className={styles.downloadStatus} role="status">
                  Registered. We will send checksums and installer links on
                  release.
                </p>
              )}
            </form>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <span className={styles.footerBrand}>KEX · Swiss Note Workbench</span>
          <span className={styles.footerMeta}>
            Plain Markdown · Local FTS5 · Edition 3 of 5
          </span>
        </div>
      </footer>

      <IterationSwitcher current={3} theme="light" modality={modality} />
    </div>
  );
}
