import { describe, it, expect, beforeEach, vi } from "vitest";
import { viewUtils, getInitialViewPreference } from "@/lib/view-utils";
import { mockSessionStorage } from "../utils";

describe("viewUtils", () => {
  beforeEach(() => {
    mockSessionStorage();
    vi.clearAllMocks();
  });

  describe("getViewPreference", () => {
    it("returns null when no preference is saved", () => {
      expect(viewUtils.getViewPreference()).toBeNull();
    });

    it("returns saved preference when valid", () => {
      window.sessionStorage.setItem("property-view-preference", "list");
      expect(viewUtils.getViewPreference()).toBe("list");
    });

    it("returns null for invalid preference", () => {
      window.sessionStorage.setItem("property-view-preference", "invalid");
      expect(viewUtils.getViewPreference()).toBeNull();
    });

    it("returns null when sessionStorage throws error", () => {
      vi.spyOn(window.sessionStorage, "getItem").mockImplementation(() => {
        throw new Error("Storage error");
      });

      expect(viewUtils.getViewPreference()).toBeNull();
    });
  });

  describe("saveViewPreference", () => {
    it("saves preference to sessionStorage", () => {
      viewUtils.saveViewPreference("list");
      expect(window.sessionStorage.setItem).toHaveBeenCalledWith(
        "property-view-preference",
        "list"
      );
    });

    it("handles save errors gracefully", () => {
      vi.spyOn(window.sessionStorage, "setItem").mockImplementation(() => {
        throw new Error("Storage error");
      });

      const consoleSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

      viewUtils.saveViewPreference("grid");

      expect(consoleSpy).toHaveBeenCalledWith(
        "Failed to save view preference:",
        expect.any(Error)
      );
      consoleSpy.mockRestore();
    });
  });

  describe("clearViewPreference", () => {
    it("removes preference from sessionStorage", () => {
      viewUtils.clearViewPreference();
      expect(window.sessionStorage.removeItem).toHaveBeenCalledWith(
        "property-view-preference"
      );
    });

    it("handles clear errors gracefully", () => {
      vi.spyOn(window.sessionStorage, "removeItem").mockImplementation(() => {
        throw new Error("Storage error");
      });

      const consoleSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

      viewUtils.clearViewPreference();

      expect(consoleSpy).toHaveBeenCalledWith(
        "Failed to clear view preference:",
        expect.any(Error)
      );
      consoleSpy.mockRestore();
    });
  });

  describe("getViewPreferenceWithFallback", () => {
    it("returns saved preference when available", () => {
      window.sessionStorage.setItem("property-view-preference", "list");
      expect(viewUtils.getViewPreferenceWithFallback("grid")).toBe("list");
    });

    it("returns fallback when no preference saved", () => {
      expect(viewUtils.getViewPreferenceWithFallback("grid")).toBe("grid");
    });

    it("returns default fallback when no preference and no fallback provided", () => {
      expect(viewUtils.getViewPreferenceWithFallback()).toBe("grid");
    });
  });
});

describe("getInitialViewPreference", () => {
  beforeEach(() => {
    mockSessionStorage();
  });

  it("returns fallback on server side", () => {
    // Mock server environment
    const originalWindow = global.window;
    delete (global as any).window;

    expect(getInitialViewPreference("list")).toBe("list");

    global.window = originalWindow;
  });

  it("returns saved preference on client side", () => {
    window.sessionStorage.setItem("property-view-preference", "list");
    expect(getInitialViewPreference("grid")).toBe("list");
  });

  it("returns fallback when no saved preference on client", () => {
    expect(getInitialViewPreference("grid")).toBe("grid");
  });
});
