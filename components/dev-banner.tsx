'use client';

import { useState } from 'react';
import { X, Info } from 'lucide-react';

export function DevBanner() {
  const [isVisible, setIsVisible] = useState(true);

  if (!isVisible) return null;

  return (
    <div className="bg-blue-50 border-b border-blue-200 p-3">
      <div className="container mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2 text-blue-800">
          <Info className="h-4 w-4" />
          <div className="text-sm">
            <strong>Development Mode:</strong> Use these test accounts - 
            <span className="ml-2 font-mono">admin@privatestays.com</span> / 
            <span className="font-mono">host@privatestays.com</span> / 
            <span className="font-mono">guest@privatestays.com</span> 
            <span className="ml-2">Password: <span className="font-mono">demo123</span></span>
          </div>
        </div>
        <button
          onClick={() => setIsVisible(false)}
          className="text-blue-600 hover:text-blue-800"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}