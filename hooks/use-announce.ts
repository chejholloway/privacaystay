"use client";

import { useCallback } from "react";
import { announce } from "tatami-a11y";

export type AnnouncePoliteness = "polite" | "assertive";

/**
 * Screen-reader announcements via tatami-a11y's live regions.
 * `announce` manages its own polite/assertive regions, so no extra
 * markup is required.
 */
export function useAnnounce() {
  return useCallback(
    (message: string, politeness: AnnouncePoliteness = "polite") => {
      if (typeof document === "undefined") return;
      if (document.visibilityState !== "visible") return;

      announce(message, { urgent: politeness === "assertive" });
    },
    []
  );
}
