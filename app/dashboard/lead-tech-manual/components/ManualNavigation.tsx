'use client';

import {
  Home,
  Heart,
  User,
  Target,
  Clock,
  Shirt,
  Users,
  DollarSign,
  MessageSquare,
  Truck,
  Car,
  Shield,
  ClipboardList,
  AlertTriangle,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'hero', label: 'Overview', icon: Home },
  { id: 'values', label: 'Core Values', icon: Heart },
  { id: 'role', label: 'Role Snapshot', icon: User },
  { id: 'kpis', label: 'KPIs & Standards', icon: Target },
  { id: 'workflow', label: 'Daily Workflow', icon: Clock },
  { id: 'dress-code', label: 'Dress Code', icon: Shirt },
  { id: 'playbook', label: 'Client Playbook', icon: Users },
  { id: 'sales', label: 'Sales & Quoting', icon: DollarSign },
  { id: 'objections', label: 'Objections', icon: MessageSquare },
  { id: 'disposal', label: 'Disposal Guide', icon: Truck },
  { id: 'vehicle', label: 'Vehicle Ops', icon: Car },
  { id: 'policies', label: 'Policies', icon: Shield },
  { id: 'procedures', label: 'Procedures', icon: ClipboardList },
  { id: 'emergencies', label: 'Emergencies', icon: AlertTriangle },
];

interface ManualNavigationProps {
  activeSection: string;
}

export function ManualNavigation({ activeSection }: ManualNavigationProps) {
  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      const offset = 100;
      const elementPosition = element.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - offset;
      window.scrollTo({ top: offsetPosition, behavior: 'smooth' });
    }
  };

  return (
    <nav className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
      <h3 className="font-semibold text-slate-900 mb-3 px-2">Manual Sections</h3>
      <div className="space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              onClick={() => scrollToSection(item.id)}
              className={`
                w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium
                transition-all duration-150
                ${isActive
                  ? 'bg-emerald-50 text-emerald-700 border-l-2 border-emerald-500'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }
              `}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-600' : 'text-slate-400'}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

