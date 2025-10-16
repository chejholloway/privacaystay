/**
 * API Services Integration Tests
 * Basic tests to verify API service functionality
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { BaseAPIService, APIError } from "@/lib/api/index";

// Mock Supabase
vi.mock("@/lib/supabase", () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({
        data: {
          session: { access_token: "mock-token", user: { id: "user-123" } },
        },
        error: null,
      }),
    },
    from: vi.fn(() => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({
        data: { id: "test-id", title: "Test Property" },
        error: null,
      }),
    })),
  },
}));

describe("BaseAPIService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should create APIError correctly", () => {
    const error = new APIError("Test error", 400, "TEST_CODE");

    expect(error.message).toBe("Test error");
    expect(error.status).toBe(400);
    expect(error.code).toBe("TEST_CODE");
    expect(error.name).toBe("APIError");
  });

  it("should validate pagination parameters", () => {
    expect(() => {
      // @ts-ignore - accessing protected method for testing
      BaseAPIService.validatePagination(1, 20);
    }).not.toThrow();

    expect(() => {
      // @ts-ignore - accessing protected method for testing
      BaseAPIService.validatePagination(0, 20);
    }).toThrow(APIError);

    expect(() => {
      // @ts-ignore - accessing protected method for testing
      BaseAPIService.validatePagination(1, 101);
    }).toThrow(APIError);
  });

  it("should generate request ID", () => {
    // @ts-ignore - accessing protected method for testing
    const requestId = BaseAPIService.generateRequestId();

    expect(requestId).toMatch(/^req_\d+_[a-z0-9]+$/);
  });
});
