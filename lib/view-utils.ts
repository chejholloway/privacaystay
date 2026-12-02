import { ViewType } from "@/components/view-toggle";

const VIEW_PREFERENCE_KEY = "property-view-preference";

/**
 * Utility functions for managing view preferences
 */
export const viewUtils = {
  /**
   * Get the saved view preference from session storage
   */
  getViewPreference(): ViewType | null {
    if (typeof window === "undefined") {
      return null;
    }

    try {
      const saved = sessionStorage.getItem(VIEW_PREFERENCE_KEY) as ViewType;
      return saved && (saved === "grid" || saved === "list") ? saved : null;
    } catch {
      return null;
    }
  },

  /**
   * Save view preference to session storage
   */
  saveViewPreference(view: ViewType): void {
    if (typeof window === "undefined") {
      return;
    }

    try {
      sessionStorage.setItem(VIEW_PREFERENCE_KEY, view);
    } catch (error) {
      console.warn("Failed to save view preference:", error);
    }
  },

  /**
   * Clear saved view preference
   */
  clearViewPreference(): void {
    if (typeof window === "undefined") {
      return;
    }

    try {
      sessionStorage.removeItem(VIEW_PREFERENCE_KEY);
    } catch (error) {
      console.warn("Failed to clear view preference:", error);
    }
  },

  /**
   * Get view preference with fallback
   */
  getViewPreferenceWithFallback(fallback: ViewType = "grid"): ViewType {
    return this.getViewPreference() ?? fallback;
  },
};

/**
 * Server-safe function to get initial view preference
 * Returns null on server, actual preference on client
 */
export function getInitialViewPreference(
  fallback: ViewType = "grid"
): ViewType {
  if (typeof window === "undefined") {
    return fallback; // Server-side fallback
  }
  return viewUtils.getViewPreferenceWithFallback(fallback);
}
