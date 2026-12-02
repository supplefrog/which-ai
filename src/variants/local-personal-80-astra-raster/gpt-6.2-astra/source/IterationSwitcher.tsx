"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import s from "./IterationSwitcher.module.css";

export type InputModality = "pointer" | "keyboard";

export function useInputModality(): InputModality {
  const [modality, setModality] = useState<InputModality>("keyboard");

  useEffect(() => {
    const ctrl = new AbortController();
    const { signal } = ctrl;

    const toPointer = () => setModality("pointer");
    const toKeyboard = (e: KeyboardEvent) => {
      if (e.key === "Shift" || e.key === "Control" || e.key === "Alt" || e.key === "Meta") {
        return;
      }
      setModality("keyboard");
    };
    const onBlur = () => {
      window.setTimeout(() => setModality("keyboard"), 0);
    };

    window.addEventListener("pointerdown", toPointer, { capture: true, signal });
    window.addEventListener("mousedown", toPointer, { capture: true, signal });
    window.addEventListener("keydown", toKeyboard, { capture: true, signal });
    window.addEventListener("blur", onBlur, { signal });

    return () => ctrl.abort();
  }, []);

  return modality;
}

const EDITIONS = [
  { id: 1, title: "Cork Pinboard" },
  { id: 2, title: "Milky Way" },
  { id: 3, title: "Typewriter" },
  { id: 4, title: "Herbarium" },
  { id: 5, title: "Monolith" },
] as const;

export function IterationSwitcher({
  current,
  theme = "light",
  label,
}: {
  current: 1 | 2 | 3 | 4 | 5;
  theme?: "light" | "dark";
  label?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const modality = useInputModality();
  const activeTitle = label ?? EDITIONS.find((e) => e.id === current)?.title ?? `Iter ${current}`;

  return (
    <aside
      className={`${s.dock} ${theme === "dark" ? s.dark : s.light}`}
      data-input-modality={modality}
      aria-label="Iteration switcher"
    >
      {expanded && (
        <div className={s.drawer} role="group" aria-label="All five second-brain editions">
          {EDITIONS.map((item) => {
            const isCurrent = item.id === current;
            return (
              <Link
                key={item.id}
                href={`/local/preview/local-personal-80-astra-raster/${item.id}`}
                aria-current={isCurrent ? "page" : undefined}
                className={`${s.drawerItem} ${isCurrent ? s.drawerItemActive : ""}`}
              >
                <span className={s.drawerNum}>{item.id}</span>
                <span>{item.title}</span>
              </Link>
            );
          })}
        </div>
      )}
      <div className={s.bar}>
        <button
          type="button"
          className={s.toggleBtn}
          aria-expanded={expanded}
          aria-label={expanded ? "Hide edition index" : "Open edition index"}
          onClick={() => setExpanded((prev) => !prev)}
        >
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
            <line x1="2" y1="6" x2="10" y2="6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            <line
              x1="6"
              y1="2"
              x2="6"
              y2="10"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              className={`${s.morphV} ${expanded ? s.morphVHidden : ""}`}
            />
          </svg>
          <span className={s.barLabel}>{activeTitle}</span>
        </button>
        <nav className={s.numGroup} aria-label="Switch iteration">
          {EDITIONS.map((item) => {
            const isCurrent = item.id === current;
            return (
              <Link
                key={item.id}
                href={`/local/preview/local-personal-80-astra-raster/${item.id}`}
                aria-current={isCurrent ? "page" : undefined}
                aria-label={`Iteration ${item.id}: ${item.title}`}
                className={`${s.numBtn} ${isCurrent ? s.numBtnActive : ""}`}
              >
                {item.id}
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}
