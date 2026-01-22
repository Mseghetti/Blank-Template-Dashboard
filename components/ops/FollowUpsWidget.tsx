'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Clock, 
  Phone, 
  Calendar,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { format, formatDistanceToNow, isToday, isTomorrow, isPast } from 'date-fns';
import Link from 'next/link';
import { formatPhoneDisplay } from '@/lib/phone-utils';

interface FollowUpCall {
  id: string;
  caller_name: string | null;
  phone: string | null;
  followup_at: string;
  booking_status: string | null;
  lead_status: string | null;
  notes: string | null;
}

export function FollowUpsWidget() {
  const { profile } = useAuth();
  const [followUps, setFollowUps] = useState<FollowUpCall[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (profile?.organization_id) {
      loadFollowUps();
      
      // Set up real-time subscription
      const channel = supabase
        .channel('followups-changes')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'calls',
            filter: `organization_id=eq.${profile.organization_id}`,
          },
          () => {
            loadFollowUps();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [profile?.organization_id]);

  const loadFollowUps = async () => {
    if (!profile?.organization_id) return;
    
    setLoading(true);
    try {
      const now = new Date();
      const sevenDaysFromNow = new Date(now);
      sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);

      const { data, error } = await supabase
        .from('calls')
        .select('id, caller_name, phone, followup_at, booking_status, lead_status, notes')
        .eq('organization_id', profile.organization_id)
        .eq('is_deleted', false)
        .not('followup_at', 'is', null)
        .gte('followup_at', now.toISOString())
        .lte('followup_at', sevenDaysFromNow.toISOString())
        .order('followup_at', { ascending: true })
        .limit(10);

      if (error) throw error;
      setFollowUps(data || []);
    } catch (error) {
      console.error('Error loading follow-ups:', error);
    } finally {
      setLoading(false);
    }
  };

  const getFollowUpStatus = (followupAt: string) => {
    const date = new Date(followupAt);
    if (isPast(date)) {
      return { label: 'Overdue', color: 'bg-red-100 text-red-700', icon: AlertCircle };
    }
    if (isToday(date)) {
      return { label: 'Today', color: 'bg-amber-100 text-amber-700', icon: Clock };
    }
    if (isTomorrow(date)) {
      return { label: 'Tomorrow', color: 'bg-blue-100 text-blue-700', icon: Calendar };
    }
    return { label: 'Upcoming', color: 'bg-gray-100 text-gray-600', icon: Calendar };
  };

  const overdueCount = followUps.filter(f => isPast(new Date(f.followup_at))).length;
  const todayCount = followUps.filter(f => isToday(new Date(f.followup_at))).length;

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Clock className="h-5 w-5 text-emerald-600" />
            Follow-ups
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (followUps.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Clock className="h-5 w-5 text-emerald-600" />
            Follow-ups
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6">
            <CheckCircle2 className="h-8 w-8 text-gray-300 mx-auto mb-2" />
            <p className="text-sm text-gray-500">No follow-ups scheduled</p>
            <p className="text-xs text-gray-400 mt-1">All caught up!</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Clock className="h-5 w-5 text-emerald-600" />
            Follow-ups
          </CardTitle>
          <Link href="/dashboard/calls?tab=followUp">
            <Button variant="ghost" size="sm" className="text-xs">
              View All
              <ChevronRight className="h-3 w-3 ml-1" />
            </Button>
          </Link>
        </div>
        {(overdueCount > 0 || todayCount > 0) && (
          <div className="flex gap-2 mt-2">
            {overdueCount > 0 && (
              <Badge variant="destructive" className="text-xs">
                {overdueCount} Overdue
              </Badge>
            )}
            {todayCount > 0 && (
              <Badge className="bg-amber-100 text-amber-700 border-0 text-xs">
                {todayCount} Today
              </Badge>
            )}
          </div>
        )}
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {followUps.slice(0, 5).map((call) => {
            const status = getFollowUpStatus(call.followup_at);
            const StatusIcon = status.icon;
            
            return (
              <Link
                key={call.id}
                href={`/dashboard/calls/${call.id}`}
                className="block p-3 rounded-lg border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50 transition-all group"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <StatusIcon className={`h-4 w-4 ${status.color.split(' ')[1]}`} />
                      <Badge className={`${status.color} border-0 text-xs`}>
                        {status.label}
                      </Badge>
                    </div>
                    <p className="font-medium text-slate-900 text-sm truncate">
                      {call.caller_name || 'Unknown Caller'}
                    </p>
                    {call.phone && (
                      <p className="text-xs text-blue-600 mt-0.5">
                        {formatPhoneDisplay(call.phone)}
                      </p>
                    )}
                    <p className="text-xs text-slate-500 mt-1">
                      {format(new Date(call.followup_at), 'MMM d, h:mm a')}
                      {!isPast(new Date(call.followup_at)) && (
                        <span className="ml-1">
                          ({formatDistanceToNow(new Date(call.followup_at), { addSuffix: true })})
                        </span>
                      )}
                    </p>
                    {call.booking_status && (
                      <Badge variant="outline" className="mt-1 text-xs">
                        {call.booking_status}
                      </Badge>
                    )}
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-emerald-600 transition-colors flex-shrink-0" />
                </div>
              </Link>
            );
          })}
        </div>
        {followUps.length > 5 && (
          <div className="mt-4 pt-3 border-t border-slate-200">
            <Link href="/dashboard/calls?tab=followUp">
              <Button variant="outline" size="sm" className="w-full">
                View {followUps.length - 5} more
              </Button>
            </Link>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

