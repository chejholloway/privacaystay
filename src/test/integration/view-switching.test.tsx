import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { ViewProvider, useViewContext } from '@/contexts/view-context';
import { ViewToggle } from '@/docs/components/view-toggle';
import { PropertyGrid } from '@/docs/components/property-grid';
import { PropertyList } from '@/docs/components/property-list';
import { Property } from '@/types';

// Mock sessionStorage
const mockSessionStorage = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};

Object.defineProperty(window, 'sessionStorage', {
  value: mockSessionStorage,
});

// Mock the property card components
vi.mock('@/components/property-card-grid', () => ({
  PropertyCardGrid: ({ property }: { property: Property }) => (
    <div data-testid={`grid-card-${property.id}`}>{property.title}</div>
  ),
}));

vi.mock('@/components/property-card-list', () => ({
  PropertyCardList: ({ property }: { property: Property }) => (
    <div data-testid={`list-card-${property.id}`}>{property.title}</div>
  ),
}));

const mockProperties: Property[] = [
  {
    id: '1',
    host_id: 'host1',
    title: 'Beach House',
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
];

// Test component that uses the view context
function TestViewComponent() {
  const { currentView, setViewPreference } = useViewContext();
  
  return (
    <div>
      <ViewToggle currentView={currentView} onViewChange={setViewPreference} />
      {currentView === 'grid' ? (
        <PropertyGrid properties={mockProperties} />
      ) : (
        <PropertyList properties={mockProperties} />
      )}
    </div>
  );
}

describe('View Switching Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSessionStorage.getItem.mockReturnValue(null);
  });

  it('switches from grid to list view', async () => {
    render(
      <ViewProvider defaultView="grid">
        <TestViewComponent />
      </ViewProvider>
    );
    
    // Initially should show grid view
    expect(screen.getByTestId('grid-card-1')).toBeInTheDocument();
    expect(screen.queryByTestId('list-card-1')).not.toBeInTheDocument();
    
    // Click list button
    const listButton = screen.getByRole('button', { name: /list/i });
    fireEvent.click(listButton);
    
    // Should now show list view
    await waitFor(() => {
      expect(screen.queryByTestId('grid-card-1')).not.toBeInTheDocument();
      expect(screen.getByTestId('list-card-1')).toBeInTheDocument();
    });
  });

  it('switches from list to grid view', async () => {
    render(
      <ViewProvider defaultView="list">
        <TestViewComponent />
      </ViewProvider>
    );
    
    // Initially should show list view
    expect(screen.getByTestId('list-card-1')).toBeInTheDocument();
    expect(screen.queryByTestId('grid-card-1')).not.toBeInTheDocument();
    
    // Click grid button
    const gridButton = screen.getByRole('button', { name: /grid/i });
    fireEvent.click(gridButton);
    
    // Should now show grid view
    await waitFor(() => {
      expect(screen.queryByTestId('list-card-1')).not.toBeInTheDocument();
      expect(screen.getByTestId('grid-card-1')).toBeInTheDocument();
    });
  });

  it('persists view preference to session storage', async () => {
    render(
      <ViewProvider defaultView="grid">
        <TestViewComponent />
      </ViewProvider>
    );
    
    // Switch to list view
    const listButton = screen.getByRole('button', { name: /list/i });
    fireEvent.click(listButton);
    
    // Should save to session storage
    await waitFor(() => {
      expect(mockSessionStorage.setItem).toHaveBeenCalledWith('property-view-preference', 'list');
    });
  });

  it('loads view preference from session storage', () => {
    mockSessionStorage.getItem.mockReturnValue('list');
    
    render(
      <ViewProvider defaultView="grid">
        <TestViewComponent />
      </ViewProvider>
    );
    
    // Should load list view from session storage
    expect(screen.getByTestId('list-card-1')).toBeInTheDocument();
    expect(screen.queryByTestId('grid-card-1')).not.toBeInTheDocument();
  });

  it('falls back to default view when session storage fails', () => {
    mockSessionStorage.getItem.mockImplementation(() => {
      throw new Error('Session storage error');
    });
    
    render(
      <ViewProvider defaultView="grid">
        <TestViewComponent />
      </ViewProvider>
    );
    
    // Should use default view
    expect(screen.getByTestId('grid-card-1')).toBeInTheDocument();
    expect(screen.queryByTestId('list-card-1')).not.toBeInTheDocument();
  });

  it('handles session storage save errors gracefully', async () => {
    mockSessionStorage.setItem.mockImplementation(() => {
      throw new Error('Session storage save error');
    });
    
    render(
      <ViewProvider defaultView="grid">
        <TestViewComponent />
      </ViewProvider>
    );
    
    // Switch to list view (should still work despite storage error)
    const listButton = screen.getByRole('button', { name: /list/i });
    fireEvent.click(listButton);
    
    await waitFor(() => {
      expect(screen.getByTestId('list-card-1')).toBeInTheDocument();
      expect(screen.queryByTestId('grid-card-1')).not.toBeInTheDocument();
    });
  });

  it('updates toggle button states when view changes', async () => {
    render(
      <ViewProvider defaultView="grid">
        <TestViewComponent />
      </ViewProvider>
    );
    
    const gridButton = screen.getByRole('button', { name: /grid/i });
    const listButton = screen.getByRole('button', { name: /list/i });
    
    // Initially grid should be active
    expect(gridButton).toHaveClass('bg-white', 'shadow-sm');
    expect(listButton).not.toHaveClass('bg-white', 'shadow-sm');
    
    // Switch to list
    fireEvent.click(listButton);
    
    await waitFor(() => {
      expect(listButton).toHaveClass('bg-white', 'shadow-sm');
      expect(gridButton).not.toHaveClass('bg-white', 'shadow-sm');
    });
  });

  it('maintains view state across multiple toggles', async () => {
    render(
      <ViewProvider defaultView="grid">
        <TestViewComponent />
      </ViewProvider>
    );
    
    const gridButton = screen.getByRole('button', { name: /grid/i });
    const listButton = screen.getByRole('button', { name: /list/i });
    
    // Start with grid
    expect(screen.getByTestId('grid-card-1')).toBeInTheDocument();
    
    // Switch to list
    fireEvent.click(listButton);
    await waitFor(() => {
      expect(screen.getByTestId('list-card-1')).toBeInTheDocument();
    });
    
    // Switch back to grid
    fireEvent.click(gridButton);
    await waitFor(() => {
      expect(screen.getByTestId('grid-card-1')).toBeInTheDocument();
    });
    
    // Switch to list again
    fireEvent.click(listButton);
    await waitFor(() => {
      expect(screen.getByTestId('list-card-1')).toBeInTheDocument();
    });
  });

  it('works with different default views', () => {
    // Test with list default
    const { unmount } = render(
      <ViewProvider defaultView="list">
        <TestViewComponent />
      </ViewProvider>
    );
    
    // Should start with list view
    expect(screen.getByTestId('list-card-1')).toBeInTheDocument();
    
    unmount();
    
    // Test with grid default
    render(
      <ViewProvider defaultView="grid">
        <TestViewComponent />
      </ViewProvider>
    );
    
    // Should start with grid view
    expect(screen.getByTestId('grid-card-1')).toBeInTheDocument();
  });
});