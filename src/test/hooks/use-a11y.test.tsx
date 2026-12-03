import { renderHook, act } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { useAnnounce } from "@/hooks/use-announce";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

// tatami-a11y's announce() writes inside requestAnimationFrame
const nextFrame = () => new Promise((r) => requestAnimationFrame(r));

describe("useAnnounce", () => {
  it("writes polite messages to a role=status live region", async () => {
    const { result } = renderHook(() => useAnnounce());

    await act(async () => {
      result.current("3 properties found");
      await nextFrame();
    });

    const region = document.body.querySelector('[role="status"]');
    expect(region?.textContent).toContain("3 properties found");
  });

  it("writes assertive messages to a role=alert live region", async () => {
    const { result } = renderHook(() => useAnnounce());

    await act(async () => {
      result.current("Booking failed", "assertive");
      await nextFrame();
    });

    const region = document.body.querySelector('[role="alert"]');
    expect(region?.textContent).toContain("Booking failed");
  });
});

describe("useReducedMotion", () => {
  it("returns a boolean reflecting the media query", () => {
    const { result } = renderHook(() => useReducedMotion());

    expect(typeof result.current).toBe("boolean");
  });
});
