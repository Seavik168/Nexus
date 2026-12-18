"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

export type PlaneTheme = "dark" | "light";

export type ThemeTransitionOrigin =
  | {
      clientX?: number;
      clientY?: number;
      currentTarget?: EventTarget | null;
    }
  | {
      x: number;
      y: number;
    }
  | undefined;

type ViewTransitionLike = {
  ready: Promise<void>;
  finished: Promise<void>;
};

type DocumentWithViewTransition = Document & {
  startViewTransition?: (updateCallback: () => void) => ViewTransitionLike;
};

const STORAGE_KEY = "nexus-plane-theme";
const THEME_REVEAL_DURATION_MS = 520;
const THEME_FALLBACK_DURATION_MS = 360;

let fallbackTimerId: number | null = null;

function applyThemeToDocument(theme: PlaneTheme) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (theme === "light") {
    root.classList.remove("dark");
    root.classList.add("light");
  } else {
    root.classList.remove("light");
    root.classList.add("dark");
  }
}

function resolveOriginPoint(origin?: ThemeTransitionOrigin): {
  x: number;
  y: number;
} {
  if (typeof window === "undefined") {
    return { x: 0, y: 0 };
  }

  if (origin && "x" in origin && "y" in origin) {
    return { x: origin.x, y: origin.y };
  }

  if (
    origin &&
    typeof origin.clientX === "number" &&
    typeof origin.clientY === "number" &&
    (origin.clientX > 0 || origin.clientY > 0)
  ) {
    return { x: origin.clientX, y: origin.clientY };
  }

  if (
    origin &&
    "currentTarget" in origin &&
    origin.currentTarget instanceof Element
  ) {
    const rect = origin.currentTarget.getBoundingClientRect();
    if (rect.width > 0 || rect.height > 0) {
      return {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      };
    }
  }

  return {
    x: window.innerWidth / 2,
    y: window.innerHeight / 2,
  };
}

function triggerFallbackTransition() {
  if (typeof document === "undefined" || typeof window === "undefined") return;
  const root = document.documentElement;
  root.classList.add("theme-transitioning");
  if (fallbackTimerId !== null) {
    window.clearTimeout(fallbackTimerId);
  }
  fallbackTimerId = window.setTimeout(() => {
    root.classList.remove("theme-transitioning");
    fallbackTimerId = null;
  }, THEME_FALLBACK_DURATION_MS);
}

export function usePlaneTheme() {
  const [theme, setThemeState] = useState<PlaneTheme>("dark");
  const themeRef = useRef<PlaneTheme>("dark");

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "light" || saved === "dark") {
        themeRef.current = saved;
        applyThemeToDocument(saved);
        if (saved === "light") {
          setTimeout(() => setThemeState("light"), 0);
        }
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const commitThemeChange = useCallback(
    (next: PlaneTheme, origin?: ThemeTransitionOrigin) => {
      if (next === themeRef.current) return;
      themeRef.current = next;

      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Ignore storage access errors
      }

      if (typeof window === "undefined" || typeof document === "undefined") {
        setThemeState(next);
        return;
      }

      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;

      if (prefersReducedMotion) {
        setThemeState(next);
        applyThemeToDocument(next);
        return;
      }

      const doc = document as DocumentWithViewTransition;
      if (typeof doc.startViewTransition === "function") {
        const { x, y } = resolveOriginPoint(origin);
        const endRadius = Math.hypot(
          Math.max(x, window.innerWidth - x),
          Math.max(y, window.innerHeight - y),
        );

        const transition = doc.startViewTransition(() => {
          flushSync(() => {
            setThemeState(next);
            applyThemeToDocument(next);
          });
        });

        transition.ready
          .then(() => {
            document.documentElement.animate(
              {
                clipPath: [
                  `circle(0px at ${x}px ${y}px)`,
                  `circle(${endRadius}px at ${x}px ${y}px)`,
                ],
              },
              {
                duration: THEME_REVEAL_DURATION_MS,
                easing: "cubic-bezier(0.22, 1, 0.36, 1)",
                pseudoElement: "::view-transition-new(root)",
              },
            );
          })
          .catch(() => {
            // Safely ignore aborted transitions during rapid toggling
          });
        return;
      }

      triggerFallbackTransition();
      setThemeState(next);
      applyThemeToDocument(next);
    },
    [],
  );

  const setTheme = useCallback(
    (next: PlaneTheme, origin?: ThemeTransitionOrigin) => {
      commitThemeChange(next, origin);
    },
    [commitThemeChange],
  );

  const toggleTheme = useCallback(
    (origin?: ThemeTransitionOrigin) => {
      const next: PlaneTheme = themeRef.current === "dark" ? "light" : "dark";
      commitThemeChange(next, origin);
    },
    [commitThemeChange],
  );

  return { theme, setTheme, toggleTheme };
}
