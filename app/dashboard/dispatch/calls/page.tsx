'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { 
  Phone, 
  Search, 
  Calendar, 
  Plus,
  Download,
  Upload,
  MoreHorizontal,
  Edit2,
  Trash2,
  User,
  Clock,
  PhoneCall,
  MessageSquare,
  Mail,
  Users,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Loader2,
  AlertCircle,
  PhoneOff,
  Ban,
  ExternalLink,
  Target,
  TrendingUp,
} from 'lucide-react';
import { format } from 'date-fns';
import { toZonedTime } from 'date-fns-tz';
import { formatPhoneDisplay } from '@/lib/phone-utils';

// EST timezone
const TIMEZONE = 'America/New_York';

// Helper to format dates in EST
function formatInEST(date: Date | string, formatStr: string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const zonedDate = toZonedTime(d, TIMEZONE);
  return format(zonedDate, formatStr);
}

// Helper to get EST timezone offset for a given date (handles DST)
function getESTOffset(dateStr: string): string {
  const date = new Date(dateStr);
  const month = date.getMonth();
  // Rough DST check: March-November is EDT (-04:00), otherwise EST (-05:00)
  // DST starts 2nd Sunday of March, ends 1st Sunday of November
  if (month >= 2 && month <= 10) {
    return '-04:00'; // EDT
  }
  return '-05:00'; // EST
}

// Get start of day in EST as ISO string (for database queries)
function getESTDayStart(dateStr: string): string {
  return `${dateStr}T00:00:00${getESTOffset(dateStr)}`;
}

// Get end of day in EST as ISO string (for database queries)
function getESTDayEnd(dateStr: string): string {
  return `${dateStr}T23:59:59${getESTOffset(dateStr)}`;
}

// Import modals from original location
import QuickAddCallModal from '@/app/dashboard/calls/QuickAddCallModal';
import CallEditModal from '@/app/dashboard/calls/CallEditModal';
import CallImportModal from '@/app/dashboard/calls/CallImportModal';

interface Call {
  id: string;
  caller_name: string | null;
  phone: string | null;
  call_timestamp: string;
  call_type: string | null;
  source: string | null;
  status: string | null;
  lead_status: string | null;
  booking_status: string | null;
  no_booking_reason: string | null;
  outcome: string | null;
  notes: string | null;
  followup_at: string | null;
  tags: string[] | null;
  customer_id: string | null;
  assigned_to: string | null;
  created_at: string;
  customer?: {
    id: string;
    first_name: string | null;
    last_name: string | null;
    phone: string | null;
  } | null;
  assigned_user?: {
    id: string;
    full_name: string | null;
  } | null;
  created_by_user?: {
    id: string;
    full_name: string | null;
  } | null;
}

interface CallStats {
  total: number;
  qualified: number;
  unqualified: number;
  preAppointmentCall: number;
  spam: number;
  booked: number;
  notBooked: number;
  followUp: number;
  notSet: number;
}

interface TeamMember {
  id: string;
  full_name: string | null;
  email: string;
}

const BOOKING_STATUS_CONFIG = {
  all: { label: 'All Calls', icon: Phone, color: 'bg-gray-100 text-gray-700' },
  notSet: { label: 'Needs Action', icon: AlertCircle, color: 'bg-yellow-100 text-yellow-700' },
  booked: { label: 'Booked', icon: Calendar, color: 'bg-green-100 text-green-700' },
  notBooked: { label: 'Not Booked', icon: XCircle, color: 'bg-red-100 text-red-700' },
  followUp: { label: 'Follow Ups', icon: Clock, color: 'bg-blue-100 text-blue-700' },
};

const LEAD_STATUS_COLORS: Record<string, string> = {
  'Qualified': 'bg-emerald-100 text-emerald-700',
  'Unqualified': 'bg-orange-100 text-orange-700',
  'Pre Appointment Call': 'bg-blue-100 text-blue-700',
  'Spam': 'bg-red-100 text-red-700',
  'Cancel': 'bg-yellow-100 text-yellow-700',
  'Other': 'bg-gray-100 text-gray-600',
};

const BOOKING_STATUS_COLORS: Record<string, string> = {
  'Yes': 'bg-green-100 text-green-700',
  'No': 'bg-red-100 text-red-700',
  'Follow Up 1': 'bg-blue-100 text-blue-700',
  'Follow Up 2': 'bg-blue-100 text-blue-700',
  'Follow Up 3': 'bg-amber-100 text-amber-700',
  'Follow Up 4': 'bg-orange-100 text-orange-700',
};

export default function DispatchCallsPage() {
  const { profile } = useAuth();
  const router = useRouter();
  const [calls, setCalls] = useState<Call[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<string>('all');
  const [filterAssigned, setFilterAssigned] = useState<string>('all');
  const [dateRange, setDateRange] = useState({
    start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0],
  });
  const [bookingRateDateRange, setBookingRateDateRange] = useState({
    start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0],
  });
  const [bookingRateStats, setBookingRateStats] = useState<{
    bookingRate: number;
    totalCalls: number;
    bookedCalls: number;
    notBookedCalls: number;
    pendingCalls: number;
  } | null>(null);
  const [loadingBookingRate, setLoadingBookingRate] = useState(false);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [selectedCalls, setSelectedCalls] = useState<Set<string>>(new Set());
  const [bulkUpdating, setBulkUpdating] = useState(false);
  const [editingCall, setEditingCall] = useState<Call | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    if (profile?.role === 'dispatch' && profile?.id) {
      setFilterAssigned(profile.id);
    }
  }, [profile?.role, profile?.id]);

  useEffect(() => {
    if (!profile?.organization_id) return;
    
    const loadTeam = async () => {
      const { data } = await supabase
        .from('users')
        .select('id, full_name, email')
        .eq('organization_id', profile.organization_id)
        .eq('is_active', true);
      
      if (data) setTeamMembers(data);
    };
    
    loadTeam();
  }, [profile?.organization_id]);

  const loadCalls = useCallback(async () => {
    if (!profile?.organization_id) return;
    setLoading(true);

    try {
      let query = supabase
        .from('calls')
        .select(`
          *,
          customer:customers(id, first_name, last_name, phone),
          assigned_user:users!calls_assigned_to_fkey(id, full_name),
          created_by_user:users!calls_created_by_fkey(id, full_name)
        `, { count: 'exact' })
        .eq('organization_id', profile.organization_id)
        .eq('is_deleted', false)
        .gte('call_timestamp', getESTDayStart(dateRange.start))
        .lte('call_timestamp', getESTDayEnd(dateRange.end))
        .order('call_timestamp', { ascending: false });

      if (filterAssigned !== 'all') {
        query = query.eq('assigned_to', filterAssigned);
      }

      const { data, error, count } = await query.limit(500);

      if (error) throw error;
      setCalls(data || []);
      setTotal(count || 0);
    } catch (error) {
      console.error('Error loading calls:', error);
    } finally {
      setLoading(false);
    }
  }, [profile?.organization_id, dateRange, filterAssigned]);

  useEffect(() => {
    loadCalls();
  }, [loadCalls]);

  useEffect(() => {
    if (!profile?.organization_id) return;
    
    const loadBookingRateStats = async () => {
      setLoadingBookingRate(true);
      try {
        let query = supabase
          .from('calls')
          .select('booking_status, lead_status', { count: 'exact' })
          .eq('organization_id', profile.organization_id)
          .eq('is_deleted', false)
          .gte('call_timestamp', getESTDayStart(bookingRateDateRange.start))
          .lte('call_timestamp', getESTDayEnd(bookingRateDateRange.end));

        if (filterAssigned !== 'all') {
          query = query.eq('assigned_to', filterAssigned);
        }

        const { data, error } = await query;

        if (error) throw error;

        const qualifiedCalls = data?.filter(c => c.lead_status === 'Qualified') || [];
        const totalQualifiedCalls = qualifiedCalls.length;
        const qualifiedBookedCalls = qualifiedCalls.filter(c => c.booking_status === 'Yes').length;
        const qualifiedNotBookedCalls = qualifiedCalls.filter(c => c.booking_status === 'No').length;
        const pendingCalls = qualifiedCalls.filter(c => !c.booking_status || c.booking_status === '').length;
        
        const bookingRate = totalQualifiedCalls > 0 
          ? (qualifiedBookedCalls / totalQualifiedCalls) * 100 
          : 0;

        setBookingRateStats({
          bookingRate,
          totalCalls: totalQualifiedCalls,
          bookedCalls: qualifiedBookedCalls,
          notBookedCalls: qualifiedNotBookedCalls,
          pendingCalls,
        });
      } catch (error) {
        console.error('Error loading booking rate stats:', error);
        setBookingRateStats(null);
      } finally {
        setLoadingBookingRate(false);
      }
    };

    loadBookingRateStats();
  }, [profile?.organization_id, bookingRateDateRange, filterAssigned]);

  const stats: CallStats = calls.reduce(
    (acc, c) => {
      acc.total++;
      
      if (c.lead_status === 'Qualified') acc.qualified++;
      else if (c.lead_status === 'Unqualified') acc.unqualified++;
      else if (c.lead_status === 'Pre Appointment Call') acc.preAppointmentCall++;
      else if (c.lead_status === 'Spam') acc.spam++;
      
      if (c.booking_status === 'Yes') acc.booked++;
      else if (c.booking_status === 'No') acc.notBooked++;
      else if (c.booking_status?.startsWith('Follow Up')) acc.followUp++;
      else acc.notSet++;
      
      return acc;
    },
    { total: 0, qualified: 0, unqualified: 0, preAppointmentCall: 0, spam: 0, booked: 0, notBooked: 0, followUp: 0, notSet: 0 }
  );

  const getFilteredCalls = (tabKey: string) => {
    return calls.filter(c => {
      if (tabKey === 'notSet' && c.booking_status) return false;
      if (tabKey === 'booked' && c.booking_status !== 'Yes') return false;
      if (tabKey === 'notBooked' && c.booking_status !== 'No') return false;
      if (tabKey === 'followUp' && !c.booking_status?.startsWith('Follow Up')) return false;
      
      if (searchTerm) {
        const term = searchTerm.toLowerCase();
        return (
          c.caller_name?.toLowerCase().includes(term) ||
          c.phone?.includes(searchTerm) ||
          c.notes?.toLowerCase().includes(term)
        );
      }
      return true;
    });
  };

  const filteredCalls = getFilteredCalls(activeTab);

  const getLeadStatusBadge = (leadStatus: string | null) => {
    const status = leadStatus || 'Qualified';
    const colorClass = LEAD_STATUS_COLORS[status] || 'bg-gray-100 text-gray-600';
    return <Badge className={`${colorClass} border-0`}>{status}</Badge>;
  };

  const getBookingStatusBadge = (bookingStatus: string | null, noReason: string | null) => {
    if (!bookingStatus) {
      return <Badge variant="outline" className="text-gray-400">Not Set</Badge>;
    }
    const colorClass = BOOKING_STATUS_COLORS[bookingStatus] || 'bg-gray-100 text-gray-600';
    return (
      <div className="flex flex-col gap-0.5">
        <Badge className={`${colorClass} border-0`}>{bookingStatus === 'Yes' ? 'Booked' : bookingStatus}</Badge>
        {bookingStatus === 'No' && noReason && (
          <span className="text-xs text-gray-500">{noReason}</span>
        )}
      </div>
    );
  };

  const getCallTypeIcon = (type: string | null) => {
    switch (type) {
      case 'Phone Call':
        return <PhoneCall className="h-4 w-4 text-blue-500" />;
      case 'Text':
        return <MessageSquare className="h-4 w-4 text-green-500" />;
      case 'Email':
        return <Mail className="h-4 w-4 text-purple-500" />;
      case 'Booking Request':
        return <Calendar className="h-4 w-4 text-orange-500" />;
      case 'Referral':
        return <Users className="h-4 w-4 text-pink-500" />;
      default:
        return <Phone className="h-4 w-4 text-gray-400" />;
    }
  };

  const handleDelete = async (callId: string) => {
    if (!confirm('Are you sure you want to delete this call record?')) return;
    
    try {
      const { error } = await supabase
        .from('calls')
        .update({ is_deleted: true, updated_by: profile?.id })
        .eq('id', callId);
      
      if (error) throw error;
      loadCalls();
    } catch (error) {
      console.error('Error deleting call:', error);
      alert('Failed to delete call');
    }
  };

  const handleExport = async () => {
    try {
      const params = new URLSearchParams({
        start: dateRange.start,
        end: dateRange.end,
      });
      if (activeTab !== 'all') params.set('status', activeTab);
      if (filterAssigned !== 'all') params.set('assigned_to', filterAssigned);

      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await fetch(`/api/calls/export?${params}`, {
        headers: {
          'Authorization': `Bearer ${session?.access_token}`
        }
      });

      if (!response.ok) throw new Error('Export failed');

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `calls_${dateRange.start}_to_${dateRange.end}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();
    } catch (error) {
      console.error('Export error:', error);
      alert('Failed to export calls');
    }
  };

  const handleQuickBookingStatusUpdate = async (callId: string, newBookingStatus: string, noReason?: string) => {
    try {
      const updateData: Record<string, unknown> = { 
        booking_status: newBookingStatus || null, 
        updated_by: profile?.id 
      };
      
      if (newBookingStatus === 'No' && noReason) {
        updateData.no_booking_reason = noReason;
      } else if (newBookingStatus !== 'No') {
        updateData.no_booking_reason = null;
      }
      
      const { error } = await supabase
        .from('calls')
        .update(updateData)
        .eq('id', callId);
      
      if (error) throw error;
      loadCalls();
    } catch (error) {
      console.error('Error updating booking status:', error);
      alert('Failed to update booking status');
    }
  };

  const handleQuickLeadStatusUpdate = async (callId: string, newLeadStatus: string) => {
    try {
      const { error } = await supabase
        .from('calls')
        .update({ lead_status: newLeadStatus, updated_by: profile?.id })
        .eq('id', callId);
      
      if (error) throw error;
      loadCalls();
    } catch (error) {
      console.error('Error updating lead status:', error);
      alert('Failed to update lead status');
    }
  };

  // Bulk selection handlers
  const toggleSelectCall = (callId: string) => {
    setSelectedCalls(prev => {
      const newSet = new Set(prev);
      if (newSet.has(callId)) {
        newSet.delete(callId);
      } else {
        newSet.add(callId);
      }
      return newSet;
    });
  };

  const toggleSelectAll = (callIds: string[]) => {
    setSelectedCalls(prev => {
      const allSelected = callIds.every(id => prev.has(id));
      if (allSelected) {
        // Deselect all
        const newSet = new Set(prev);
        callIds.forEach(id => newSet.delete(id));
        return newSet;
      } else {
        // Select all
        return new Set([...Array.from(prev), ...callIds]);
      }
    });
  };

  const clearSelection = () => {
    setSelectedCalls(new Set());
  };

  // Bulk update booking status
  const handleBulkBookingStatusUpdate = async (newStatus: string, noReason?: string) => {
    if (selectedCalls.size === 0) return;
    
    const confirmMsg = `Update ${selectedCalls.size} call${selectedCalls.size > 1 ? 's' : ''} to "${newStatus === 'Yes' ? 'Booked' : newStatus === 'No' ? 'Not Booked' : newStatus}"?`;
    if (!confirm(confirmMsg)) return;

    setBulkUpdating(true);
    try {
      const updateData: Record<string, unknown> = {
        booking_status: newStatus || null,
        updated_by: profile?.id,
      };
      
      if (newStatus === 'No' && noReason) {
        updateData.no_booking_reason = noReason;
      } else if (newStatus !== 'No') {
        updateData.no_booking_reason = null;
      }

      const { error } = await supabase
        .from('calls')
        .update(updateData)
        .in('id', Array.from(selectedCalls));

      if (error) throw error;
      
      clearSelection();
      loadCalls();
    } catch (error) {
      console.error('Error bulk updating calls:', error);
      alert('Failed to update calls');
    } finally {
      setBulkUpdating(false);
    }
  };

  // Bulk delete (soft delete)
  const handleBulkDelete = async () => {
    if (selectedCalls.size === 0) return;
    
    if (!confirm(`Delete ${selectedCalls.size} call${selectedCalls.size > 1 ? 's' : ''}? This cannot be undone.`)) return;

    setBulkUpdating(true);
    try {
      const { error } = await supabase
        .from('calls')
        .update({ is_deleted: true, updated_by: profile?.id })
        .in('id', Array.from(selectedCalls));

      if (error) throw error;
      
      clearSelection();
      loadCalls();
    } catch (error) {
      console.error('Error deleting calls:', error);
      alert('Failed to delete calls');
    } finally {
      setBulkUpdating(false);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setQuickAddOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Updated to use dispatch path
  const handleRowClick = (callId: string, e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('a') || target.closest('[role="menuitem"]')) {
      return;
    }
    router.push(`/dashboard/dispatch/calls/${callId}`);
  };

  const renderCallRow = (call: Call) => {
    const isSelected = selectedCalls.has(call.id);
    
    return (
    <tr 
      key={call.id} 
      className={`hover:bg-gray-50 group cursor-pointer ${isSelected ? 'bg-emerald-50' : ''}`}
      onClick={(e) => handleRowClick(call.id, e)}
    >
      <td className="px-3 py-3" onClick={(e) => e.stopPropagation()}>
        <input
          type="checkbox"
          checked={isSelected}
          onChange={() => toggleSelectCall(call.id)}
          className="w-4 h-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
        />
      </td>
      <td className="px-4 py-3">
        <div className="text-gray-900 font-medium">
          {formatInEST(call.call_timestamp, 'MMM d, yyyy')}
        </div>
        <div className="text-xs text-gray-500">
          {formatInEST(call.call_timestamp, 'h:mm a')}
        </div>
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          {getCallTypeIcon(call.call_type)}
          <div>
            <div className="font-medium text-gray-900 flex items-center gap-2">
              {call.caller_name || 'Unknown'}
              <ExternalLink className="h-3 w-3 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            {call.phone && (
              <span className="text-xs text-blue-600">
                {formatPhoneDisplay(call.phone)}
              </span>
            )}
          </div>
        </div>
        {call.customer && (
          <div className="mt-1">
            <Badge variant="outline" className="text-xs">
              <User className="h-3 w-3 mr-1" />
              {call.customer.first_name} {call.customer.last_name}
            </Badge>
          </div>
        )}
      </td>
      <td className="px-4 py-3">
        {call.assigned_user?.full_name || (
          <span className="text-gray-400">Unassigned</span>
        )}
      </td>
      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="cursor-pointer">
              {getLeadStatusBadge(call.lead_status)}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem onClick={() => handleQuickLeadStatusUpdate(call.id, 'Qualified')}>
              <CheckCircle2 className="h-4 w-4 mr-2 text-emerald-600" />
              Qualified
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleQuickLeadStatusUpdate(call.id, 'Unqualified')}>
              <XCircle className="h-4 w-4 mr-2 text-orange-600" />
              Unqualified
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleQuickLeadStatusUpdate(call.id, 'Pre Appointment Call')}>
              <User className="h-4 w-4 mr-2 text-blue-600" />
              Pre Appointment Call
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => handleQuickLeadStatusUpdate(call.id, 'Spam')}>
              <Ban className="h-4 w-4 mr-2 text-red-600" />
              Spam
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleQuickLeadStatusUpdate(call.id, 'Other')}>
              <Phone className="h-4 w-4 mr-2 text-gray-500" />
              Other
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </td>
      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="cursor-pointer">
              {getBookingStatusBadge(call.booking_status, call.no_booking_reason)}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem onClick={() => handleQuickBookingStatusUpdate(call.id, 'Yes')}>
              <Calendar className="h-4 w-4 mr-2 text-green-600" />
              Yes - Booked
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => handleQuickBookingStatusUpdate(call.id, 'Follow Up 1')}>
              <Clock className="h-4 w-4 mr-2 text-blue-600" />
              Follow Up 1
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleQuickBookingStatusUpdate(call.id, 'Follow Up 2')}>
              <Clock className="h-4 w-4 mr-2 text-blue-600" />
              Follow Up 2
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleQuickBookingStatusUpdate(call.id, 'Follow Up 3')}>
              <Clock className="h-4 w-4 mr-2 text-amber-600" />
              Follow Up 3
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleQuickBookingStatusUpdate(call.id, 'Follow Up 4')}>
              <Clock className="h-4 w-4 mr-2 text-orange-600" />
              Follow Up 4
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => handleQuickBookingStatusUpdate(call.id, 'No', 'Price')}>
              <XCircle className="h-4 w-4 mr-2 text-red-600" />
              No - Price
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleQuickBookingStatusUpdate(call.id, 'No', 'Not available')}>
              <XCircle className="h-4 w-4 mr-2 text-red-600" />
              No - Not available
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleQuickBookingStatusUpdate(call.id, 'No', 'Went to competitor')}>
              <XCircle className="h-4 w-4 mr-2 text-red-600" />
              No - Went to competitor
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleQuickBookingStatusUpdate(call.id, 'No', 'No Reason')}>
              <XCircle className="h-4 w-4 mr-2 text-red-600" />
              No - No Reason
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => handleQuickBookingStatusUpdate(call.id, '')}>
              <Phone className="h-4 w-4 mr-2 text-gray-400" />
              Clear Status
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </td>
      <td className="px-4 py-3">
        {call.followup_at ? (
          <div className="flex items-center gap-1 text-gray-600">
            <Clock className="h-3 w-3" />
            {formatInEST(call.followup_at, 'MMM d')}
          </div>
        ) : (
          <span className="text-gray-400">-</span>
        )}
      </td>
      <td className="px-4 py-3 max-w-[200px]">
        <p className="text-gray-600 truncate" title={call.notes || ''}>
          {call.notes || '-'}
        </p>
        {call.tags && call.tags.length > 0 && (
          <div className="flex gap-1 mt-1 flex-wrap">
            {call.tags.slice(0, 2).map(tag => (
              <Badge key={tag} variant="secondary" className="text-xs">
                {tag}
              </Badge>
            ))}
            {call.tags.length > 2 && (
              <Badge variant="secondary" className="text-xs">
                +{call.tags.length - 2}
              </Badge>
            )}
          </div>
        )}
      </td>
      <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100 transition-opacity">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => router.push(`/dashboard/dispatch/calls/${call.id}`)}>
              <ExternalLink className="h-4 w-4 mr-2" />
              View Details
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setEditingCall(call)}>
              <Edit2 className="h-4 w-4 mr-2" />
              Quick Edit
            </DropdownMenuItem>
            {call.phone && (
              <DropdownMenuItem asChild>
                <a href={`tel:${call.phone}`}>
                  <Phone className="h-4 w-4 mr-2" />
                  Call
                </a>
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem 
              onClick={() => handleDelete(call.id)}
              className="text-red-600"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </td>
    </tr>
    );
  };

  const renderCallsTable = (callsList: Call[]) => {
    if (callsList.length === 0) {
      return (
        <div className="py-12 text-center">
          <Phone className="h-12 w-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900">No calls found</h3>
          <p className="text-gray-500 mt-1">
            {calls.length === 0 
              ? 'Start logging calls to track your interactions'
              : 'No calls match the current filters'}
          </p>
          <Button 
            className="mt-4 bg-green-600 hover:bg-green-700"
            onClick={() => setQuickAddOpen(true)}
          >
            <Plus className="h-4 w-4 mr-2" />
            Log Call
          </Button>
        </div>
      );
    }

    const callIds = callsList.map(c => c.id);
    const allSelected = callIds.length > 0 && callIds.every(id => selectedCalls.has(id));
    const someSelected = callIds.some(id => selectedCalls.has(id));

    return (
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b bg-gray-50">
            <tr>
              <th className="px-3 py-3 w-10">
                <input
                  type="checkbox"
                  checked={allSelected}
                  ref={(el) => {
                    if (el) el.indeterminate = someSelected && !allSelected;
                  }}
                  onChange={() => toggleSelectAll(callIds)}
                  className="w-4 h-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                />
              </th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Date/Time</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Caller</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Assigned</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Lead</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Booking</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Follow-up</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Notes</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {callsList.map(call => renderCallRow(call))}
          </tbody>
        </table>
      </div>
    );
  };

  const getTabCount = (tabKey: string) => {
    if (tabKey === 'all') return stats.total;
    if (tabKey === 'notSet') return stats.notSet;
    if (tabKey === 'booked') return stats.booked;
    if (tabKey === 'notBooked') return stats.notBooked;
    if (tabKey === 'followUp') return stats.followUp;
    return 0;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Call Log</h1>
          <p className="text-gray-600 mt-1">Track and manage phone interactions</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => setImportOpen(true)}
          >
            <Upload className="h-4 w-4 mr-2" />
            Import
          </Button>
          <Button
            variant="outline"
            onClick={handleExport}
          >
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          <Button 
            onClick={() => setQuickAddOpen(true)}
            className="bg-green-600 hover:bg-green-700"
          >
            <Plus className="h-4 w-4 mr-2" />
            Log Call
            <kbd className="ml-2 text-xs bg-green-700/50 px-1.5 py-0.5 rounded hidden sm:inline">⌘K</kbd>
          </Button>
        </div>
      </div>

      {/* Filters Bar */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search by name, phone, or notes..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            <div className="flex gap-2 items-center">
              <Calendar className="h-4 w-4 text-gray-400" />
              <Input
                type="date"
                value={dateRange.start}
                onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
                className="w-36"
              />
              <span className="text-gray-400">to</span>
              <Input
                type="date"
                value={dateRange.end}
                onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
                className="w-36"
              />
            </div>

            <select
              value={filterAssigned}
              onChange={(e) => setFilterAssigned(e.target.value)}
              className="px-3 py-2 border rounded-md text-sm"
            >
              <option value="all">All Reps</option>
              {teamMembers.map(member => (
                <option key={member.id} value={member.id}>
                  {member.full_name || member.email}
                </option>
              ))}
            </select>

            <Button variant="ghost" size="icon" onClick={loadCalls}>
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Booking Rate Performance Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5 text-emerald-600" />
            Booking Rate Performance
            {filterAssigned !== 'all' && (
              <Badge variant="outline" className="ml-2">
                {teamMembers.find(m => m.id === filterAssigned)?.full_name || 'Selected User'}
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-4 p-3 bg-slate-50 rounded-lg border border-slate-200">
            <div className="flex items-center gap-4 flex-wrap">
              <label className="text-sm font-medium text-slate-700">Date Range:</label>
              <div className="flex items-center gap-2">
                <label className="text-xs text-slate-500">From:</label>
                <Input
                  type="date"
                  value={bookingRateDateRange.start}
                  onChange={(e) => setBookingRateDateRange(prev => ({ ...prev, start: e.target.value }))}
                  className="w-40"
                />
              </div>
              <div className="flex items-center gap-2">
                <label className="text-xs text-slate-500">To:</label>
                <Input
                  type="date"
                  value={bookingRateDateRange.end}
                  onChange={(e) => setBookingRateDateRange(prev => ({ ...prev, end: e.target.value }))}
                  className="w-40"
                />
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const today = new Date().toISOString().split('T')[0];
                  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
                  setBookingRateDateRange({ start: thirtyDaysAgo, end: today });
                }}
                className="text-xs"
              >
                Last 30 Days
              </Button>
            </div>
          </div>

          {loadingBookingRate ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
            </div>
          ) : bookingRateStats ? (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="p-4 bg-gradient-to-br from-emerald-50 to-teal-50 rounded-xl border border-emerald-200">
                <div className="flex items-center gap-2 mb-2">
                  <Target className="w-5 h-5 text-emerald-600" />
                  <p className="text-xs font-semibold uppercase tracking-wide text-emerald-600">Booking Rate</p>
                </div>
                <p className="text-3xl font-bold text-emerald-700">
                  {bookingRateStats.bookingRate.toFixed(1)}%
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {bookingRateStats.bookedCalls} booked / {bookingRateStats.totalCalls} qualified
                </p>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                <div className="flex items-center gap-2 mb-2">
                  <Phone className="w-4 h-4 text-slate-500" />
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Qualified Calls</p>
                </div>
                <p className="text-2xl font-bold text-slate-900">{bookingRateStats.totalCalls}</p>
                <p className="text-xs text-slate-500 mt-1">
                  {bookingRateDateRange.start} to {bookingRateDateRange.end}
                </p>
              </div>

              <div className="p-4 bg-green-50 rounded-xl border border-green-200">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 className="w-4 h-4 text-green-600" />
                  <p className="text-xs font-semibold uppercase tracking-wide text-green-600">Booked</p>
                </div>
                <p className="text-2xl font-bold text-green-700">{bookingRateStats.bookedCalls}</p>
              </div>

              <div className="p-4 bg-red-50 rounded-xl border border-red-200">
                <div className="flex items-center gap-2 mb-2">
                  <XCircle className="w-4 h-4 text-red-600" />
                  <p className="text-xs font-semibold uppercase tracking-wide text-red-600">Not Booked</p>
                </div>
                <p className="text-2xl font-bold text-red-700">{bookingRateStats.notBookedCalls}</p>
                {bookingRateStats.pendingCalls > 0 && (
                  <p className="text-xs text-slate-500 mt-1">
                    {bookingRateStats.pendingCalls} pending
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-slate-500">
              No data available for selected date range
            </div>
          )}
        </CardContent>
      </Card>

      {/* Bulk Action Bar */}
      {selectedCalls.size > 0 && (
        <Card className="border-emerald-200 bg-emerald-50">
          <CardContent className="py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Badge variant="secondary" className="bg-emerald-100 text-emerald-700">
                  {selectedCalls.size} selected
                </Badge>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearSelection}
                  className="text-slate-500"
                >
                  Clear selection
                </Button>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-slate-600 mr-2">Set status:</span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleBulkBookingStatusUpdate('Yes')}
                  disabled={bulkUpdating}
                  className="border-green-300 text-green-700 hover:bg-green-50"
                >
                  <CheckCircle2 className="h-4 w-4 mr-1" />
                  Booked
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleBulkBookingStatusUpdate('No', 'No Reason')}
                  disabled={bulkUpdating}
                  className="border-red-300 text-red-700 hover:bg-red-50"
                >
                  <XCircle className="h-4 w-4 mr-1" />
                  Not Booked
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button size="sm" variant="outline" disabled={bulkUpdating}>
                      <Clock className="h-4 w-4 mr-1" />
                      Follow Up
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem onClick={() => handleBulkBookingStatusUpdate('Follow Up 1')}>
                      Follow Up 1
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleBulkBookingStatusUpdate('Follow Up 2')}>
                      Follow Up 2
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleBulkBookingStatusUpdate('Follow Up 3')}>
                      Follow Up 3
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleBulkBookingStatusUpdate('Follow Up 4')}>
                      Follow Up 4
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                <div className="border-l border-slate-300 h-6 mx-2" />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleBulkDelete}
                  disabled={bulkUpdating}
                  className="border-red-300 text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4 mr-1" />
                  Delete
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Status Tabs */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-green-600" />
        </div>
      ) : (
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="bg-white border p-1 h-auto flex-wrap">
            {Object.entries(BOOKING_STATUS_CONFIG).map(([tabKey, config]) => {
              const count = getTabCount(tabKey);
              const Icon = config.icon;
              return (
                <TabsTrigger
                  key={tabKey}
                  value={tabKey}
                  className={`data-[state=active]:${config.color} flex items-center gap-2 px-4 py-2`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{config.label}</span>
                  <Badge variant="secondary" className="ml-1 text-xs">
                    {count}
                  </Badge>
                </TabsTrigger>
              );
            })}
          </TabsList>

          {Object.keys(BOOKING_STATUS_CONFIG).map((tabKey) => (
            <TabsContent key={tabKey} value={tabKey} className="mt-4">
              <Card>
                <CardContent className="p-0">
                  {renderCallsTable(getFilteredCalls(tabKey))}
                </CardContent>
              </Card>
            </TabsContent>
          ))}
        </Tabs>
      )}

      {/* Quick Add Modal */}
      <QuickAddCallModal
        open={quickAddOpen}
        onOpenChange={setQuickAddOpen}
        teamMembers={teamMembers}
        onSuccess={() => {
          setQuickAddOpen(false);
          loadCalls();
        }}
      />

      {/* Edit Modal */}
      {editingCall && (
        <CallEditModal
          call={editingCall}
          open={!!editingCall}
          onOpenChange={(open) => !open && setEditingCall(null)}
          teamMembers={teamMembers}
          onSuccess={() => {
            setEditingCall(null);
            loadCalls();
          }}
        />
      )}

      {/* Import Modal */}
      <CallImportModal
        open={importOpen}
        onOpenChange={setImportOpen}
        onSuccess={() => {
          setImportOpen(false);
          loadCalls();
        }}
      />
    </div>
  );
}

