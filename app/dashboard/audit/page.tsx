'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { PageHeader, DataCard } from '@/components/ops';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import {
  ClipboardCheck,
  Search,
  Calendar,
  Truck,
  DollarSign,
  Clock,
  Users,
  Edit,
  Save,
  X,
  ChevronLeft,
  ChevronRight,
  Filter,
  Download,
} from 'lucide-react';

// Allowed roles for audit access
const ALLOWED_ROLES = ['admin', 'owner', 'manager', 'dispatch_coordinator'];

// Helper function to format date in local timezone (YYYY-MM-DD)
const formatLocalDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

interface DailyEntry {
  id: string;
  entry_date: string;
  truck_num: number;
  sales_revenue: number;
  scrap_revenue: number;
  total_revenue: number;
  tips: number;
  estimates_went_to: number;
  estimates_closed: number;
  pre_quoted_jobs: number;
  total_jobs: number;
  driver: string | null;
  junk_tech: string | null;
  lead_tech_count: number;
  junk_tech_count: number;
  driver_hours: number;
  helper_hours: number;
  fuel_cost: number;
  dump_runs: number;
  disposal_fees: number;
  cogs_pct: number | null;
  revenue_per_hour: number | null;
  notes: string | null;
  is_submitted: boolean;
  submitted_at: string | null;
  created_at: string;
  updated_at: string;
}

export default function AuditPage() {
  const { profile, loading: authLoading } = useAuth();
  const router = useRouter();

  const [entries, setEntries] = useState<DailyEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingEntry, setEditingEntry] = useState<DailyEntry | null>(null);
  const [saving, setSaving] = useState(false);

  // Filters
  const [dateRange, setDateRange] = useState({
    start: formatLocalDate(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)),
    end: formatLocalDate(new Date()),
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [filterTruck, setFilterTruck] = useState<string>('all');
  const [availableTrucks, setAvailableTrucks] = useState<number[]>([]);

  // Pagination
  const [page, setPage] = useState(1);
  const perPage = 20;

  // Summary stats
  const [summary, setSummary] = useState({
    totalEntries: 0,
    totalRevenue: 0,
    avgCogs: 0,
    avgRph: 0,
  });

  // Access control
  useEffect(() => {
    if (!authLoading && profile) {
      const userRole = profile.role || 'Truck Crew';
      if (!ALLOWED_ROLES.includes(userRole)) {
        router.push('/dashboard');
      }
    }
  }, [profile, authLoading, router]);

  // Load entries
  useEffect(() => {
    if (!profile?.organization_id) return;
    loadEntries();
  }, [profile?.organization_id, dateRange, filterTruck, page]);

  const loadEntries = async () => {
    if (!profile?.organization_id) return;

    setLoading(true);
    try {
      let query = supabase
        .from('daily_entries')
        .select('*')
        .eq('organization_id', profile.organization_id)
        .gte('entry_date', dateRange.start)
        .lte('entry_date', dateRange.end)
        .order('entry_date', { ascending: false })
        .order('truck_num', { ascending: true });

      if (filterTruck !== 'all') {
        query = query.eq('truck_num', parseInt(filterTruck));
      }

      const { data, error } = await query;

      if (error) throw error;

      // Get unique trucks for filter
      const trucks = Array.from(new Set(data?.map(e => e.truck_num).filter(Boolean) || []))
        .map(n => Number(n))
        .sort((a, b) => a - b);
      setAvailableTrucks(trucks);

      // Calculate summary
      if (data && data.length > 0) {
        const totalRevenue = data.reduce((sum, e) => sum + (Number(e.total_revenue) || 0), 0);
        const validCogs = data.filter(e => e.cogs_pct != null);
        const avgCogs = validCogs.length > 0
          ? validCogs.reduce((sum, e) => sum + (Number(e.cogs_pct) || 0), 0) / validCogs.length
          : 0;
        const validRph = data.filter(e => e.revenue_per_hour != null);
        const avgRph = validRph.length > 0
          ? validRph.reduce((sum, e) => sum + (Number(e.revenue_per_hour) || 0), 0) / validRph.length
          : 0;

        setSummary({
          totalEntries: data.length,
          totalRevenue,
          avgCogs,
          avgRph,
        });
      } else {
        setSummary({ totalEntries: 0, totalRevenue: 0, avgCogs: 0, avgRph: 0 });
      }

      setEntries(data || []);
    } catch (error) {
      console.error('Error loading entries:', error);
    } finally {
      setLoading(false);
    }
  };

  // Filter entries by search term
  const filteredEntries = entries.filter(entry => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      entry.driver?.toLowerCase().includes(term) ||
      entry.junk_tech?.toLowerCase().includes(term) ||
      entry.notes?.toLowerCase().includes(term) ||
      entry.entry_date.includes(term)
    );
  });

  // Paginate
  const paginatedEntries = filteredEntries.slice((page - 1) * perPage, page * perPage);
  const totalPages = Math.ceil(filteredEntries.length / perPage);

  // Edit handlers
  const openEditModal = (entry: DailyEntry) => {
    setEditingEntry({ ...entry });
  };

  const closeEditModal = () => {
    setEditingEntry(null);
  };

  const updateEditField = (field: keyof DailyEntry, value: any) => {
    if (!editingEntry) return;
    setEditingEntry({ ...editingEntry, [field]: value });
  };

  const saveEntry = async () => {
    if (!editingEntry || !profile?.organization_id) return;

    setSaving(true);
    try {
      // Recalculate metrics
      const totalHours = Number(editingEntry.driver_hours) + Number(editingEntry.helper_hours);
      const laborCost = (Number(editingEntry.driver_hours) * 22) + (Number(editingEntry.helper_hours) * 18);
      const totalCogs = Number(editingEntry.fuel_cost) + Number(editingEntry.disposal_fees) + laborCost;
      const totalRevenue = Number(editingEntry.sales_revenue) + Number(editingEntry.scrap_revenue);
      const cogsPercent = totalRevenue > 0 ? (totalCogs / totalRevenue) * 100 : 0;
      const rph = totalHours > 0 ? totalRevenue / totalHours : 0;

      const { error } = await supabase
        .from('daily_entries')
        .update({
          entry_date: editingEntry.entry_date,
          truck_num: editingEntry.truck_num,
          sales_revenue: editingEntry.sales_revenue,
          scrap_revenue: editingEntry.scrap_revenue,
          total_revenue: totalRevenue,
          tips: editingEntry.tips,
          estimates_went_to: editingEntry.estimates_went_to,
          estimates_closed: editingEntry.estimates_closed,
          pre_quoted_jobs: editingEntry.pre_quoted_jobs,
          total_jobs: Number(editingEntry.estimates_closed) + Number(editingEntry.pre_quoted_jobs),
          driver: editingEntry.driver,
          junk_tech: editingEntry.junk_tech,
          lead_tech_count: editingEntry.lead_tech_count,
          junk_tech_count: editingEntry.junk_tech_count,
          driver_hours: editingEntry.driver_hours,
          helper_hours: editingEntry.helper_hours,
          fuel_cost: editingEntry.fuel_cost,
          dump_runs: editingEntry.dump_runs,
          disposal_fees: editingEntry.disposal_fees,
          cogs_pct: cogsPercent,
          revenue_per_hour: rph,
          notes: editingEntry.notes,
          updated_at: new Date().toISOString(),
        })
        .eq('id', editingEntry.id);

      if (error) throw error;

      // Refresh data
      await loadEntries();
      closeEditModal();
    } catch (error) {
      console.error('Error saving entry:', error);
      alert('Failed to save changes. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  // Export to CSV
  const exportToCsv = () => {
    const headers = [
      'Date', 'Truck', 'Lead Tech', 'Junk Tech', 'Sales Revenue', 'Scrap Revenue',
      'Total Revenue', 'Tips', 'Estimates Visited', 'Estimates Closed', 'Pre-Quoted Jobs',
      'Driver Hours', 'Helper Hours', 'Fuel Cost', 'Dump Runs', 'Disposal Fees',
      'COGS %', 'RPH', 'Notes', 'Submitted'
    ];

    const rows = filteredEntries.map(e => [
      e.entry_date,
      e.truck_num,
      e.driver || '',
      e.junk_tech || '',
      e.sales_revenue,
      e.scrap_revenue,
      e.total_revenue,
      e.tips,
      e.estimates_went_to,
      e.estimates_closed,
      e.pre_quoted_jobs,
      e.driver_hours,
      e.helper_hours,
      e.fuel_cost,
      e.dump_runs,
      e.disposal_fees,
      e.cogs_pct?.toFixed(2) || '',
      e.revenue_per_hour?.toFixed(2) || '',
      (e.notes || '').replace(/"/g, '""'),
      e.is_submitted ? 'Yes' : 'No'
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `daily-entries-audit-${dateRange.start}-to-${dateRange.end}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-slate-500">Loading...</p>
        </div>
      </div>
    );
  }

  if (!ALLOWED_ROLES.includes(profile?.role || '')) {
    return null;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Daily Entry Audit"
        subtitle="Review and edit daily entry submissions"
        badge={
          <Badge className="bg-blue-100 text-blue-700 border-0">
            {summary.totalEntries} Entries
          </Badge>
        }
        actions={
          <Button variant="outline" size="sm" onClick={exportToCsv}>
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>
        }
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <ClipboardCheck className="w-4 h-4 text-slate-500" />
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Total Entries</p>
          </div>
          <p className="text-2xl font-bold text-slate-900">{summary.totalEntries}</p>
        </div>
        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <DollarSign className="w-4 h-4 text-emerald-500" />
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Total Revenue</p>
          </div>
          <p className="text-2xl font-bold text-emerald-700">${summary.totalRevenue.toLocaleString()}</p>
        </div>
        <div className={`p-4 rounded-xl border shadow-sm ${summary.avgCogs < 40 ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'}`}>
          <div className="flex items-center gap-2 mb-2">
            <Clock className="w-4 h-4 text-slate-500" />
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Avg COGS %</p>
          </div>
          <p className={`text-2xl font-bold ${summary.avgCogs < 40 ? 'text-emerald-700' : 'text-red-700'}`}>
            {summary.avgCogs.toFixed(1)}%
          </p>
        </div>
        <div className={`p-4 rounded-xl border shadow-sm ${summary.avgRph >= 100 ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'}`}>
          <div className="flex items-center gap-2 mb-2">
            <Clock className="w-4 h-4 text-slate-500" />
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Avg RPH</p>
          </div>
          <p className={`text-2xl font-bold ${summary.avgRph >= 100 ? 'text-emerald-700' : 'text-amber-700'}`}>
            ${summary.avgRph.toFixed(2)}
          </p>
        </div>
      </div>

      {/* Filters */}
      <DataCard>
        <div className="flex flex-wrap items-center gap-4">
          {/* Date Range */}
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-slate-400" />
            <Input
              type="date"
              value={dateRange.start}
              onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
              className="w-40 h-9"
            />
            <span className="text-slate-400">to</span>
            <Input
              type="date"
              value={dateRange.end}
              onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
              className="w-40 h-9"
            />
          </div>

          {/* Truck Filter */}
          <div className="flex items-center gap-2">
            <Truck className="w-4 h-4 text-slate-400" />
            <select
              value={filterTruck}
              onChange={(e) => setFilterTruck(e.target.value)}
              className="h-9 px-3 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="all">All Trucks</option>
              {availableTrucks.map(num => (
                <option key={num} value={num.toString()}>Truck #{num}</option>
              ))}
            </select>
          </div>

          {/* Search */}
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                type="text"
                placeholder="Search by crew name, notes, or date..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 h-9"
              />
            </div>
          </div>

          {/* Quick Presets */}
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const today = formatLocalDate(new Date());
                setDateRange({ start: today, end: today });
              }}
            >
              Today
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const today = new Date();
                const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
                setDateRange({
                  start: formatLocalDate(weekAgo),
                  end: formatLocalDate(today),
                });
              }}
            >
              Last 7 Days
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const today = new Date();
                const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
                setDateRange({
                  start: formatLocalDate(monthAgo),
                  end: formatLocalDate(today),
                });
              }}
            >
              Last 30 Days
            </Button>
          </div>
        </div>
      </DataCard>

      {/* Entries Table */}
      <DataCard noPadding>
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="text-center py-12 text-slate-500">
            <ClipboardCheck className="w-12 h-12 mx-auto mb-3 text-slate-300" />
            <p className="font-medium">No entries found</p>
            <p className="text-sm mt-1">Try adjusting your filters or date range</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50">
                    <th className="text-left py-3 px-4 font-semibold text-slate-600">Date</th>
                    <th className="text-left py-3 px-4 font-semibold text-slate-600">Truck</th>
                    <th className="text-left py-3 px-4 font-semibold text-slate-600">Crew</th>
                    <th className="text-right py-3 px-4 font-semibold text-slate-600">Revenue</th>
                    <th className="text-right py-3 px-4 font-semibold text-slate-600">COGS %</th>
                    <th className="text-right py-3 px-4 font-semibold text-slate-600">RPH</th>
                    <th className="text-right py-3 px-4 font-semibold text-slate-600">Hours</th>
                    <th className="text-center py-3 px-4 font-semibold text-slate-600">Status</th>
                    <th className="text-center py-3 px-4 font-semibold text-slate-600">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedEntries.map((entry) => {
                    const totalHours = (Number(entry.driver_hours) || 0) + (Number(entry.helper_hours) || 0);
                    const cogsOk = (entry.cogs_pct || 0) < 40;
                    const rphOk = (entry.revenue_per_hour || 0) >= 100;

                    return (
                      <tr key={entry.id} className="hover:bg-slate-50">
                        <td className="py-3 px-4">
                          <p className="font-medium text-slate-900">
                            {new Date(entry.entry_date).toLocaleDateString('en-US', {
                              weekday: 'short',
                              month: 'short',
                              day: 'numeric',
                            })}
                          </p>
                        </td>
                        <td className="py-3 px-4">
                          <Badge variant="outline">#{entry.truck_num}</Badge>
                        </td>
                        <td className="py-3 px-4">
                          <div className="max-w-[200px]">
                            {entry.driver && (
                              <p className="text-slate-900 truncate">{entry.driver}</p>
                            )}
                            {entry.junk_tech && (
                              <p className="text-slate-500 text-xs truncate">{entry.junk_tech}</p>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <p className="font-semibold text-slate-900">
                            ${Number(entry.total_revenue).toLocaleString()}
                          </p>
                          {entry.tips > 0 && (
                            <p className="text-xs text-violet-600">+${entry.tips} tips</p>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <span className={`font-medium ${cogsOk ? 'text-emerald-600' : 'text-red-600'}`}>
                            {entry.cogs_pct?.toFixed(1) || '-'}%
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <span className={`font-medium ${rphOk ? 'text-emerald-600' : 'text-amber-600'}`}>
                            ${entry.revenue_per_hour?.toFixed(0) || '-'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right text-slate-600">
                          {totalHours.toFixed(1)}h
                        </td>
                        <td className="py-3 px-4 text-center">
                          {entry.is_submitted ? (
                            <Badge className="bg-emerald-100 text-emerald-700 border-0">Submitted</Badge>
                          ) : (
                            <Badge className="bg-amber-100 text-amber-700 border-0">Draft</Badge>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEditModal(entry)}
                            className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                          >
                            <Edit className="w-4 h-4 mr-1" />
                            Edit
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200">
                <p className="text-sm text-slate-500">
                  Showing {(page - 1) * perPage + 1} to {Math.min(page * perPage, filteredEntries.length)} of {filteredEntries.length} entries
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <span className="text-sm text-slate-600">
                    Page {page} of {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </DataCard>

      {/* Edit Modal */}
      <Dialog open={!!editingEntry} onOpenChange={(open) => !open && closeEditModal()}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit className="w-5 h-5 text-blue-600" />
              Edit Entry - {editingEntry?.entry_date}
            </DialogTitle>
          </DialogHeader>

          {editingEntry && (
            <div className="space-y-6 mt-4">
              {/* Date & Truck */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs text-slate-500">Entry Date</Label>
                  <Input
                    type="date"
                    value={editingEntry.entry_date}
                    onChange={(e) => updateEditField('entry_date', e.target.value)}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label className="text-xs text-slate-500">Truck #</Label>
                  <Input
                    type="number"
                    value={editingEntry.truck_num}
                    onChange={(e) => updateEditField('truck_num', parseInt(e.target.value) || 1)}
                    className="mt-1"
                  />
                </div>
              </div>

              {/* Revenue */}
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label className="text-xs text-slate-500">Sales Revenue</Label>
                  <div className="relative mt-1">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">$</span>
                    <Input
                      type="number"
                      step="0.01"
                      className="pl-7"
                      value={editingEntry.sales_revenue || ''}
                      onChange={(e) => updateEditField('sales_revenue', parseFloat(e.target.value) || 0)}
                    />
                  </div>
                </div>
                <div>
                  <Label className="text-xs text-slate-500">Scrap Revenue</Label>
                  <div className="relative mt-1">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">$</span>
                    <Input
                      type="number"
                      step="0.01"
                      className="pl-7"
                      value={editingEntry.scrap_revenue || ''}
                      onChange={(e) => updateEditField('scrap_revenue', parseFloat(e.target.value) || 0)}
                    />
                  </div>
                </div>
                <div>
                  <Label className="text-xs text-slate-500">Tips</Label>
                  <div className="relative mt-1">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">$</span>
                    <Input
                      type="number"
                      step="0.01"
                      className="pl-7"
                      value={editingEntry.tips || ''}
                      onChange={(e) => updateEditField('tips', parseFloat(e.target.value) || 0)}
                    />
                  </div>
                </div>
              </div>

              {/* Job Tracking */}
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label className="text-xs text-slate-500">Estimates Went To</Label>
                  <Input
                    type="number"
                    value={editingEntry.estimates_went_to || ''}
                    onChange={(e) => updateEditField('estimates_went_to', parseInt(e.target.value) || 0)}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label className="text-xs text-slate-500">Estimates Closed</Label>
                  <Input
                    type="number"
                    value={editingEntry.estimates_closed || ''}
                    onChange={(e) => updateEditField('estimates_closed', parseInt(e.target.value) || 0)}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label className="text-xs text-slate-500">Pre-Quoted Jobs</Label>
                  <Input
                    type="number"
                    value={editingEntry.pre_quoted_jobs || ''}
                    onChange={(e) => updateEditField('pre_quoted_jobs', parseInt(e.target.value) || 0)}
                    className="mt-1"
                  />
                </div>
              </div>

              {/* Crew */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs text-slate-500">Lead Tech(s)</Label>
                  <Input
                    value={editingEntry.driver || ''}
                    onChange={(e) => updateEditField('driver', e.target.value)}
                    placeholder="e.g., Angelo, Nick"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label className="text-xs text-slate-500">Junk Tech(s)</Label>
                  <Input
                    value={editingEntry.junk_tech || ''}
                    onChange={(e) => updateEditField('junk_tech', e.target.value)}
                    placeholder="e.g., Jack"
                    className="mt-1"
                  />
                </div>
              </div>

              {/* Hours */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs text-slate-500">Lead Tech Hours</Label>
                  <Input
                    type="number"
                    step="0.5"
                    value={editingEntry.driver_hours || ''}
                    onChange={(e) => updateEditField('driver_hours', parseFloat(e.target.value) || 0)}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label className="text-xs text-slate-500">Junk Tech Hours</Label>
                  <Input
                    type="number"
                    step="0.5"
                    value={editingEntry.helper_hours || ''}
                    onChange={(e) => updateEditField('helper_hours', parseFloat(e.target.value) || 0)}
                    className="mt-1"
                  />
                </div>
              </div>

              {/* Costs */}
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label className="text-xs text-slate-500">Fuel Cost</Label>
                  <div className="relative mt-1">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">$</span>
                    <Input
                      type="number"
                      step="0.01"
                      className="pl-7"
                      value={editingEntry.fuel_cost || ''}
                      onChange={(e) => updateEditField('fuel_cost', parseFloat(e.target.value) || 0)}
                    />
                  </div>
                </div>
                <div>
                  <Label className="text-xs text-slate-500">Dump Runs</Label>
                  <Input
                    type="number"
                    value={editingEntry.dump_runs || ''}
                    onChange={(e) => updateEditField('dump_runs', parseInt(e.target.value) || 0)}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label className="text-xs text-slate-500">Disposal Fees</Label>
                  <div className="relative mt-1">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">$</span>
                    <Input
                      type="number"
                      step="0.01"
                      className="pl-7"
                      value={editingEntry.disposal_fees || ''}
                      onChange={(e) => updateEditField('disposal_fees', parseFloat(e.target.value) || 0)}
                    />
                  </div>
                </div>
              </div>

              {/* Notes */}
              <div>
                <Label className="text-xs text-slate-500">Notes</Label>
                <Textarea
                  value={editingEntry.notes || ''}
                  onChange={(e) => updateEditField('notes', e.target.value)}
                  placeholder="Any additional notes..."
                  className="mt-1"
                  rows={3}
                />
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-3 pt-4 border-t">
                <Button variant="outline" onClick={closeEditModal} disabled={saving}>
                  <X className="w-4 h-4 mr-2" />
                  Cancel
                </Button>
                <Button onClick={saveEntry} disabled={saving} className="bg-emerald-600 hover:bg-emerald-700">
                  {saving ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Saving...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <Save className="w-4 h-4" />
                      Save Changes
                    </span>
                  )}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

