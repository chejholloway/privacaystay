'use client';

import { useState, useEffect } from 'react';

export type ViewType = 'grid' | 'list';

const VIEW_PREFERENCE_KEY = 'property-view-preference';

export function useViewPreference(defaultView: ViewType = 'grid') {
  const [viewType, setViewType] = useState<ViewType>(defaultView);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load preference from sessionStorage on mount
  useEffect(() => {
    try {
      const savedView = sessionStorage.getItem(VIEW_PREFERENCE_KEY) as ViewType;
      if (savedView && (savedView === 'grid' || savedView === 'list')) {
        setViewType(savedView);
      }
    } catch (error) {
      console.warn('Failed to load view preference from sessionStorage:', error);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  // Save preference to sessionStorage when it changes
  const setViewPreference = (newView: ViewType) => {
    setViewType(newView);
    try {
      sessionStorage.setItem(VIEW_PREFERENCE_KEY, newView);
    } catch (error) {
      console.warn('Failed to save view preference to sessionStorage:', error);
    }
  };

  return {
    viewType,
    setViewType: setViewPreference,
    isLoaded,
  };
}