"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import styles from "./IterationSwitcher.module.css";

export type InputModality = "keyboard" | "pointer";

export function useInputModality(): InputModality {
  const [modality, setModality] = useState<InputModality>("keyboard");

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    let clearTimer: number | undefined;
    let pointerRecent = false;
    let pointerTimer: number | undefined;

    const markPointer = () => {
      pointerRecent = true;
      window.clearTimeout(pointerTimer);
      pointerTimer = window.setTimeout(() => {
        pointerRecent = false;
      }, 0);
      window.clearTimeout(clearTimer);
      setModality("pointer");
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === "Shift" ||
        event.key === "Control" ||
        event.key === "Alt" ||
        event.key === "Meta" ||
        event.key === "CapsLock"
      ) {
        return;
      }

      const target = event.target as HTMLElement | null;
      const isEditable =
        target != null &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);

      if (isEditable && event.key !== "Tab" && event.key !== "Escape") {
        return;
      }

      if (
        event.key === "Tab" ||
        event.key === "Escape" ||
        event.key === "Enter" ||
        event.key === " " ||
        event.key.startsWith("Arrow") ||
        event.key === "Home" ||
        event.key === "End"
      ) {
        window.clearTimeout(clearTimer);
        setModality("keyboard");
      }
    };

    const onFocusOut = () => {
      window.clearTimeout(clearTimer);
      clearTimer = window.setTimeout(() => {
        if (
          !pointerRecent &&
          (!document.activeElement || document.activeElement === document.body)
        ) {
          setModality("keyboard");
        }
      }, 0);
    };

    window.addEventListener("pointerdown", markPointer, {
      capture: true,
      signal,
    });
    window.addEventListener("mousedown", markPointer, {
      capture: true,
      signal,
    });
    window.addEventListener("keydown", onKeyDown, { capture: true, signal });
    window.addEventListener("focusout", onFocusOut, { capture: true, signal });

    return () => {
      controller.abort();
      window.clearTimeout(clearTimer);
      window.clearTimeout(pointerTimer);
    };
  }, []);

  return modality;
}

export interface IterationMeta {
  id: 1 | 2 | 3 | 4 | 5;
  name: string;
  concept: string;
  href: string;
}

export const ITERATIONS: readonly IterationMeta[] = [
  {
    id: 1,
    name: "Margina",
    concept: "Commonplace Desk",
    href: "/local/preview/local-personal-71-neon/1",
  },
  {
    id: 2,
    name: "Astraea",
    concept: "Star-Atlas Graph",
    href: "/local/preview/local-personal-71-neon/2",
  },
  {
    id: 3,
    name: "Kex",
    concept: "Keyboard Workbench",
    href: "/local/preview/local-personal-71-neon/3",
  },
  {
    id: 4,
    name: "Strata",
    concept: "Temporal Cross-Section",
    href: "/local/preview/local-personal-71-neon/4",
  },
  {
    id: 5,
    name: "Plinth",
    concept: "Spatial Pinboard",
    href: "/local/preview/local-personal-71-neon/5",
  },
] as const;

interface IterationSwitcherProps {
  current: 1 | 2 | 3 | 4 | 5;
  theme?: "light" | "dark";
  modality?: InputModality;
}

export function IterationSwitcher({
  current,
  theme = "light",
  modality = "keyboard",
}: IterationSwitcherProps) {
  const [expanded, setExpanded] = useState(false);
  const drawerId = useId();
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!expanded) return;
    const controller = new AbortController();
    const { signal } = controller;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setExpanded(false);
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      if (
        rootRef.current &&
        !rootRef.current.contains(event.target as Node)
      ) {
        setExpanded(false);
      }
    };

    window.addEventListener("keydown", onKeyDown, { signal });
    window.addEventListener("pointerdown", onPointerDown, { signal });
    return () => controller.abort();
  }, [expanded]);

  const activeItem =
    ITERATIONS.find((item) => item.id === current) ?? ITERATIONS[0];

  return (
    <nav
      ref={rootRef}
      aria-label="Design iteration switcher"
      data-input-modality={modality}
      className={clsx(
        styles.switcherRoot,
        theme === "dark" ? styles.dark : styles.light
      )}
    >
      <div
        id={drawerId}
        className={clsx(styles.drawer, expanded && styles.drawerOpen)}
        aria-hidden={!expanded}
        inert={!expanded ? true : undefined}
      >
        <div className={styles.drawerHeader}>
          <span className={styles.drawerTitle}>Five Editions</span>
          <span className={styles.drawerSub}>Second-Brain Concepts</span>
        </div>
        <ul className={styles.drawerList}>
          {ITERATIONS.map((item) => {
            const isActive = item.id === current;
            return (
              <li key={item.id}>
                <Link
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={clsx(
                    styles.drawerLink,
                    isActive && styles.drawerLinkActive
                  )}
                  onClick={() => setExpanded(false)}
                >
                  <span className={styles.drawerNum}>{item.id}</span>
                  <span className={styles.drawerMeta}>
                    <span className={styles.drawerName}>{item.name}</span>
                    <span className={styles.drawerConcept}>{item.concept}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      <div className={styles.pillBar}>
        <button
          type="button"
          className={styles.indexButton}
          aria-expanded={expanded}
          aria-controls={drawerId}
          aria-label={
            expanded
              ? "Hide edition names"
              : `Current edition: ${activeItem.id} ${activeItem.name}. Show all five editions`
          }
          onClick={() => setExpanded((prev) => !prev)}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 14 14"
            fill="none"
            aria-hidden="true"
            className={styles.morphIcon}
          >
            <line
              x1="3"
              y1="7"
              x2="11"
              y2="7"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <line
              x1="7"
              y1="3"
              x2="7"
              y2="11"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              className={clsx(
                styles.morphVertical,
                expanded && styles.morphVerticalClosed
              )}
            />
          </svg>
          <span className={styles.currentTag}>{activeItem.name}</span>
        </button>

        <span className={styles.divider} aria-hidden="true" />

        <div className={styles.segments} role="group" aria-label="Switch edition">
          {ITERATIONS.map((item) => {
            const isActive = item.id === current;
            return (
              <Link
                key={item.id}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                aria-label={`Edition ${item.id}: ${item.name} — ${item.concept}`}
                title={`${item.id} · ${item.name} (${item.concept})`}
                className={clsx(
                  styles.segmentLink,
                  isActive && styles.segmentActive
                )}
              >
                {item.id}
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
