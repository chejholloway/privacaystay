"use client";

import { useState, useCallback } from "react";
import { ViewType } from "@/components/view-toggle";
import { viewUtils } from "@/lib/view-utils";

interface UseViewToggleOptions {
  defaultView?: ViewType;
  persistPreference?: boolean;
}

/**
 * Simple hook for managing view toggle state
 * Lighter alternative to useViewPreference when you don't need session storage
 */
export function useViewToggle({
  defaultView = "grid",
  persistPreference = true,
}: UseViewToggleOptions = {}) {
  // Initialize with saved preference if persistence is enabled
  const [currentView, setCurrentView] = useState<ViewType>(() => {
    if (persistPreference && typeof window !== "undefined") {
      return viewUtils.getViewPreferenceWithFallback(defaultView);
    }
    return defaultView;
  });

  const toggleView = useCallback(() => {
    const newView: ViewType = currentView === "grid" ? "list" : "grid";
    setCurrentView(newView);

    if (persistPreference) {
      viewUtils.saveViewPreference(newView);
    }
  }, [currentView, persistPreference]);

  const setView = useCallback(
    (view: ViewType) => {
      setCurrentView(view);

      if (persistPreference) {
        viewUtils.saveViewPreference(view);
      }
    },
    [persistPreference]
  );

  return {
    currentView,
    setView,
    toggleView,
    isGridView: currentView === "grid",
    isListView: currentView === "list",
  };
}
