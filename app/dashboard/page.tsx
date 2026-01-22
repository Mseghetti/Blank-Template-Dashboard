'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { PageHeader, SummaryCard, DataCard } from '@/components/ops';
import { FollowUpsWidget } from '@/components/ops/FollowUpsWidget';
import { Button } from '@/components/ui/button';
import { 
  CalendarDays, 
  TrendingUp, 
  Users, 
  ArrowRight,
  Clock,
  DollarSign,
  BarChart3,
  Phone,
  PhoneCall,
  Upload,
  GraduationCap,
} from 'lucide-react';

export default function DashboardPage() {
  const { profile, loading: authLoading } = useAuth();
  const [stats, setStats] = useState({
    todayJobs: 0,
    totalJobs: 0,
    customers: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // TEMPORARY: Use mock data for UI preview
    if (profile?.organization_id === 'mock-org-id') {
      setStats({
        todayJobs: 12,
        totalJobs: 145,
        customers: 89,
      });
      setLoading(false);
      return;
    }
    
    if (!profile?.organization_id) return;
    loadStats(profile.organization_id);
  }, [profile?.organization_id]);

  const loadStats = async (organizationId: string) => {
    try {
      setError(null);
      const today = new Date().toISOString().split('T')[0];

      const [jobsResult, todayJobsResult, customersResult] = await Promise.all([
        supabase.from('jobs').select('id', { count: 'exact', head: true }).eq('organization_id', organizationId),
        supabase
          .from('jobs')
          .select('id', { count: 'exact', head: true })
          .eq('scheduled_date', today)
          .eq('organization_id', organizationId),
        supabase.from('customers').select('id', { count: 'exact', head: true }).eq('organization_id', organizationId),
      ]);

      setStats({
        todayJobs: todayJobsResult.count || 0,
        totalJobs: jobsResult.count || 0,
        customers: customersResult.count || 0,
      });
    } catch (error) {
      console.error('Error loading stats:', error);
      setError('Unable to load dashboard metrics. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-slate-500">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <DataCard title="Profile Required">
        <p className="text-slate-600">We could not find your team profile. Please contact support.</p>
      </DataCard>
    );
  }

  // Determine user role and what they can see
  const userRole = profile?.role || 'Truck Crew';
  const isCrewOnly = userRole === 'Truck Crew';
  const isFieldService = userRole === 'field_service';

  // Quick actions based on role
  const allQuickActions = [
    { href: '/dashboard/dispatch', label: 'Dispatch', icon: PhoneCall, description: 'Call center hub', roles: ['admin', 'owner', 'manager', 'dispatch', 'dispatch_coordinator'] },
    { href: '/dashboard/bookings', label: 'Bookings', icon: Phone, description: 'Track leads', roles: ['admin', 'owner', 'manager', 'dispatch', 'dispatch_coordinator'] },
    { href: '/dashboard/daily-entry', label: 'Daily Entry', icon: CalendarDays, description: 'Log today\'s work', roles: ['admin', 'owner', 'manager', 'dispatch', 'dispatch_coordinator', 'field_service'] },
    { href: '/dashboard/kpi', label: 'View KPIs', icon: BarChart3, description: 'Performance metrics', roles: ['admin', 'owner', 'manager', 'dispatch', 'dispatch_coordinator'] },
    { href: '/dashboard/commissions', label: 'Commissions', icon: DollarSign, description: 'Calculate pay', roles: ['admin', 'owner', 'manager'] },
    { href: '/dashboard/scenarios', label: 'Training', icon: GraduationCap, description: 'Team scenarios', roles: ['admin', 'owner', 'manager', 'dispatch', 'dispatch_coordinator', 'field_service'] },
    { href: '/dashboard/import', label: 'Import Data', icon: Upload, description: 'CSV import', roles: ['admin', 'owner'] },
  ];

  const quickActions = allQuickActions.filter(action => action.roles.includes(userRole));

  // For field service members, show simplified dashboard with Daily Entry and Scenarios only
  if (isFieldService) {
    return (
      <div className="space-y-6">
        {/* Page Header */}
        <PageHeader
          title="Dashboard"
          subtitle={`Welcome back${profile.full_name ? `, ${profile.full_name.split(' ')[0]}` : ''}. Here's your operations overview.`}
        />

        {/* Quick Actions for Field Service - Only Daily Entry and Scenarios */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <DataCard title="Quick Actions" subtitle="Access your tools">
            <div className="grid grid-cols-1 gap-3">
              <Link
                href="/dashboard/daily-entry"
                className="group flex items-center gap-3 p-4 rounded-lg border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50 transition-all duration-150"
              >
                <div className="p-2 rounded-lg bg-slate-100 group-hover:bg-emerald-100 transition-colors">
                  <CalendarDays className="w-5 h-5 text-slate-600 group-hover:text-emerald-600 transition-colors" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-slate-900 text-sm">Daily Entry</p>
                  <p className="text-xs text-slate-500 truncate">Log today's work</p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-500 group-hover:translate-x-0.5 transition-all" />
              </Link>
              <Link
                href="/dashboard/scenarios"
                className="group flex items-center gap-3 p-4 rounded-lg border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50 transition-all duration-150"
              >
                <div className="p-2 rounded-lg bg-slate-100 group-hover:bg-emerald-100 transition-colors">
                  <GraduationCap className="w-5 h-5 text-slate-600 group-hover:text-emerald-600 transition-colors" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-slate-900 text-sm">Scenarios</p>
                  <p className="text-xs text-slate-500 truncate">Team training scenarios</p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-500 group-hover:translate-x-0.5 transition-all" />
              </Link>
            </div>
          </DataCard>
        </div>
      </div>
    );
  }

  // For crew members, show simplified dashboard
  if (isCrewOnly) {
    return (
      <div className="space-y-6">
        {/* Page Header */}
        <PageHeader
          title="Dashboard"
          subtitle={`Welcome back${profile.full_name ? `, ${profile.full_name.split(' ')[0]}` : ''}. Here's your operations overview.`}
        />

        {/* Quick Actions for Crew - Only Call Log and Follow-ups */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <DataCard title="Quick Actions" subtitle="Access your tools">
            <div className="grid grid-cols-1 gap-3">
              <Link
                href="/dashboard/calls"
                className="group flex items-center gap-3 p-4 rounded-lg border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50 transition-all duration-150"
              >
                <div className="p-2 rounded-lg bg-slate-100 group-hover:bg-emerald-100 transition-colors">
                  <Phone className="w-5 h-5 text-slate-600 group-hover:text-emerald-600 transition-colors" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-slate-900 text-sm">Call Log</p>
                  <p className="text-xs text-slate-500 truncate">View and manage calls</p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-500 group-hover:translate-x-0.5 transition-all" />
              </Link>
              <Link
                href="/dashboard/follow-ups"
                className="group flex items-center gap-3 p-4 rounded-lg border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50 transition-all duration-150"
              >
                <div className="p-2 rounded-lg bg-slate-100 group-hover:bg-emerald-100 transition-colors">
                  <Clock className="w-5 h-5 text-slate-600 group-hover:text-emerald-600 transition-colors" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-slate-900 text-sm">Follow-ups</p>
                  <p className="text-xs text-slate-500 truncate">View follow-up calendar</p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-500 group-hover:translate-x-0.5 transition-all" />
              </Link>
            </div>
          </DataCard>
          <div>
            <FollowUpsWidget />
          </div>
        </div>
      </div>
    );
  }

  // Full dashboard for admin, owner, and manager roles
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Dashboard"
        subtitle={`Welcome back${profile.full_name ? `, ${profile.full_name.split(' ')[0]}` : ''}. Here's your operations overview.`}
      />

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <SummaryCard
          title="Today's Jobs"
          value={stats.todayJobs}
          subtitle="Scheduled for today"
          icon={CalendarDays}
          variant="primary"
        />
        <SummaryCard
          title="Total Jobs"
          value={stats.totalJobs}
          subtitle="All time completed"
          icon={TrendingUp}
          variant="default"
        />
        <SummaryCard
          title="Customers"
          value={stats.customers}
          subtitle="Active accounts"
          icon={Users}
          variant="default"
        />
      </div>

      {/* Error State */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4">
          <p className="text-sm text-red-600">{error}</p>
        </div>
      )}

      {/* Follow-ups and Quick Actions - Side by Side */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <DataCard title="Quick Actions" subtitle="Jump to common tasks">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {quickActions.map((action) => (
                <Link
                  key={action.href}
                  href={action.href}
                  className="group flex items-center gap-3 p-4 rounded-lg border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50 transition-all duration-150"
                >
                  <div className="p-2 rounded-lg bg-slate-100 group-hover:bg-emerald-100 transition-colors">
                    <action.icon className="w-5 h-5 text-slate-600 group-hover:text-emerald-600 transition-colors" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-900 text-sm">{action.label}</p>
                    <p className="text-xs text-slate-500 truncate">{action.description}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-500 group-hover:translate-x-0.5 transition-all" />
                </Link>
              ))}
            </div>
          </DataCard>
        </div>
        <div>
          <FollowUpsWidget />
        </div>
      </div>

      {/* Status Banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 rounded-xl p-6 text-white">
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs font-medium text-emerald-400 uppercase tracking-wide">System Status</span>
          </div>
          <h3 className="text-lg font-semibold mb-1">Operations Hub Active</h3>
          <p className="text-sm text-slate-400">
            All systems operational. Track your daily entries, calculate commissions, and monitor KPIs in real-time.
          </p>
        </div>
        {/* Decorative grid */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0" style={{
            backgroundImage: 'linear-gradient(rgba(255,255,255,.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.05) 1px, transparent 1px)',
            backgroundSize: '20px 20px'
          }} />
        </div>
      </div>
    </div>
  );
}
