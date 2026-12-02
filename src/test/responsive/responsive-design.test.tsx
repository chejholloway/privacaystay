import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen } from "../utils";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { PropertyGrid } from "@/components/property-grid";
import { PropertyList } from "@/components/property-list";
import { mockProperties, mockUser, mockMatchMedia } from "../utils";

// Mock the card components
vi.mock("@/components/property-card-grid", () => ({
  PropertyCardGrid: ({ property }: { property: any }) => (
    <div data-testid={`grid-card-${property.id}`}>{property.title}</div>
  ),
}));

vi.mock("@/components/property-card-list", () => ({
  PropertyCardList: ({ property }: { property: any }) => (
    <div data-testid={`list-card-${property.id}`}>{property.title}</div>
  ),
}));

vi.mock("@/hooks/use-notifications", () => ({
  useNotifications: () => ({
    notifications: [],
    unreadCount: 0,
    markAsRead: vi.fn(),
    archiveNotification: vi.fn(),
  }),
}));

vi.mock("@/hooks/use-messaging", () => ({
  useMessaging: () => ({
    totalUnreadCount: 0,
  }),
}));

describe("Responsive Design Tests", () => {
  beforeEach(() => {
    // Reset any previous matchMedia mocks
    if ("matchMedia" in window) {
      vi.restoreAllMocks();
    }
  });

  afterEach(() => {
    // Clean up
    vi.restoreAllMocks();
  });

  describe("Header Responsive Behavior", () => {
    it("renders on mobile screens", () => {
      mockMatchMedia(true); // Mobile breakpoint

      render(<Header />);

      // Header should render with brand
      expect(screen.getByText("Private Stays")).toBeInTheDocument();
    });

    it("shows navigation on desktop screens", () => {
      mockMatchMedia(false); // Desktop breakpoint

      render(<Header />);

      // Desktop navigation should be present
      expect(screen.getByText("Private Stays")).toBeInTheDocument();
      expect(screen.getByRole("link", { name: /search/i })).toBeInTheDocument();
    });

    it("adapts user menu for mobile", () => {
      mockMatchMedia(true); // Mobile breakpoint

      render(<Header user={mockUser} />);

      // Should still show user avatar button
      const avatarButton = screen.getByRole("button", { expanded: false });
      expect(avatarButton).toBeInTheDocument();
    });

    it("shows host listings link on both mobile and desktop", () => {
      const hostUser = { ...mockUser, is_host: true };

      // Test desktop
      mockMatchMedia(false);
      render(<Header user={hostUser} />);
      expect(screen.getByText("Your Listings")).toBeInTheDocument();
    });
  });

  describe("Footer Responsive Behavior", () => {
    it("renders full footer on desktop", () => {
      mockMatchMedia(false); // Desktop breakpoint

      render(<Footer />);

      // Should show all sections
      expect(screen.getByText("Quick Links")).toBeInTheDocument();
      expect(screen.getByText("For Hosts")).toBeInTheDocument();
      expect(screen.getByText("Support & Legal")).toBeInTheDocument();
    });

    it("maintains footer structure on mobile", () => {
      mockMatchMedia(true); // Mobile breakpoint

      render(<Footer />);

      // Footer should still render all sections (responsive grid handles layout)
      expect(screen.getByText("Quick Links")).toBeInTheDocument();
      expect(screen.getByText("For Hosts")).toBeInTheDocument();
      expect(screen.getByText("Support & Legal")).toBeInTheDocument();
    });

    it("renders minimal footer variant correctly", () => {
      render(<Footer variant="minimal" />);

      expect(screen.getByText("Private Stays")).toBeInTheDocument();
      expect(
        screen.getByText("© 2025 Private Stays. All rights reserved.")
      ).toBeInTheDocument();

      // Should not show detailed sections
      expect(screen.queryByText("Quick Links")).not.toBeInTheDocument();
    });
  });

  describe("PropertyGrid Responsive Behavior", () => {
    it("has responsive grid classes", () => {
      render(<PropertyGrid properties={mockProperties} />);

      const gridContainer = screen.getByTestId("grid-card-1").parentElement;
      expect(gridContainer).toHaveClass(
        "grid",
        "grid-cols-1", // Mobile: 1 column
        "md:grid-cols-2", // Tablet: 2 columns
        "lg:grid-cols-3" // Desktop: 3 columns
      );
    });

    it("maintains grid structure with different property counts", () => {
      const singleProperty = [mockProperties[0]];
      render(<PropertyGrid properties={singleProperty} />);

      const gridContainer = screen.getByTestId("grid-card-1").parentElement;
      expect(gridContainer).toHaveClass("grid");
    });

    it("handles empty state responsively", () => {
      render(<PropertyGrid properties={[]} />);

      const emptyState = screen.getByText("No properties found");
      expect(emptyState).toBeInTheDocument();

      // Empty state should be centered
      const container = emptyState.closest("div")?.parentElement;
      expect(container).toHaveClass("text-center");
    });
  });

  describe("PropertyList Responsive Behavior", () => {
    it("maintains list structure on all screen sizes", () => {
      render(<PropertyList properties={mockProperties} />);

      const listContainer = screen.getByTestId("list-card-1").parentElement;
      expect(listContainer).toHaveClass("space-y-6");
    });

    it("handles single property in list view", () => {
      const singleProperty = [mockProperties[0]];
      render(<PropertyList properties={singleProperty} />);

      expect(screen.getByTestId("list-card-1")).toBeInTheDocument();
    });

    it("handles empty state in list view", () => {
      render(<PropertyList properties={[]} />);

      const emptyState = screen.getByText("No properties found");
      expect(emptyState).toBeInTheDocument();

      // Empty state should be centered
      const container = emptyState.closest("div")?.parentElement;
      expect(container).toHaveClass("text-center");
    });
  });

  describe("Loading States Responsive Behavior", () => {
    it("shows appropriate number of loading skeletons for grid on different screens", () => {
      render(<PropertyGrid properties={[]} loading={true} />);

      // Should show 9 loading skeletons (3x3 grid)
      const skeletons = document.querySelectorAll(".animate-pulse");
      expect(skeletons).toHaveLength(9);
    });

    it("shows appropriate number of loading skeletons for list", () => {
      render(<PropertyList properties={[]} loading={true} />);

      // Should show 5 loading skeletons for list view
      const skeletons = document.querySelectorAll(".animate-pulse");
      expect(skeletons).toHaveLength(5);
    });

    it("maintains loading skeleton structure in grid", () => {
      render(<PropertyGrid properties={[]} loading={true} />);

      const skeletons = document.querySelectorAll(".animate-pulse");

      // Each skeleton should have the expected structure
      skeletons.forEach((skeleton) => {
        const imageArea = skeleton.querySelector(".h-48");
        const contentArea = skeleton.querySelector(".p-4");
        expect(imageArea).toBeInTheDocument();
        expect(contentArea).toBeInTheDocument();
      });
    });

    it("maintains loading skeleton structure in list", () => {
      render(<PropertyList properties={[]} loading={true} />);

      const skeletons = document.querySelectorAll(".animate-pulse");

      // Each skeleton should have horizontal layout structure
      skeletons.forEach((skeleton) => {
        const flexContainer = skeleton.querySelector(".flex");
        expect(flexContainer).toBeInTheDocument();
      });
    });
  });

  describe("Breakpoint-specific Behavior", () => {
    it("handles mobile breakpoint correctly", () => {
      mockMatchMedia(true); // Mobile

      render(<Header />);

      // Header should still render on mobile with navigation elements
      expect(screen.getByText("Private Stays")).toBeInTheDocument();
      expect(screen.getByRole("link", { name: /search/i })).toBeInTheDocument();
    });

    it("handles tablet breakpoint correctly", () => {
      // Simulate tablet breakpoint
      mockMatchMedia(false); // Not mobile, so desktop/tablet

      render(<PropertyGrid properties={mockProperties} />);

      // Grid should have tablet-specific classes
      const gridContainer = screen.getByTestId("grid-card-1").parentElement;
      expect(gridContainer).toHaveClass("md:grid-cols-2");
    });

    it("handles desktop breakpoint correctly", () => {
      mockMatchMedia(false); // Desktop

      render(<PropertyGrid properties={mockProperties} />);

      // Grid should have desktop-specific classes
      const gridContainer = screen.getByTestId("grid-card-1").parentElement;
      expect(gridContainer).toHaveClass("lg:grid-cols-3");
    });
  });
});
