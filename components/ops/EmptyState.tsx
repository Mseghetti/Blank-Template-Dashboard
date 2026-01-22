'use client';

import { ReactNode } from 'react';
import { LucideIcon, FileQuestion } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
    loading?: boolean;
  };
  className?: string;
}

/**
 * Empty state component for tables and lists.
 * Shows a helpful message with optional action button.
 */
export function EmptyState({
  icon: Icon = FileQuestion,
  title,
  description,
  action,
  className = '',
}: EmptyStateProps) {
  return (
    <div className={`flex flex-col items-center justify-center py-16 px-6 text-center ${className}`}>
      <div className="w-16 h-16 mb-5 rounded-2xl bg-slate-100 flex items-center justify-center">
        <Icon className="w-8 h-8 text-slate-400" />
      </div>
      <h3 className="text-lg font-semibold text-slate-700 mb-2">{title}</h3>
      <p className="text-sm text-slate-500 max-w-sm mb-6">{description}</p>
      {action && (
        <Button
          onClick={action.onClick}
          disabled={action.loading}
          className="bg-emerald-600 hover:bg-emerald-700 text-white"
        >
          {action.loading ? 'Loading...' : action.label}
        </Button>
      )}
    </div>
  );
}

