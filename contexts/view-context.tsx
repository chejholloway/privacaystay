"use client";

import React, { createContext, useContext, ReactNode } from "react";
import { ViewType } from "@/components/view-toggle";
import { useViewPreference } from "@/hooks/use-view-preference";

interface ViewContextType {
  currentView: ViewType;
  setViewPreference: (view: ViewType) => void;
  isLoaded: boolean;
}

const ViewContext = createContext<ViewContextType | undefined>(undefined);

interface ViewProviderProps {
  children: ReactNode;
  defaultView?: ViewType;
}

export function ViewProvider({
  children,
  defaultView = "grid",
}: ViewProviderProps) {
  const viewPreference = useViewPreference(defaultView);

  return (
    <ViewContext.Provider value={viewPreference}>
      {children}
    </ViewContext.Provider>
  );
}

export function useViewContext() {
  const context = useContext(ViewContext);
  if (context === undefined) {
    throw new Error("useViewContext must be used within a ViewProvider");
  }
  return context;
}

// Optional: Hook that can work with or without context
export function useView(defaultView: ViewType = "grid") {
  // Always call hooks at the top level
  const fallbackView = useViewPreference(defaultView);

  try {
    return useViewContext();
  } catch {
    // Fallback to standalone hook if not within provider
    return fallbackView;
  }
}
