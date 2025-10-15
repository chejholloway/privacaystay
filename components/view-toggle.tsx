'use client';

import { Button } from '@/components/ui/button';
import { Grid3X3, List } from 'lucide-react';
import { cn } from '@/lib/utils';

export type ViewType = 'grid' | 'list';

interface ViewToggleProps {
  currentView: ViewType;
  onViewChange: (view: ViewType) => void;
  className?: string;
}

export function ViewToggle({ currentView, onViewChange, className }: ViewToggleProps) {
  return (
    <div className={cn("flex items-center border rounded-lg p-1 bg-slate-50", className)}>
      <Button
        variant={currentView === 'grid' ? 'default' : 'ghost'}
        size="sm"
        onClick={() => onViewChange('grid')}
        className={cn(
          "h-8 px-3 transition-all",
          currentView === 'grid' 
            ? "bg-white shadow-sm" 
            : "hover:bg-slate-100"
        )}
      >
        <Grid3X3 className="h-4 w-4 mr-2" />
        Grid
      </Button>
      <Button
        variant={currentView === 'list' ? 'default' : 'ghost'}
        size="sm"
        onClick={() => onViewChange('list')}
        className={cn(
          "h-8 px-3 transition-all",
          currentView === 'list' 
            ? "bg-white shadow-sm" 
            : "hover:bg-slate-100"
        )}
      >
        <List className="h-4 w-4 mr-2" />
        List
      </Button>
    </div>
  );
}