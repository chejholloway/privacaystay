import { render, screen, fireEvent } from '@testing-library/react';
import { renderHook } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { ViewProvider, useViewContext, useView } from '@/contexts/view-context';
import { ReactNode } from 'react';

// Mock the useViewPreference hook
vi.mock('@/hooks/use-view-preference', () => ({
  useViewPreference: vi.fn(),
}));

import { useViewPreference } from '@/hooks/use-view-preference';

const mockUseViewPreference = vi.mocked(useViewPreference);

// Test component that uses the view context
function TestComponent() {
  const { currentView, setViewPreference, isLoaded } = useViewContext();
  
  return (
    <div>
      <div data-testid="current-view">{currentView}</div>
      <div data-testid="is-loaded">{isLoaded.toString()}</div>
      <button onClick={() => setViewPreference('list')}>Switch to List</button>
      <button onClick={() => setViewPreference('grid')}>Switch to Grid</button>
    </div>
  );
}

describe('ViewContext', () => {
  const mockSetViewPreference = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mockUseViewPreference.mockReturnValue({
      currentView: 'grid',
      setViewPreference: mockSetViewPreference,
      isLoaded: true,
    });
  });

  describe('ViewProvider', () => {
    it('provides view context to children', () => {
      render(
        <ViewProvider>
          <TestComponent />
        </ViewProvider>
      );
      
      expect(screen.getByTestId('current-view')).toHaveTextContent('grid');
      expect(screen.getByTestId('is-loaded')).toHaveTextContent('true');
    });

    it('passes default view to useViewPreference hook', () => {
      render(
        <ViewProvider defaultView="list">
          <TestComponent />
        </ViewProvider>
      );
      
      expect(mockUseViewPreference).toHaveBeenCalledWith('list');
    });

    it('uses grid as default when no defaultView provided', () => {
      render(
        <ViewProvider>
          <TestComponent />
        </ViewProvider>
      );
      
      expect(mockUseViewPreference).toHaveBeenCalledWith('grid');
    });

    it('allows children to call setViewPreference', () => {
      render(
        <ViewProvider>
          <TestComponent />
        </ViewProvider>
      );
      
      const listButton = screen.getByText('Switch to List');
      fireEvent.click(listButton);
      
      expect(mockSetViewPreference).toHaveBeenCalledWith('list');
    });

    it('updates context when view preference changes', () => {
      mockUseViewPreference.mockReturnValue({
        currentView: 'list',
        setViewPreference: mockSetViewPreference,
        isLoaded: true,
      });

      render(
        <ViewProvider>
          <TestComponent />
        </ViewProvider>
      );
      
      expect(screen.getByTestId('current-view')).toHaveTextContent('list');
    });

    it('reflects loading state from hook', () => {
      mockUseViewPreference.mockReturnValue({
        currentView: 'grid',
        setViewPreference: mockSetViewPreference,
        isLoaded: false,
      });

      render(
        <ViewProvider>
          <TestComponent />
        </ViewProvider>
      );
      
      expect(screen.getByTestId('is-loaded')).toHaveTextContent('false');
    });
  });

  describe('useViewContext', () => {
    it('throws error when used outside provider', () => {
      // Mock console.error to avoid test output noise
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      
      expect(() => {
        renderHook(() => useViewContext());
      }).toThrow('useViewContext must be used within a ViewProvider');
      
      consoleSpy.mockRestore();
    });

    it('returns context value when used within provider', () => {
      const wrapper = ({ children }: { children: ReactNode }) => (
        <ViewProvider>{children}</ViewProvider>
      );

      const { result } = renderHook(() => useViewContext(), { wrapper });
      
      expect(result.current.currentView).toBe('grid');
      expect(result.current.setViewPreference).toBe(mockSetViewPreference);
      expect(result.current.isLoaded).toBe(true);
    });
  });

  describe('useView', () => {
    it('uses context when available', () => {
      const wrapper = ({ children }: { children: ReactNode }) => (
        <ViewProvider>{children}</ViewProvider>
      );

      const { result } = renderHook(() => useView(), { wrapper });
      
      expect(result.current.currentView).toBe('grid');
      expect(result.current.setViewPreference).toBe(mockSetViewPreference);
      expect(result.current.isLoaded).toBe(true);
    });

    it('falls back to standalone hook when no provider', () => {
      const fallbackMockSetViewPreference = vi.fn();
      
      // Clear previous mocks and set up new ones
      mockUseViewPreference.mockClear();
      mockUseViewPreference.mockReturnValue({
        currentView: 'list',
        setViewPreference: fallbackMockSetViewPreference,
        isLoaded: true,
      });

      const { result } = renderHook(() => useView('list'));
      
      expect(result.current.currentView).toBe('list');
      expect(result.current.setViewPreference).toBe(fallbackMockSetViewPreference);
      expect(result.current.isLoaded).toBe(true);
    });

    it('passes default view to fallback hook', () => {
      // Clear previous mock calls
      mockUseViewPreference.mockClear();
      
      renderHook(() => useView('list'));
      
      // Should be called twice - once for context (which fails), once for fallback
      expect(mockUseViewPreference).toHaveBeenCalledWith('list');
    });

    it('uses grid as default when no default provided to useView', () => {
      mockUseViewPreference.mockClear();
      
      renderHook(() => useView());
      
      expect(mockUseViewPreference).toHaveBeenCalledWith('grid');
    });
  });

  describe('Context Integration', () => {
    it('maintains state consistency across multiple consumers', () => {
      function MultipleConsumers() {
        const context1 = useViewContext();
        const context2 = useViewContext();
        
        return (
          <div>
            <div data-testid="view1">{context1.currentView}</div>
            <div data-testid="view2">{context2.currentView}</div>
            <button onClick={() => context1.setViewPreference('list')}>
              Change View
            </button>
          </div>
        );
      }

      render(
        <ViewProvider>
          <MultipleConsumers />
        </ViewProvider>
      );
      
      expect(screen.getByTestId('view1')).toHaveTextContent('grid');
      expect(screen.getByTestId('view2')).toHaveTextContent('grid');
      
      const changeButton = screen.getByText('Change View');
      fireEvent.click(changeButton);
      
      expect(mockSetViewPreference).toHaveBeenCalledWith('list');
    });

    it('provides stable references across re-renders', () => {
      let capturedSetViewPreference: any;
      
      function CaptureRef() {
        const { setViewPreference } = useViewContext();
        capturedSetViewPreference = setViewPreference;
        return null;
      }

      const { rerender } = render(
        <ViewProvider>
          <CaptureRef />
        </ViewProvider>
      );
      
      const firstRef = capturedSetViewPreference;
      
      rerender(
        <ViewProvider>
          <CaptureRef />
        </ViewProvider>
      );
      
      expect(capturedSetViewPreference).toBe(firstRef);
    });
  });
});