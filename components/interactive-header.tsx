"use client";

import { useEffect, useState } from "react";
import { Header } from "@/components/header";

export function InteractiveHeader() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return null; // Let static header show initially
  }

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 50,
        backgroundColor: "white",
        borderBottom: "1px solid #e5e7eb",
      }}
    >
      <Header />
    </div>
  );
}
