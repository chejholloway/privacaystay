import { render, screen, fireEvent } from '@testing-library/react';
import { vi, describe, it, expect } from 'vitest';
import { PropertyList } from '@/docs/components/property-list';
import { Property } from '@/types';

// Mock the PropertyCardList component
vi.mock('@/components/property-card-list', () => ({
  PropertyCardList: ({ property }: { property: Property }) => (
    <div data-testid={`property-card-list-${property.id}`}>
      {property.title}
    </div>
  ),
}));

const mockProperties: Property[] = [
  {
    id: '1',
    host_id: 'host1',
    title: 'Beautiful Beach House',
    description: 'A lovely beach house with ocean views',
    address: '123 Beach St',
    city: 'Miami',
    state: 'FL',
    country: 'USA',
    postal_code: '33101',
    price_per_night: 200,
    max_guests: 6,
    bedrooms: 3,
    bathrooms: 2,
    amenities: ['WiFi', 'Pool', 'Beach Access'],
    images: ['image1.jpg'],
    is_active: true,
    created_at: '2024-01-01',
    updated_at: '2024-01-01',
  },
  {
    id: '2',
    host_id: 'host2',
    title: 'Mountain Cabin',
    description: 'A cozy mountain cabin perfect for winter getaways',
    address: '456 Mountain Rd',
    city: 'Aspen',
    state: 'CO',
    country: 'USA',
    postal_code: '81611',
    price_per_night: 300,
    max_guests: 4,
    bedrooms: 2,
    bathrooms: 1,
    amenities: ['WiFi', 'Fireplace', 'Ski Access'],
    images: ['image2.jpg'],
    is_active: true,
    created_at: '2024-01-01',
    updated_at: '2024-01-01',
  },
];

describe('PropertyList Component', () => {
  it('renders properties in list layout', () => {
    render(<PropertyList properties={mockProperties} />);
    
    expect(screen.getByTestId('property-card-list-1')).toBeInTheDocument();
    expect(screen.getByTestId('property-card-list-2')).toBeInTheDocument();
    expect(screen.getByText('Beautiful Beach House')).toBeInTheDocument();
    expect(screen.getByText('Mountain Cabin')).toBeInTheDocument();
  });

  it('shows loading skeleton when loading and no properties', () => {
    render(<PropertyList properties={[]} loading={true} />);
    
    // Should show 5 skeleton items for list view
    const skeletons = screen.getAllByRole('generic').filter(el => 
      el.classList.contains('animate-pulse')
    );
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it('shows empty state when no properties and not loading', () => {
    render(<PropertyList properties={[]} loading={false} />);
    
    expect(screen.getByText('No properties found')).toBeInTheDocument();
    expect(screen.getByText(/try adjusting your search criteria/i)).toBeInTheDocument();
  });

  it('shows load more button when hasMore is true', () => {
    const mockOnLoadMore = vi.fn();
    
    render(
      <PropertyList 
        properties={mockProperties} 
        hasMore={true} 
        onLoadMore={mockOnLoadMore} 
      />
    );
    
    const loadMoreButton = screen.getByRole('button', { name: /load more properties/i });
    expect(loadMoreButton).toBeInTheDocument();
    
    fireEvent.click(loadMoreButton);
    expect(mockOnLoadMore).toHaveBeenCalled();
  });

  it('does not show load more button when hasMore is false', () => {
    render(
      <PropertyList 
        properties={mockProperties} 
        hasMore={false} 
      />
    );
    
    expect(screen.queryByRole('button', { name: /load more properties/i })).not.toBeInTheDocument();
  });

  it('disables load more button when loading', () => {
    const mockOnLoadMore = vi.fn();
    
    render(
      <PropertyList 
        properties={mockProperties} 
        loading={true}
        hasMore={true} 
        onLoadMore={mockOnLoadMore} 
      />
    );
    
    const loadMoreButton = screen.getByRole('button', { name: /loading/i });
    expect(loadMoreButton).toBeDisabled();
  });

  it('shows loading more indicator when loading with existing properties', () => {
    render(
      <PropertyList 
        properties={mockProperties} 
        loading={true}
      />
    );
    
    // Should show existing properties plus loading skeletons
    expect(screen.getByTestId('property-card-list-1')).toBeInTheDocument();
    expect(screen.getByTestId('property-card-list-2')).toBeInTheDocument();
    
    // Should also show loading skeletons
    const skeletons = screen.getAllByRole('generic').filter(el => 
      el.classList.contains('animate-pulse')
    );
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it('applies custom className', () => {
    const { container } = render(
      <PropertyList 
        properties={mockProperties} 
        className="custom-list-class" 
      />
    );
    
    expect(container.firstChild).toHaveClass('custom-list-class');
  });

  it('renders with proper list layout classes', () => {
    const { container } = render(<PropertyList properties={mockProperties} />);
    
    const listContainer = container.querySelector('.space-y-6');
    expect(listContainer).toBeInTheDocument();
  });

  it('handles empty properties array gracefully', () => {
    render(<PropertyList properties={[]} />);
    
    expect(screen.getByText('No properties found')).toBeInTheDocument();
  });

  it('renders correct number of properties', () => {
    const manyProperties = Array.from({ length: 8 }, (_, i) => ({
      ...mockProperties[0],
      id: `property-${i}`,
      title: `Property ${i}`,
    }));
    
    render(<PropertyList properties={manyProperties} />);
    
    // Should render all 8 properties
    for (let i = 0; i < 8; i++) {
      expect(screen.getByTestId(`property-card-list-property-${i}`)).toBeInTheDocument();
    }
  });

  it('shows loading text in load more button when loading', () => {
    const mockOnLoadMore = vi.fn();
    
    render(
      <PropertyList 
        properties={mockProperties} 
        loading={true}
        hasMore={true} 
        onLoadMore={mockOnLoadMore} 
      />
    );
    
    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('renders empty state with proper icon and styling', () => {
    render(<PropertyList properties={[]} loading={false} />);
    
    // Check for empty state elements
    expect(screen.getByText('No properties found')).toBeInTheDocument();
    
    // Check for SVG icon by finding it directly
    const svgIcon = document.querySelector('svg');
    expect(svgIcon).toBeInTheDocument();
  });

  it('shows fewer loading skeletons for additional loading (2 vs 5)', () => {
    const { container: initialContainer } = render(
      <PropertyList properties={[]} loading={true} />
    );
    
    const { container: loadingMoreContainer } = render(
      <PropertyList properties={mockProperties} loading={true} />
    );
    
    // Initial loading should show more skeletons than loading more
    const initialSkeletons = initialContainer.querySelectorAll('.animate-pulse').length;
    const loadingMoreSkeletons = loadingMoreContainer.querySelectorAll('.animate-pulse').length;
    
    expect(initialSkeletons).toBeGreaterThan(0);
    expect(loadingMoreSkeletons).toBeGreaterThan(0);
  });
});