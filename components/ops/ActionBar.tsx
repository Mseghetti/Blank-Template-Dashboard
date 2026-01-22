'use client';

import { ReactNode } from 'react';

interface ActionBarProps {
  children: ReactNode;
  className?: string;
}

/**
 * Horizontal bar for filters, date pickers, and action buttons.
 * Wraps responsively on smaller screens.
 */
export function ActionBar({ children, className = '' }: ActionBarProps) {
  return (
    <div
      className={`
        flex flex-wrap items-center gap-3 p-4
        bg-white/60 backdrop-blur-sm border border-slate-200/60 rounded-xl
        mb-6 ${className}
      `}
    >
      {children}
    </div>
  );
}

interface ActionBarGroupProps {
  children: ReactNode;
  className?: string;
}

/**
 * Group related controls within the action bar
 */
export function ActionBarGroup({ children, className = '' }: ActionBarGroupProps) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {children}
    </div>
  );
}

interface ActionBarDividerProps {
  className?: string;
}

/**
 * Visual divider between action bar groups
 */
export function ActionBarDivider({ className = '' }: ActionBarDividerProps) {
  return (
    <div className={`hidden sm:block w-px h-8 bg-slate-200 ${className}`} />
  );
}

