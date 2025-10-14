import { render, screen, fireEvent } from '@testing-library/react';
import { vi, describe, it, expect } from 'vitest';
import { PropertyGrid } from '@/docs/components/property-grid';
import { Property } from '@/types';

// Mock the PropertyCardGrid component
vi.mock('@/components/property-card-grid', () => ({
  PropertyCardGrid: ({ property }: { property: Property }) => (
    <div data-testid={`property-card-${property.id}`}>
      {property.title}
    </div>
  ),
}));

const mockProperties: Property[] = [
  {
    id: '1',
    host_id: 'host1',
    title: 'Beautiful Beach House',
    description: 'A lovely beach house',
    address: '123 Beach St',
    city: 'Miami',
    state: 'FL',
    country: 'USA',
    postal_code: '33101',
    price_per_night: 200,
    max_guests: 6,
    bedrooms: 3,
    bathrooms: 2,
    amenities: ['WiFi', 'Pool'],
    images: ['image1.jpg'],
    is_active: true,
    created_at: '2024-01-01',
    updated_at: '2024-01-01',
  },
  {
    id: '2',
    host_id: 'host2',
    title: 'Mountain Cabin',
    description: 'A cozy mountain cabin',
    address: '456 Mountain Rd',
    city: 'Aspen',
    state: 'CO',
    country: 'USA',
    postal_code: '81611',
    price_per_night: 300,
    max_guests: 4,
    bedrooms: 2,
    bathrooms: 1,
    amenities: ['WiFi', 'Fireplace'],
    images: ['image2.jpg'],
    is_active: true,
    created_at: '2024-01-01',
    updated_at: '2024-01-01',
  },
];

describe('PropertyGrid Component', () => {
  it('renders properties in grid layout', () => {
    render(<PropertyGrid properties={mockProperties} />);
    
    expect(screen.getByTestId('property-card-1')).toBeInTheDocument();
    expect(screen.getByTestId('property-card-2')).toBeInTheDocument();
    expect(screen.getByText('Beautiful Beach House')).toBeInTheDocument();
    expect(screen.getByText('Mountain Cabin')).toBeInTheDocument();
  });

  it('shows loading skeleton when loading and no properties', () => {
    render(<PropertyGrid properties={[]} loading={true} />);
    
    // Should show 9 skeleton items
    const skeletons = screen.getAllByRole('generic').filter(el => 
      el.classList.contains('animate-pulse')
    );
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it('shows empty state when no properties and not loading', () => {
    render(<PropertyGrid properties={[]} loading={false} />);
    
    expect(screen.getByText('No properties found')).toBeInTheDocument();
    expect(screen.getByText(/try adjusting your search criteria/i)).toBeInTheDocument();
  });

  it('shows load more button when hasMore is true', () => {
    const mockOnLoadMore = vi.fn();
    
    render(
      <PropertyGrid 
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
      <PropertyGrid 
        properties={mockProperties} 
        hasMore={false} 
      />
    );
    
    expect(screen.queryByRole('button', { name: /load more properties/i })).not.toBeInTheDocument();
  });

  it('disables load more button when loading', () => {
    const mockOnLoadMore = vi.fn();
    
    render(
      <PropertyGrid 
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
      <PropertyGrid 
        properties={mockProperties} 
        loading={true}
      />
    );
    
    // Should show existing properties plus loading skeletons
    expect(screen.getByTestId('property-card-1')).toBeInTheDocument();
    expect(screen.getByTestId('property-card-2')).toBeInTheDocument();
    
    // Should also show loading skeletons
    const skeletons = screen.getAllByRole('generic').filter(el => 
      el.classList.contains('animate-pulse')
    );
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it('applies custom className', () => {
    const { container } = render(
      <PropertyGrid 
        properties={mockProperties} 
        className="custom-grid-class" 
      />
    );
    
    expect(container.firstChild).toHaveClass('custom-grid-class');
  });

  it('renders with proper grid classes', () => {
    const { container } = render(<PropertyGrid properties={mockProperties} />);
    
    const gridContainer = container.querySelector('.grid');
    expect(gridContainer).toHaveClass('grid-cols-1', 'md:grid-cols-2', 'lg:grid-cols-3', 'gap-6');
  });

  it('handles empty properties array gracefully', () => {
    render(<PropertyGrid properties={[]} />);
    
    expect(screen.getByText('No properties found')).toBeInTheDocument();
  });

  it('renders correct number of properties', () => {
    const manyProperties = Array.from({ length: 12 }, (_, i) => ({
      ...mockProperties[0],
      id: `property-${i}`,
      title: `Property ${i}`,
    }));
    
    render(<PropertyGrid properties={manyProperties} />);
    
    // Should render all 12 properties
    for (let i = 0; i < 12; i++) {
      expect(screen.getByTestId(`property-card-property-${i}`)).toBeInTheDocument();
    }
  });

  it('shows loading text in load more button when loading', () => {
    const mockOnLoadMore = vi.fn();
    
    render(
      <PropertyGrid 
        properties={mockProperties} 
        loading={true}
        hasMore={true} 
        onLoadMore={mockOnLoadMore} 
      />
    );
    
    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });
});