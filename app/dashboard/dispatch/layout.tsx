'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { PhoneCall, Calendar, BookOpen, FileText } from 'lucide-react';

const dispatchNav = [
  { href: '/dashboard/dispatch', label: 'Overview', exact: true },
  { href: '/dashboard/dispatch/calls', label: 'Call Log', icon: PhoneCall },
  { href: '/dashboard/dispatch/followups', label: 'Follow-ups', icon: Calendar },
  { href: '/dashboard/dispatch/playbook', label: 'Playbook', icon: BookOpen },
  { href: '/dashboard/dispatch/guides', label: 'Guides', icon: FileText },
];

export default function DispatchLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const isActive = (href: string, exact?: boolean) => {
    if (exact) return pathname === href;
    return pathname.startsWith(href) && href !== '/dashboard/dispatch';
  };

  // Don't show sub-nav on playbook (it has its own sidebar)
  const hideSubNav = pathname.startsWith('/dashboard/dispatch/playbook');

  return (
    <div className="space-y-4">
      {/* Sub-navigation */}
      {!hideSubNav && (
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
          {dispatchNav.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`
                  flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all
                  ${active 
                    ? 'bg-white text-slate-900 shadow-sm' 
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                  }
                `}
              >
                {Icon && <Icon className="w-4 h-4" />}
                {item.label}
              </Link>
            );
          })}
        </div>
      )}

      {/* Page content */}
      {children}
    </div>
  );
}

