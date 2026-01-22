'use client';

import { ReactNode } from 'react';

interface DataCardProps {
  title?: string;
  subtitle?: string;
  headerAction?: ReactNode;
  children: ReactNode;
  className?: string;
  noPadding?: boolean;
}

/**
 * Container card for data tables, lists, and content sections.
 * Provides consistent styling with optional header.
 */
export function DataCard({
  title,
  subtitle,
  headerAction,
  children,
  className = '',
  noPadding = false,
}: DataCardProps) {
  return (
    <div
      className={`
        bg-white border border-slate-200 rounded-xl shadow-sm
        overflow-hidden ${className}
      `}
    >
      {(title || headerAction) && (
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div>
            {title && (
              <h3 className="text-base font-semibold text-slate-900">{title}</h3>
            )}
            {subtitle && (
              <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
            )}
          </div>
          {headerAction}
        </div>
      )}
      <div className={noPadding ? '' : 'p-5'}>{children}</div>
    </div>
  );
}

