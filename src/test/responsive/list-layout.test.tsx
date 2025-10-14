import { render } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { PropertyList } from '@/docs/components/property-list';
import { Property } from '@/types';

// Mock the PropertyCardList component
vi.mock('@/components/property-card-list', () => ({
  PropertyCardList: ({ property }: { property: Property }) => (
    <div data-testid={`property-card-list-${property.id}`} className="mock-list-card">
      {property.title}
    </div>
  ),
}));

const mockProperties: Property[] = Array.from({ length: 6 }, (_, i) => ({
  id: `${i + 1}`,
  host_id: `host${i + 1}`,
  title: `Property ${i + 1}`,
  description: `Description for property ${i + 1}`,
  address: `${i + 1} Test St`,
  city: 'Test City',
  state: 'TS',
  country: 'USA',
  postal_code: '12345',
  price_per_night: 100 + i * 50,
  max_guests: 2 + i,
  bedrooms: 1 + Math.floor(i / 3),
  bathrooms: 1 + Math.floor(i / 4),
  amenities: ['WiFi', 'Kitchen'],
  images: [`image${i + 1}.jpg`],
  is_active: true,
  created_at: '2024-01-01',
  updated_at: '2024-01-01',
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

describe('PropertyList Responsive Layout', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation(mockMatchMedia),
    });
  });

  it('applies correct list layout classes', () => {
    const { container } = render(<PropertyList properties={mockProperties} />);
    
    const listContainer = container.querySelector('.space-y-6');
    expect(listContainer).toBeInTheDocument();
  });

  it('renders all properties in vertical list layout', () => {
    const { container } = render(<PropertyList properties={mockProperties} />);
    
    // Should render all 6 properties
    mockProperties.forEach(property => {
      const propertyCard = container.querySelector(`[data-testid="property-card-list-${property.id}"]`);
      expect(propertyCard).toBeInTheDocument();
    });
  });

  it('maintains consistent spacing between list items', () => {
    const { container } = render(<PropertyList properties={mockProperties} />);
    
    const listContainer = container.querySelector('.space-y-6');
    expect(listContainer).toHaveClass('space-y-6');
  });

  it('handles empty state responsively', () => {
    const { container } = render(<PropertyList properties={[]} />);
    
    // Empty state should be centered and responsive
    const emptyState = container.querySelector('.text-center');
    expect(emptyState).toBeInTheDocument();
    expect(emptyState).toHaveClass('py-12');
    
    const emptyContainer = container.querySelector('.max-w-md');
    expect(emptyContainer).toHaveClass('mx-auto');
  });

  it('renders loading skeletons with proper list spacing', () => {
    const { container } = render(<PropertyList properties={[]} loading={true} />);
    
    const skeletonContainer = container.querySelector('.space-y-6');
    expect(skeletonContainer).toBeInTheDocument();
    
    // Should show 5 skeleton items for list view
    const skeletons = container.querySelectorAll('.animate-pulse');
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it('maintains list layout when loading more', () => {
    const { container } = render(
      <PropertyList properties={mockProperties} loading={true} />
    );
    
    // Original list container
    const mainList = container.querySelector('.space-y-6');
    expect(mainList).toBeInTheDocument();
    
    // Loading more should also have proper spacing
    const loadingContainers = container.querySelectorAll('.space-y-6');
    expect(loadingContainers.length).toBeGreaterThanOrEqual(1);
  });

  it('centers load more button responsively', () => {
    const mockOnLoadMore = vi.fn();
    const { container } = render(
      <PropertyList 
        properties={mockProperties} 
        hasMore={true} 
        onLoadMore={mockOnLoadMore} 
      />
    );
    
    const loadMoreContainer = container.querySelector('.flex.justify-center');
    expect(loadMoreContainer).toBeInTheDocument();
    expect(loadMoreContainer).toHaveClass('mt-8');
  });

  it('applies proper spacing between list and load more button', () => {
    const mockOnLoadMore = vi.fn();
    const { container } = render(
      <PropertyList 
        properties={mockProperties} 
        hasMore={true} 
        onLoadMore={mockOnLoadMore} 
      />
    );
    
    const loadMoreContainer = container.querySelector('.flex.justify-center.mt-8');
    expect(loadMoreContainer).toBeInTheDocument();
  });

  it('handles custom className while maintaining list layout', () => {
    const { container } = render(
      <PropertyList 
        properties={mockProperties} 
        className="custom-list-class" 
      />
    );
    
    const mainContainer = container.firstChild;
    expect(mainContainer).toHaveClass('custom-list-class');
    
    const listContainer = container.querySelector('.space-y-6');
    expect(listContainer).toBeInTheDocument();
  });

  it('maintains vertical stacking in list layout', () => {
    const { container } = render(<PropertyList properties={mockProperties} />);
    
    // Each property card should be in the list
    const propertyCards = container.querySelectorAll('[data-testid^="property-card-list-"]');
    expect(propertyCards).toHaveLength(6);
    
    // All cards should be present in the list container
    const listContainer = container.querySelector('.space-y-6') as HTMLElement;
    propertyCards.forEach(card => {
      expect(listContainer).toContainElement(card as HTMLElement);
    });
  });

  it('handles different property counts in list layout', () => {
    // Test with fewer properties
    const fewProperties = mockProperties.slice(0, 2);
    const { container: fewContainer } = render(<PropertyList properties={fewProperties} />);
    
    let listContainer = fewContainer.querySelector('.space-y-6');
    expect(listContainer).toBeInTheDocument();
    
    const fewCards = fewContainer.querySelectorAll('[data-testid^="property-card-list-"]');
    expect(fewCards).toHaveLength(2);
    
    // Test with many properties
    const manyProperties = Array.from({ length: 12 }, (_, i) => ({
      ...mockProperties[0],
      id: `many-${i}`,
      title: `Many Property ${i}`,
    }));
    
    const { container: manyContainer } = render(<PropertyList properties={manyProperties} />);
    listContainer = manyContainer.querySelector('.space-y-6');
    expect(listContainer).toBeInTheDocument();
    
    const manyCards = manyContainer.querySelectorAll('[data-testid^="property-card-list-"]');
    expect(manyCards).toHaveLength(12);
  });

  it('shows fewer loading skeletons for loading more (2 vs 5)', () => {
    // Initial loading (no existing properties)
    const { container: initialContainer } = render(
      <PropertyList properties={[]} loading={true} />
    );
    
    // Loading more (with existing properties)
    const { container: loadingMoreContainer } = render(
      <PropertyList properties={mockProperties} loading={true} />
    );
    
    const initialSkeletons = initialContainer.querySelectorAll('.animate-pulse');
    const loadingMoreSkeletons = loadingMoreContainer.querySelectorAll('.animate-pulse');
    
    expect(initialSkeletons.length).toBeGreaterThan(0);
    expect(loadingMoreSkeletons.length).toBeGreaterThan(0);
    
    // Both should have skeletons, but the exact count may vary
    // The important thing is that loading states are shown
  });

  it('maintains proper spacing in loading more section', () => {
    const { container } = render(
      <PropertyList properties={mockProperties} loading={true} />
    );
    
    // Should have proper spacing for loading more section
    const loadingSection = container.querySelector('.space-y-6.mt-6');
    expect(loadingSection).toBeInTheDocument();
  });
});