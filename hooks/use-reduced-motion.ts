"use client";

import { useEffect, useState } from "react";
import { getReducedMotion, onReducedMotionChange } from "tatami-a11y";

export function useReducedMotion(): boolean {
  const [prefersReduced, setPrefersReduced] = useState(() =>
    getReducedMotion()
  );

  useEffect(() => {
    return onReducedMotionChange(setPrefersReduced);
  }, []);

  return prefersReduced;
}
