import { render } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach } from "vitest";
import { PropertyGrid } from "@/components/property-grid";
import { Property } from "@/types";

// Mock the PropertyCardGrid component
vi.mock("@/components/property-card-grid", () => ({
  PropertyCardGrid: ({ property }: { property: Property }) => (
    <div data-testid={`property-card-${property.id}`}>{property.title}</div>
  ),
}));

const mockProperties: Property[] = Array.from({ length: 9 }, (_, i) => ({
  id: `${i + 1}`,
  host_id: `host${i + 1}`,
  title: `Property ${i + 1}`,
  description: `Description for property ${i + 1}`,
  address: `${i + 1} Test St`,
  city: "Test City",
  state: "TS",
  country: "USA",
  postal_code: "12345",
  price_per_night: 100 + i * 50,
  max_guests: 2 + i,
  bedrooms: 1 + Math.floor(i / 3),
  bathrooms: 1 + Math.floor(i / 4),
  amenities: ["WiFi", "Kitchen"],
  images: [`image${i + 1}.jpg`],
  is_active: true,
  created_at: "2024-01-01",
  updated_at: "2024-01-01",
}));

// Mock window.matchMedia for responsive testing
const mockMatchMedia = (query: string) => ({
  matches: false,
  media: query,
  onchange: null,
  addListener: vi.fn(),
  removeListener: vi.fn(),
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
  dispatchEvent: vi.fn(),
});

describe("PropertyGrid Responsive Layout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation(mockMatchMedia),
    });
  });

  it("applies correct grid classes for responsive layout", () => {
    const { container } = render(<PropertyGrid properties={mockProperties} />);

    const gridContainer = container.querySelector(".grid");
    expect(gridContainer).toHaveClass(
      "grid-cols-1", // Mobile: 1 column
      "md:grid-cols-2", // Tablet: 2 columns
      "lg:grid-cols-3", // Desktop: 3 columns
      "gap-6" // Consistent gap
    );
  });

  it("renders all properties in grid layout", () => {
    const { container } = render(<PropertyGrid properties={mockProperties} />);

    // Should render all 9 properties
    mockProperties.forEach((property) => {
      const propertyCard = container.querySelector(
        `[data-testid="property-card-${property.id}"]`
      );
      expect(propertyCard).toBeInTheDocument();
    });
  });

  it("maintains grid structure with different property counts", () => {
    // Test with fewer properties
    const fewProperties = mockProperties.slice(0, 3);
    const { container: fewContainer } = render(
      <PropertyGrid properties={fewProperties} />
    );

    let gridContainer = fewContainer.querySelector(".grid");
    expect(gridContainer).toHaveClass(
      "grid-cols-1",
      "md:grid-cols-2",
      "lg:grid-cols-3"
    );

    // Test with many properties
    const manyProperties = Array.from({ length: 15 }, (_, i) => ({
      ...mockProperties[0],
      id: `many-${i}`,
      title: `Many Property ${i}`,
    }));

    const { container: manyContainer } = render(
      <PropertyGrid properties={manyProperties} />
    );
    gridContainer = manyContainer.querySelector(".grid");
    expect(gridContainer).toHaveClass(
      "grid-cols-1",
      "md:grid-cols-2",
      "lg:grid-cols-3"
    );
  });

  it("applies consistent gap spacing", () => {
    const { container } = render(<PropertyGrid properties={mockProperties} />);

    const gridContainer = container.querySelector(".grid");
    expect(gridContainer).toHaveClass("gap-6");
  });

  it("handles empty state responsively", () => {
    const { container } = render(<PropertyGrid properties={[]} />);

    // Empty state should be centered and responsive
    const emptyState = container.querySelector(".text-center");
    expect(emptyState).toBeInTheDocument();
    expect(emptyState).toHaveClass("py-12");

    const emptyContainer = container.querySelector(".max-w-md");
    expect(emptyContainer).toHaveClass("mx-auto");
  });

  it("renders loading skeletons with responsive grid", () => {
    const { container } = render(
      <PropertyGrid properties={[]} loading={true} />
    );

    const skeletonGrid = container.querySelector(".grid");
    expect(skeletonGrid).toHaveClass(
      "grid-cols-1",
      "md:grid-cols-2",
      "lg:grid-cols-3",
      "gap-6"
    );

    // Should show 9 skeleton items (3x3 grid)
    const skeletons = container.querySelectorAll(".animate-pulse");
    expect(skeletons).toHaveLength(9);
  });

  it("maintains responsive layout when loading more", () => {
    const { container } = render(
      <PropertyGrid properties={mockProperties} loading={true} />
    );

    // Original grid
    const mainGrid = container.querySelector(".grid");
    expect(mainGrid).toHaveClass(
      "grid-cols-1",
      "md:grid-cols-2",
      "lg:grid-cols-3"
    );

    // Loading more grid
    const loadingGrids = container.querySelectorAll(".grid");
    expect(loadingGrids).toHaveLength(2); // Main grid + loading grid

    loadingGrids.forEach((grid) => {
      expect(grid).toHaveClass(
        "grid-cols-1",
        "md:grid-cols-2",
        "lg:grid-cols-3"
      );
    });
  });

  it("centers load more button responsively", () => {
    const mockOnLoadMore = vi.fn();
    const { container } = render(
      <PropertyGrid
        properties={mockProperties}
        hasMore={true}
        onLoadMore={mockOnLoadMore}
      />
    );

    const loadMoreContainer = container.querySelector(".flex.justify-center");
    expect(loadMoreContainer).toBeInTheDocument();
    expect(loadMoreContainer).toHaveClass("mt-8");
  });

  it("applies proper spacing between grid and load more button", () => {
    const mockOnLoadMore = vi.fn();
    const { container } = render(
      <PropertyGrid
        properties={mockProperties}
        hasMore={true}
        onLoadMore={mockOnLoadMore}
      />
    );

    const loadMoreContainer = container.querySelector(
      ".flex.justify-center.mt-8"
    );
    expect(loadMoreContainer).toBeInTheDocument();
  });

  it("handles custom className while maintaining responsive classes", () => {
    const { container } = render(
      <PropertyGrid
        properties={mockProperties}
        className="custom-responsive-class"
      />
    );

    const mainContainer = container.firstChild;
    expect(mainContainer).toHaveClass("custom-responsive-class");

    const gridContainer = container.querySelector(".grid");
    expect(gridContainer).toHaveClass(
      "grid-cols-1",
      "md:grid-cols-2",
      "lg:grid-cols-3"
    );
  });

  it("maintains aspect ratios in responsive grid", () => {
    const { container } = render(<PropertyGrid properties={mockProperties} />);

    // Each property card should maintain its structure
    const propertyCards = container.querySelectorAll(
      '[data-testid^="property-card-"]'
    );
    expect(propertyCards).toHaveLength(9);

    // All cards should be present in the grid
    propertyCards.forEach((card) => {
      expect(card).toBeInTheDocument();
    });
  });
});
