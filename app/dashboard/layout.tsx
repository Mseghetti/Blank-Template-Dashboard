'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { VERSION_INFO } from '@/lib/version';
import { CONFIG } from '@/lib/config';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { useFollowUpNotifications } from '@/hooks/useFollowUpNotifications';
import {
  LayoutDashboard,
  BarChart3,
  TrendingUp,
  Users,
  CalendarDays,
  Calendar,
  Phone,
  PhoneCall,
  DollarSign,
  CreditCard,
  GraduationCap,
  Upload,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronRight,
  ChevronDown,
  User,
  Bell,
  HelpCircle,
  Shield,
  Truck,
  BookOpen,
  ClipboardList,
  ClipboardCheck,
} from 'lucide-react';

/**
 * Navigation item component with active state styling
 */
function NavItem({
  href,
  label,
  icon: Icon,
  isActive,
  onClick,
}: {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  isActive: boolean;
  onClick?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={`
        flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium
        transition-all duration-150 group
        ${isActive
          ? 'bg-emerald-50 text-emerald-700 border-l-2 border-emerald-500 -ml-[2px] pl-[14px]'
          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
        }
      `}
    >
      <Icon className={`w-5 h-5 ${isActive ? 'text-emerald-600' : 'text-slate-400 group-hover:text-slate-600'}`} />
      <span>{label}</span>
      {isActive && <ChevronRight className="w-4 h-4 ml-auto text-emerald-400" />}
    </Link>
  );
}


/**
 * Get role badge color
 */
function getRoleBadgeColor(role: string) {
  switch (role) {
    case 'owner':
      return 'bg-purple-500/20 text-purple-300 border-purple-500/30';
    case 'admin':
      return 'bg-red-500/20 text-red-300 border-red-500/30';
    case 'manager':
      return 'bg-blue-500/20 text-blue-300 border-blue-500/30';
    case 'Truck Crew':
      return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30';
    default:
      return 'bg-slate-500/20 text-slate-300 border-slate-500/30';
  }
}

/**
 * Notification Bell Component
 */
function FollowUpNotificationBell() {
  const { notifications } = useFollowUpNotifications();

  if (!notifications || notifications.count === 0) {
    return (
      <button className="hidden sm:flex relative p-2.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors">
        <Bell className="w-5 h-5" />
      </button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="hidden sm:flex relative p-2.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors">
          <Bell className="w-5 h-5" />
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-red-500 rounded-full flex items-center justify-center text-white text-[10px] font-semibold leading-none">
            {notifications.count > 9 ? '9+' : notifications.count}
          </span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel className="flex items-center justify-between">
          <span>Follow-up Reminders</span>
          <Badge variant="destructive" className="text-xs">
            {notifications.count}
          </Badge>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/dashboard/dispatch/followups" className="cursor-pointer w-full">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4" />
              <div className="flex-1">
                <p className="text-sm font-medium">View Calendar</p>
                <p className="text-xs text-slate-500">
                  {notifications.count} follow-up{notifications.count > 1 ? 's' : ''} need attention
                </p>
              </div>
            </div>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/dashboard/dispatch/calls" className="cursor-pointer w-full">
            <div className="flex items-center gap-2">
              <PhoneCall className="h-4 w-4" />
              <span className="text-sm">Go to Call Log</span>
            </div>
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * Main dashboard content with navigation
 */
function DashboardContent({ children }: { children: React.ReactNode }) {
  const { signOut, profile } = useAuth();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const pathname = usePathname();

  const closeMobileNav = () => setMobileNavOpen(false);

  // Define which roles can see each nav item
  // admin/owner = full access, manager = most things, dispatch = scheduling/dispatch access
  // Truck Crew = My Performance, Daily Entry, Scenarios, Settings ONLY
  // field_service = daily entry & scenarios only
  const allNavItems = [
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'owner', 'manager', 'dispatch', 'dispatch_coordinator', 'field_service'] },
    { href: '/dashboard/kpi', label: 'KPIs', icon: BarChart3, roles: ['admin', 'owner', 'manager', 'dispatch', 'dispatch_coordinator'] },
    { href: '/dashboard/my-performance', label: 'My Performance', icon: TrendingUp, roles: ['admin', 'owner', 'manager', 'dispatch', 'dispatch_coordinator', 'field_service', 'Truck Crew'] },
    { href: '/dashboard/dispatch', label: 'Dispatch', icon: PhoneCall, roles: ['admin', 'owner', 'manager', 'dispatch', 'dispatch_coordinator'] },
    // OLD NAV - kept for easy revert if Hazel doesn't like the new structure
    // { href: '/dashboard/calls', label: 'Call Log', icon: PhoneCall, roles: ['admin', 'owner', 'manager', 'dispatch', 'dispatch_coordinator'] },
    // { href: '/dashboard/playbook', label: 'Playbook', icon: BookOpen, roles: ['admin', 'owner', 'manager', 'dispatch', 'dispatch_coordinator'] },
    // { href: '/dashboard/follow-ups', label: 'Follow-ups', icon: Calendar, roles: ['admin', 'owner', 'manager', 'dispatch', 'dispatch_coordinator'] },
    // END OLD NAV
    { href: '/dashboard/daily-entry', label: 'Daily Entry', icon: CalendarDays, roles: ['admin', 'owner', 'manager', 'dispatch', 'dispatch_coordinator', 'field_service', 'Truck Crew'] },
    { href: '/dashboard/audit', label: 'Audit', icon: ClipboardCheck, roles: ['admin', 'owner', 'manager', 'dispatch_coordinator'] },
    { href: '/dashboard/bookings', label: 'Bookings', icon: Phone, roles: ['admin', 'owner', 'manager', 'dispatch', 'dispatch_coordinator'] },
    { href: '/dashboard/commissions', label: 'Crew Pay', icon: DollarSign, roles: ['admin', 'owner', 'manager'] },
    { href: '/dashboard/bonuses', label: 'Bonuses', icon: TrendingUp, roles: ['admin', 'owner'] },
    { href: '/dashboard/team', label: 'Team', icon: Users, roles: ['admin', 'owner', 'manager'] },
    // { href: '/dashboard/billing', label: 'Billing', icon: CreditCard, roles: ['admin', 'owner'] }, // Temporarily hidden
    { href: '/dashboard/scenarios', label: 'Scenarios', icon: GraduationCap, roles: ['admin', 'owner', 'manager', 'dispatch', 'dispatch_coordinator', 'field_service', 'Truck Crew'] },
    { href: '/dashboard/lead-tech-manual', label: 'Lead Tech Manual', icon: ClipboardList, roles: ['admin', 'owner'] },
    { href: '/dashboard/settings', label: 'Settings', icon: Settings, roles: ['admin', 'owner', 'manager', 'dispatch', 'dispatch_coordinator', 'Truck Crew', 'field_service'] },
  ];

  // Filter nav items based on user role
  const userRole = profile?.role || 'Truck Crew';
  const navItems = allNavItems.filter(item => item.roles.includes(userRole));

  const isActive = (href: string) => {
    if (href === '/dashboard') return pathname === '/dashboard';
    return pathname.startsWith(href);
  };

  // Check if we're on the playbook page (hide main sidebar)
  const isPlaybookPage = pathname.startsWith('/dashboard/playbook') || pathname.startsWith('/dashboard/dispatch/playbook');

  // Get user initials for avatar
  const getInitials = (name: string | null | undefined) => {
    if (!name) return 'U';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name[0].toUpperCase();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-100 to-slate-50">
      {/* Top Header Bar */}
      <header className="sticky top-0 z-40 bg-slate-900 shadow-lg">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-14">
            {/* Logo & Brand */}
            <div className="flex items-center gap-4">
              <Link href="/dashboard" className="flex items-center hover:opacity-80 transition-opacity cursor-pointer">
                <Image
                  src="/images/logo-text.png?v=2"
                  alt={CONFIG.company.name}
                  width={140}
                  height={40}
                  className="h-8 w-auto object-contain"
                  priority
                />
              </Link>
              <div className="hidden md:block h-6 w-px bg-slate-700" />
              <span className="hidden md:block text-xs text-slate-400 font-medium tracking-wide">
                {CONFIG.app.name}
              </span>
            </div>

            {/* Right side - User menu */}
            <div className="flex items-center gap-4">
              {/* Notifications Bell */}
              <FollowUpNotificationBell />

              {/* User Dropdown Menu */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center gap-3 p-1.5 pr-3 rounded-lg hover:bg-slate-800 transition-colors group">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center text-white font-semibold text-sm shadow-lg shadow-emerald-500/20">
                      {getInitials(profile?.full_name)}
                    </div>
                    <div className="hidden sm:block text-left">
                      <p className="text-sm font-medium text-white leading-tight">
                        {profile?.full_name || 'User'}
                      </p>
                      <p className="text-[11px] text-slate-400 capitalize">
                        {profile?.role || 'Truck Crew'}
                      </p>
                    </div>
                    <ChevronDown className="hidden sm:block w-4 h-4 text-slate-400 group-hover:text-slate-300 transition-colors" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 mt-1">
                  {/* User Info Header */}
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">
                        {profile?.full_name || 'User'}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {profile?.email}
                      </p>
                      <Badge 
                        variant="outline" 
                        className={`w-fit mt-1.5 text-[10px] capitalize ${getRoleBadgeColor(profile?.role || '')}`}
                      >
                        <Shield className="w-3 h-3 mr-1" />
                        {profile?.role || 'Truck Crew'}
                      </Badge>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  
                  {/* Menu Items */}
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard/settings" className="cursor-pointer">
                      <User className="w-4 h-4 mr-2" />
                      My Profile
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard/settings" className="cursor-pointer">
                      <Settings className="w-4 h-4 mr-2" />
                      Settings
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem disabled className="cursor-not-allowed opacity-50">
                    <Bell className="w-4 h-4 mr-2" />
                    Notifications
                    <Badge variant="outline" className="ml-auto text-[10px]">Soon</Badge>
                  </DropdownMenuItem>
                  
                  <DropdownMenuSeparator />
                  
                  <DropdownMenuItem asChild>
                    <a 
                      href={`mailto:${CONFIG.company.supportEmail}`} 
                      className="cursor-pointer"
                    >
                      <HelpCircle className="w-4 h-4 mr-2" />
                      Help & Support
                    </a>
                  </DropdownMenuItem>
                  
                  <DropdownMenuSeparator />
                  
                  <DropdownMenuItem 
                    onClick={signOut}
                    className="cursor-pointer text-red-600 focus:text-red-600 focus:bg-red-50"
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              {/* Mobile menu button */}
              <button
                type="button"
                className="md:hidden inline-flex items-center justify-center p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                onClick={() => setMobileNavOpen((prev) => !prev)}
              >
                <Menu className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className={`${isPlaybookPage ? '' : 'max-w-[1600px]'} mx-auto flex`}>
        {/* Desktop Sidebar - Hidden on Playbook page */}
        {!isPlaybookPage && (
          <aside className="hidden md:flex w-60 shrink-0 flex-col min-h-[calc(100vh-56px)] border-r border-slate-200 bg-white/80 backdrop-blur-sm">
            <div className="flex-1 py-6 px-3 overflow-y-auto">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 px-3 mb-3">
                Navigation
              </p>
              <nav className="space-y-1">
                {navItems.map((item) => (
                  <NavItem
                    key={item.href}
                    href={item.href}
                    label={item.label}
                    icon={item.icon}
                    isActive={isActive(item.href)}
                  />
                ))}
              </nav>
            </div>

            {/* Sign out & Version at bottom */}
            <div className="border-t border-slate-200 p-3 space-y-2">
              <button
                onClick={signOut}
                className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:text-red-600 hover:bg-red-50 transition-colors"
              >
                <LogOut className="w-5 h-5" />
                <span>Sign Out</span>
              </button>
              <div className="px-3 py-2 text-center">
                <p className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">
                  {VERSION_INFO.name}
                </p>
                <p className="text-xs font-semibold text-emerald-600">
                  {VERSION_INFO.display}
                </p>
              </div>
            </div>
          </aside>
        )}

        {/* Mobile Nav Drawer */}
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 md:hidden">
            <div
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
              onClick={closeMobileNav}
            />
            <div className="fixed inset-y-0 left-0 w-72 max-w-full bg-white shadow-2xl flex flex-col">
              <div className="flex items-center justify-between px-4 py-4 border-b border-slate-200 bg-slate-900">
                <span className="text-sm font-bold text-white">{CONFIG.company.shortName}</span>
                <button
                  type="button"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                  onClick={closeMobileNav}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              {/* Mobile User Info */}
              <div className="px-4 py-4 bg-slate-50 border-b border-slate-200">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center text-white font-semibold">
                    {getInitials(profile?.full_name)}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {profile?.full_name || 'User'}
                    </p>
                    <p className="text-xs text-slate-500 capitalize">
                      {profile?.role || 'Truck Crew'}
                    </p>
                  </div>
                </div>
              </div>

              <nav className="flex-1 py-4 px-3 overflow-y-auto">
                {navItems.map((item) => (
                  <NavItem
                    key={item.href}
                    href={item.href}
                    label={item.label}
                    icon={item.icon}
                    isActive={isActive(item.href)}
                    onClick={closeMobileNav}
                  />
                ))}
              </nav>
              <div className="border-t border-slate-200 p-3 space-y-2">
                <button
                  onClick={() => {
                    closeMobileNav();
                    signOut();
                  }}
                  className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:text-red-600 hover:bg-red-50 transition-colors"
                >
                  <LogOut className="w-5 h-5" />
                  <span>Sign Out</span>
                </button>
                <div className="px-3 py-2 text-center">
                  <p className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">
                    {VERSION_INFO.name}
                  </p>
                  <p className="text-xs font-semibold text-emerald-600">
                    {VERSION_INFO.display}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <main className={`flex-1 min-h-[calc(100vh-56px)] overflow-x-hidden ${isPlaybookPage ? '' : 'p-4 sm:p-6 lg:p-8'}`}>
          <div className={isPlaybookPage ? 'h-full' : 'max-w-6xl mx-auto'}>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <DashboardContent>{children}</DashboardContent>
    </AuthProvider>
  );
}
