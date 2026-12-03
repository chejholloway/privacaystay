"use client";

import { useEffect } from "react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

/**
 * Reflects the user's prefers-reduced-motion setting as
 * `data-reduced-motion` on <html> so globals.css can disable animations.
 * Uses tatami-a11y's change listener, so it reacts live to OS setting changes.
 */
export function ReducedMotion() {
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    document.documentElement.dataset.reducedMotion = String(prefersReduced);
    return () => {
      delete document.documentElement.dataset.reducedMotion;
    };
  }, [prefersReduced]);

  return null;
}
