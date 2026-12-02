# Generation Notes — Second-Brain Landing Page Set (5 Iterations)

- **Model:** Gemini 4 Neon (`xhigh`)
- **Skill Revision:** `frontend-ui-engineering v7.1` (`f0a8b1b`)
- **Scope:** 5 independent second-brain landing page concepts wired to `/local/preview/local-personal-71-neon/1` through `/5`, connected via a theme-adaptive floating segmented `IterationSwitcher` with an expandable 5-edition index drawer.

## Iteration Summary

### 1. Margina — Botanical Commonplace Desk (`/1`)
- **Concept:** A second brain designed as a living annotated reading desk where margin commentary and cross-folio links remain anchored to exact primary-source passages.
- **60 / 30 / 10 Palette:** Cool Mineral Mist (`#f3f7f5`) / Pressed Spruce Plate (`#e6efe9`) & Folio White (`#ffffff`) / Cinnabar Wax Seal (`#b83227`, `--accent-ink: #962219`, sage wash `#135a3f`). Zero cream/beige paper defaults.
- **Typography:** `Newsreader` (optical editorial serif, italic emphasis) + `Plus Jakarta Sans` + `IBM Plex Mono`.
- **Interactive Centerpiece:** Multi-folio commonplace desk with inline selectable passages (toggleable drawn ink rule vs. sage wash), a **shared-geometry DOM-measured SVG leader curve** synced via `ResizeObserver` from the active passage to the margin card, one-click cross-folio jumps, and a live local margin note composer.

### 2. Astraea — Celestial Star-Atlas Graph (`/2`)
- **Concept:** A second brain modeled as a spatial knowledge observatory where related ideas form gravitational constellations that pull older notes back into inner orbit.
- **60 / 30 / 10 Palette:** Observatory Obsidian Slate (`#0e1117`) / Engraved Slate Plates (`#151b24`, `#1c2432`) / Gilded Astrolabe Brass (`#e2b35a`, `--accent-ink: #ecc67d`, dark ink `#0e1117` on brass fills). Zero neon-cyan or purple SaaS gradients.
- **Typography:** `Fraunces` (expressive variable serif) + `DM Sans` + `JetBrains Mono`.
- **Interactive Centerpiece:** High-DPI supersampled **Canvas 2D interactive star-atlas** with seeded dust field, engraved astrolabe degree graticule, direct pointer drag with spring neighbor relaxation, full keyboard node selection + arrow-key coordinate nudging, cluster filtering, live "Plant a Star" node creation, plus an interactive **36-Month Orbital Recall vs. Folder Decay scrubber**.

### 3. Kex — Swiss Tactile Keyboard Workbench (`/3`)
- **Concept:** A keyboard-first local plaintext note workbench engineered with Dieter Rams / Swiss international typographic precision for zero-mouse capture and instant `[[wikilink]]` traversal.
- **60 / 30 / 10 Palette:** Architectural Cool Concrete (`#eceeef`) / Drafting White (`#ffffff`) & Anodized Aluminum (`#dde2e5`) / Braun Signal Vermilion (`#bf3508`, `--accent-ink: #a32c06`).
- **Typography:** `Space Grotesk` + `IBM Plex Sans` + `IBM Plex Mono` (preserving exact lowercase technical units like `ms` and `MB`).
- **Interactive Centerpiece:** Tactile mechanical key-chord deck (`⌘K`, `[[`, `#`, `⇧B`) wired directly to a live split vault workbench with instant search filtering, tag toggles, clickable parsed `[[wikilink]]` tokens, backlink history trail, collapsible inbound references tray with centered `+`↔`−` SVG morph, and live quick-capture input that updates backlink counts in real time.

### 4. Strata — Geological Temporal Index (`/4`)
- **Concept:** A chronological second brain built around episodic memory—layering notes into navigable temporal strata stitched together vertically across months and years by recurring concepts.
- **60 / 30 / 10 Palette:** Deep Fjord Basalt (`#111a1e`) / Mineral Cleavage Slate (`#18252b`, `#203139`) / Copper Sandstone (`#e57a54`, `--accent-ink: #f29b7b`) with Sea-Glass Quartz (`#85cbc1`) temporal markers.
- **Typography:** `Bricolage Grotesque` + `Inter` + `JetBrains Mono`.
- **Interactive Centerpiece:** Directly manipulable **SVG Geological Cross-Section** with a draggable vertical copper Core-Probe (mirrored by a keyboard-accessible range slider and topic presets) that extracts aligned 4-era core samples, draws live cross-era copper suture threads, supports depositing new notes into today's stratum, and connects to interactive seasonal memory queries.

### 5. Plinth — Architectural Spatial Pinboard (`/5`)
- **Concept:** A visual thinker's sunlit drafting table where excerpts, schematics, and questions are arranged in two dimensions and compiled automatically into linear Markdown outlines.
- **60 / 30 / 10 Palette:** Gallery Limestone White (`#f7f8fa`) / Architectural Drafting Mat (`#ebeef3`) & Specimen Cards (`#ffffff`) / Blueprint Cobalt (`#1d4ed8`, `--accent-ink: #1e40af`).
- **Typography:** `Instrument Serif` + `Geist` + `JetBrains Mono`.
- **Interactive Centerpiece:** Direct-manipulation **Spatial Pinboard** with draggable cards on desktop (plus keyboard arrow-key nudging and 3 spatial layout presets), live shared-geometry SVG blueprint threads, a card-pinning composer, and a synchronized **Real-Time Essay Outline Synthesizer** whose section numbering dynamically re-sorts as you move cards across the drafting table (with honest clipboard copy handling).

## Cross-Cutting Engineering Standards Verified
- **Focus Modality:** Shared `useInputModality` hook (`AbortController` cleanup) sets `data-input-modality="pointer" | "keyboard"` on every page and the switcher—suppressing incidental mouse-click focus rings on all controls while preserving crisp keyboard/programmatic focus rings and unconditional `@media (forced-colors: active)` outlines.
- **CSS Hygiene:** Strictly class-scoped CSS Modules (zero top-level global element selectors), separated vendor range-thumb rules (`::-webkit-slider-thumb` and `::-moz-range-thumb`), `16px` mobile inputs, `44px` `@media (pointer: coarse)` touch targets, focus-halo inner padding on horizontal scrollers, bottom clearance for the corner switcher, and `prefers-reduced-motion: reduce` support.
