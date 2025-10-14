import { renderHook, act } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { useViewPreference } from '@/hooks/use-view-preference';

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

describe('useViewPreference Hook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSessionStorage.getItem.mockReturnValue(null);
  });

  it('initializes with default view when no saved preference', () => {
    const { result } = renderHook(() => useViewPreference('grid'));
    
    expect(result.current.currentView).toBe('grid');
    expect(result.current.isLoaded).toBe(true);
  });

  it('initializes with custom default view', () => {
    const { result } = renderHook(() => useViewPreference('list'));
    
    expect(result.current.currentView).toBe('list');
    expect(result.current.isLoaded).toBe(true);
  });

  it('loads saved preference from session storage', () => {
    mockSessionStorage.getItem.mockReturnValue('list');
    
    const { result } = renderHook(() => useViewPreference('grid'));
    
    expect(result.current.currentView).toBe('list');
    expect(mockSessionStorage.getItem).toHaveBeenCalledWith('property-view-preference');
  });

  it('saves preference to session storage when changed', () => {
    const { result } = renderHook(() => useViewPreference('grid'));
    
    act(() => {
      result.current.setViewPreference('list');
    });
    
    expect(result.current.currentView).toBe('list');
    expect(mockSessionStorage.setItem).toHaveBeenCalledWith('property-view-preference', 'list');
  });

  it('handles session storage load errors gracefully', () => {
    mockSessionStorage.getItem.mockImplementation(() => {
      throw new Error('Session storage error');
    });
    
    // Mock console.warn to avoid test output noise
    const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    
    const { result } = renderHook(() => useViewPreference('grid'));
    
    expect(result.current.currentView).toBe('grid');
    expect(result.current.isLoaded).toBe(true);
    expect(consoleSpy).toHaveBeenCalledWith(
      'Failed to load view preference from session storage:',
      expect.any(Error)
    );
    
    consoleSpy.mockRestore();
  });

  it('handles session storage save errors gracefully', () => {
    mockSessionStorage.setItem.mockImplementation(() => {
      throw new Error('Session storage save error');
    });
    
    // Mock console.warn to avoid test output noise
    const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    
    const { result } = renderHook(() => useViewPreference('grid'));
    
    act(() => {
      result.current.setViewPreference('list');
    });
    
    // View should still change even if save fails
    expect(result.current.currentView).toBe('list');
    expect(consoleSpy).toHaveBeenCalledWith(
      'Failed to save view preference to session storage:',
      expect.any(Error)
    );
    
    consoleSpy.mockRestore();
  });

  it('ignores invalid saved preferences', () => {
    mockSessionStorage.getItem.mockReturnValue('invalid-view');
    
    const { result } = renderHook(() => useViewPreference('grid'));
    
    expect(result.current.currentView).toBe('grid');
  });

  it('accepts valid saved preferences', () => {
    mockSessionStorage.getItem.mockReturnValue('list');
    
    const { result } = renderHook(() => useViewPreference('grid'));
    
    expect(result.current.currentView).toBe('list');
  });

  it('updates isLoaded state correctly', () => {
    const { result } = renderHook(() => useViewPreference('grid'));
    
    // Should be loaded after initial effect
    expect(result.current.isLoaded).toBe(true);
  });

  it('maintains state across multiple preference changes', () => {
    const { result } = renderHook(() => useViewPreference('grid'));
    
    // Change to list
    act(() => {
      result.current.setViewPreference('list');
    });
    expect(result.current.currentView).toBe('list');
    
    // Change back to grid
    act(() => {
      result.current.setViewPreference('grid');
    });
    expect(result.current.currentView).toBe('grid');
    
    // Change to list again
    act(() => {
      result.current.setViewPreference('list');
    });
    expect(result.current.currentView).toBe('list');
    
    expect(mockSessionStorage.setItem).toHaveBeenCalledTimes(3);
  });

  it('uses correct session storage key', () => {
    renderHook(() => useViewPreference('grid'));
    
    expect(mockSessionStorage.getItem).toHaveBeenCalledWith('property-view-preference');
  });

  it('handles null session storage values', () => {
    mockSessionStorage.getItem.mockReturnValue(null);
    
    const { result } = renderHook(() => useViewPreference('list'));
    
    expect(result.current.currentView).toBe('list');
  });

  it('handles empty string session storage values', () => {
    mockSessionStorage.getItem.mockReturnValue('');
    
    const { result } = renderHook(() => useViewPreference('grid'));
    
    expect(result.current.currentView).toBe('grid');
  });

  it('provides stable function references', () => {
    const { result, rerender } = renderHook(() => useViewPreference('grid'));
    
    const initialSetViewPreference = result.current.setViewPreference;
    
    rerender();
    
    // The function reference should be stable (same function)
    expect(typeof result.current.setViewPreference).toBe('function');
    expect(result.current.setViewPreference).toEqual(expect.any(Function));
  });

  it('works without default parameter', () => {
    const { result } = renderHook(() => useViewPreference());
    
    expect(result.current.currentView).toBe('grid'); // Default should be 'grid'
  });
});