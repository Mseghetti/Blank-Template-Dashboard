'use client';

import { ReactNode } from 'react';
import { LucideIcon } from 'lucide-react';

interface SummaryCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: LucideIcon;
  trend?: {
    value: number;
    label?: string;
    isPositive?: boolean;
  };
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'info';
  className?: string;
}

const variantStyles = {
  default: {
    card: 'bg-white border-slate-200',
    icon: 'bg-slate-100 text-slate-600',
    accent: 'from-slate-400 to-slate-500',
  },
  primary: {
    card: 'bg-gradient-to-br from-emerald-50 to-white border-emerald-200',
    icon: 'bg-emerald-100 text-emerald-600',
    accent: 'from-emerald-500 to-teal-500',
  },
  success: {
    card: 'bg-white border-emerald-200',
    icon: 'bg-emerald-100 text-emerald-600',
    accent: 'from-emerald-500 to-emerald-600',
  },
  warning: {
    card: 'bg-white border-amber-200',
    icon: 'bg-amber-100 text-amber-600',
    accent: 'from-amber-400 to-amber-500',
  },
  info: {
    card: 'bg-white border-blue-200',
    icon: 'bg-blue-100 text-blue-600',
    accent: 'from-blue-400 to-blue-500',
  },
};

/**
 * Summary/KPI card with consistent styling across all pages.
 * Features a left accent bar, icon, and optional trend indicator.
 */
export function SummaryCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  variant = 'default',
  className = '',
}: SummaryCardProps) {
  const styles = variantStyles[variant];

  return (
    <div
      className={`
        relative overflow-hidden rounded-xl border shadow-sm
        hover:shadow-md transition-all duration-200
        ${styles.card} ${className}
      `}
    >
      {/* Left accent bar */}
      <div className={`absolute top-0 left-0 w-1 h-full bg-gradient-to-b ${styles.accent}`} />
      
      <div className="p-5 pl-6">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
              {title}
            </p>
            <p className="text-2xl font-bold text-slate-900 tracking-tight">
              {value}
            </p>
            {subtitle && (
              <p className="text-xs text-slate-500 mt-1">{subtitle}</p>
            )}
            {trend && (
              <div className="flex items-center gap-1 mt-2">
                <span
                  className={`text-xs font-medium ${
                    trend.isPositive ? 'text-emerald-600' : 'text-red-600'
                  }`}
                >
                  {trend.isPositive ? '↑' : '↓'} {Math.abs(trend.value)}%
                </span>
                {trend.label && (
                  <span className="text-xs text-slate-400">{trend.label}</span>
                )}
              </div>
            )}
          </div>
          
          {Icon && (
            <div className={`p-2.5 rounded-lg ${styles.icon}`}>
              <Icon className="w-5 h-5" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

