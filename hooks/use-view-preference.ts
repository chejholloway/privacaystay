"use client";

import { useState, useEffect } from "react";
import { ViewType } from "@/components/view-toggle";

const VIEW_PREFERENCE_KEY = "property-view-preference";

export function useViewPreference(defaultView: ViewType = "grid") {
  const [currentView, setCurrentView] = useState<ViewType>(defaultView);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load preference from session storage on mount
  useEffect(() => {
    try {
      const savedView = sessionStorage.getItem(VIEW_PREFERENCE_KEY) as ViewType;
      if (savedView && (savedView === "grid" || savedView === "list")) {
        setCurrentView(savedView);
      }
    } catch (error) {
      console.warn(
        "Failed to load view preference from session storage:",
        error
      );
    } finally {
      setIsLoaded(true);
    }
  }, []);

  // Save preference to session storage when it changes
  const setViewPreference = (view: ViewType) => {
    setCurrentView(view);
    try {
      sessionStorage.setItem(VIEW_PREFERENCE_KEY, view);
    } catch (error) {
      console.warn("Failed to save view preference to session storage:", error);
    }
  };

  return {
    currentView,
    setViewPreference,
    isLoaded, // Useful for preventing hydration mismatches
  };
}
