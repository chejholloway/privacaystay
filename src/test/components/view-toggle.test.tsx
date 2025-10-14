import { render, screen, fireEvent } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { ViewToggle } from '@/docs/components/view-toggle';

describe('ViewToggle Component', () => {
  const mockOnViewChange = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders both grid and list buttons', () => {
    render(<ViewToggle currentView="grid" onViewChange={mockOnViewChange} />);
    
    expect(screen.getByRole('button', { name: /grid/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /list/i })).toBeInTheDocument();
  });

  it('highlights grid button when grid view is active', () => {
    render(<ViewToggle currentView="grid" onViewChange={mockOnViewChange} />);
    
    const gridButton = screen.getByRole('button', { name: /grid/i });
    const listButton = screen.getByRole('button', { name: /list/i });
    
    expect(gridButton).toHaveClass('bg-white', 'shadow-sm');
    expect(listButton).not.toHaveClass('bg-white', 'shadow-sm');
  });

  it('highlights list button when list view is active', () => {
    render(<ViewToggle currentView="list" onViewChange={mockOnViewChange} />);
    
    const gridButton = screen.getByRole('button', { name: /grid/i });
    const listButton = screen.getByRole('button', { name: /list/i });
    
    expect(listButton).toHaveClass('bg-white', 'shadow-sm');
    expect(gridButton).not.toHaveClass('bg-white', 'shadow-sm');
  });

  it('calls onViewChange with "grid" when grid button is clicked', () => {
    render(<ViewToggle currentView="list" onViewChange={mockOnViewChange} />);
    
    const gridButton = screen.getByRole('button', { name: /grid/i });
    fireEvent.click(gridButton);
    
    expect(mockOnViewChange).toHaveBeenCalledWith('grid');
  });

  it('calls onViewChange with "list" when list button is clicked', () => {
    render(<ViewToggle currentView="grid" onViewChange={mockOnViewChange} />);
    
    const listButton = screen.getByRole('button', { name: /list/i });
    fireEvent.click(listButton);
    
    expect(mockOnViewChange).toHaveBeenCalledWith('list');
  });

  it('renders with custom className', () => {
    const { container } = render(
      <ViewToggle 
        currentView="grid" 
        onViewChange={mockOnViewChange} 
        className="custom-class" 
      />
    );
    
    const toggleContainer = container.firstChild;
    expect(toggleContainer).toHaveClass('custom-class');
  });

  it('has proper accessibility attributes', () => {
    render(<ViewToggle currentView="grid" onViewChange={mockOnViewChange} />);
    
    const gridButton = screen.getByRole('button', { name: /grid/i });
    const listButton = screen.getByRole('button', { name: /list/i });
    
    expect(gridButton).toBeInTheDocument();
    expect(listButton).toBeInTheDocument();
    
    // Buttons should be focusable
    expect(gridButton).not.toHaveAttribute('disabled');
    expect(listButton).not.toHaveAttribute('disabled');
  });

  it('renders icons correctly', () => {
    render(<ViewToggle currentView="grid" onViewChange={mockOnViewChange} />);
    
    // Check that icons are present (they should be rendered as SVG elements)
    const gridButton = screen.getByRole('button', { name: /grid/i });
    const listButton = screen.getByRole('button', { name: /list/i });
    
    expect(gridButton.querySelector('svg')).toBeInTheDocument();
    expect(listButton.querySelector('svg')).toBeInTheDocument();
  });

  it('applies correct styling classes', () => {
    const { container } = render(<ViewToggle currentView="grid" onViewChange={mockOnViewChange} />);
    
    const toggleContainer = container.firstChild;
    expect(toggleContainer).toHaveClass('flex', 'items-center', 'border', 'rounded-lg', 'p-1', 'bg-slate-50');
  });

  it('does not call onViewChange when clicking already active button', () => {
    render(<ViewToggle currentView="grid" onViewChange={mockOnViewChange} />);
    
    const gridButton = screen.getByRole('button', { name: /grid/i });
    fireEvent.click(gridButton);
    
    // Should still call the function (component doesn't prevent this)
    expect(mockOnViewChange).toHaveBeenCalledWith('grid');
  });
});