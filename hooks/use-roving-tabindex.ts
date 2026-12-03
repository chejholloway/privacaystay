"use client";

import { useEffect, type RefObject } from "react";
import { createRovingTabindex } from "tatami-a11y";

export interface UseRovingTabindexOptions {
  /** CSS selector matching the focusable child items */
  selector: string;
  /** Navigation direction. Defaults to "horizontal" */
  orientation?: "vertical" | "horizontal" | "both";
  /** Grid column count for 2D navigation. */
  columns?: number;
  /** Wrap at boundaries. Defaults to true */
  wrap?: boolean;
  /** Called when the active item changes */
  onActiveChange?: (index: number, element: HTMLElement) => void;
}

/**
 * WAI-ARIA roving tabindex for a container: exactly one child matched by
 * `selector` has tabindex="0"; arrows/Home/End move focus.
 * Call `refresh()` is not exposed — remount the hook if children change shape.
 */
export function useRovingTabindex(
  containerRef: RefObject<HTMLElement | null>,
  options: UseRovingTabindexOptions
): void {
  const {
    selector,
    orientation = "horizontal",
    columns,
    wrap = true,
    onActiveChange,
  } = options;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const controller = createRovingTabindex({
      container,
      selector,
      orientation,
      columns,
      wrap,
      onActiveChange,
    });

    return () => controller.destroy();
  }, [containerRef, selector, orientation, columns, wrap]);
}
