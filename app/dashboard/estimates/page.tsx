'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { PageHeader, DataCard } from '@/components/ops';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import Link from 'next/link';
import {
  FileText,
  Plus,
  Search,
  ChevronRight,
  Clock,
  CheckCircle,
  XCircle,
  Send,
  FileCheck,
  AlertCircle,
} from 'lucide-react';

type EstimateStatus = 'draft' | 'sent' | 'accepted' | 'declined' | 'expired' | 'converted';

interface Estimate {
  id: string;
  estimate_number: string;
  customer_name: string;
  customer_phone: string;
  customer_address: string;
  status: EstimateStatus;
  estimate_date: string;
  low_estimate: number;
  high_estimate: number;
  total_low: number;
  total_high: number;
  created_at: string;
}

const STATUS_CONFIG: Record<EstimateStatus, { label: string; color: string; icon: typeof Clock }> = {
  draft: { label: 'Draft', color: 'bg-slate-100 text-slate-700', icon: FileText },
  sent: { label: 'Sent', color: 'bg-amber-100 text-amber-700', icon: Send },
  accepted: { label: 'Accepted', color: 'bg-emerald-100 text-emerald-700', icon: CheckCircle },
  declined: { label: 'Declined', color: 'bg-red-100 text-red-700', icon: XCircle },
  expired: { label: 'Expired', color: 'bg-slate-100 text-slate-500', icon: AlertCircle },
  converted: { label: 'Invoiced', color: 'bg-blue-100 text-blue-700', icon: FileCheck },
};

export default function EstimatesPage() {
  const { profile } = useAuth();
  const [estimates, setEstimates] = useState<Estimate[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  useEffect(() => {
    if (profile?.organization_id) {
      loadEstimates();
    }
  }, [profile?.organization_id]);

  const loadEstimates = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('estimates')
        .select('*')
        .eq('organization_id', profile?.organization_id)
        .order('created_at', { ascending: false });

      if (!error && data) {
        setEstimates(data);
      }
    } catch (err) {
      console.error('Error loading estimates:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredEstimates = estimates.filter((est) => {
    const matchesSearch =
      est.customer_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      est.estimate_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      est.customer_phone?.includes(searchQuery) ||
      est.customer_address?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === 'all' || est.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // Stats
  const stats = {
    total: estimates.length,
    draft: estimates.filter((e) => e.status === 'draft').length,
    sent: estimates.filter((e) => e.status === 'sent').length,
    accepted: estimates.filter((e) => e.status === 'accepted').length,
    converted: estimates.filter((e) => e.status === 'converted').length,
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Estimates"
        subtitle="Create and manage customer estimates"
      />

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-2xl font-bold text-slate-900">{stats.total}</p>
          <p className="text-xs text-slate-500">Total Estimates</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-2xl font-bold text-slate-600">{stats.draft}</p>
          <p className="text-xs text-slate-500">Drafts</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-2xl font-bold text-amber-600">{stats.sent}</p>
          <p className="text-xs text-slate-500">Awaiting Response</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-2xl font-bold text-emerald-600">{stats.accepted}</p>
          <p className="text-xs text-slate-500">Accepted</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-2xl font-bold text-blue-600">{stats.converted}</p>
          <p className="text-xs text-slate-500">Converted to Invoice</p>
        </div>
      </div>

      {/* Filters & Actions */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              placeholder="Search estimates..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 w-full sm:w-64"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-40">
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="sent">Sent</SelectItem>
              <SelectItem value="accepted">Accepted</SelectItem>
              <SelectItem value="declined">Declined</SelectItem>
              <SelectItem value="converted">Invoiced</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Link href="/dashboard/estimates/new">
          <Button className="bg-emerald-600 hover:bg-emerald-700 w-full sm:w-auto">
            <Plus className="w-4 h-4 mr-2" />
            New Estimate
          </Button>
        </Link>
      </div>

      {/* Estimates List */}
      <DataCard title="" noPadding>
        {filteredEstimates.length === 0 ? (
          <div className="p-12 text-center">
            <FileText className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-slate-900 mb-1">No estimates found</h3>
            <p className="text-slate-500 mb-4">
              {estimates.length === 0
                ? 'Create your first estimate to get started.'
                : 'No estimates match your search criteria.'}
            </p>
            {estimates.length === 0 && (
              <Link href="/dashboard/estimates/new">
                <Button className="bg-emerald-600 hover:bg-emerald-700">
                  <Plus className="w-4 h-4 mr-2" />
                  Create Estimate
                </Button>
              </Link>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredEstimates.map((estimate) => {
              const statusConfig = STATUS_CONFIG[estimate.status];
              const StatusIcon = statusConfig.icon;
              return (
                <Link
                  key={estimate.id}
                  href={`/dashboard/estimates/${estimate.id}`}
                  className="flex items-center justify-between p-4 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center">
                      <FileText className="w-5 h-5 text-slate-600" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-slate-900">{estimate.customer_name}</p>
                        <span className="text-xs text-slate-400">{estimate.estimate_number}</span>
                      </div>
                      <p className="text-sm text-slate-500">
                        {estimate.customer_address || 'No address'}
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        {new Date(estimate.estimate_date).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="font-semibold text-slate-900">
                        ${estimate.total_low.toFixed(0)} - ${estimate.total_high.toFixed(0)}
                      </p>
                      <Badge className={statusConfig.color}>
                        <StatusIcon className="w-3 h-3 mr-1" />
                        {statusConfig.label}
                      </Badge>
                    </div>
                    <ChevronRight className="w-5 h-5 text-slate-300" />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </DataCard>
    </div>
  );
}

