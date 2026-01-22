'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { PageHeader, DataCard } from '@/components/ops';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { 
  Calendar,
  Clock, 
  Phone,
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths, isToday, isPast } from 'date-fns';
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
  assigned_to: string | null;
}

export default function FollowUpsCalendarPage() {
  const { profile } = useAuth();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [followUps, setFollowUps] = useState<FollowUpCall[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  useEffect(() => {
    if (profile?.organization_id) {
      loadFollowUps();
      
      // Set up real-time subscription
      const channel = supabase
        .channel('followups-calendar-changes')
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
  }, [profile?.organization_id, currentMonth]);

  const loadFollowUps = async () => {
    if (!profile?.organization_id) return;
    
    setLoading(true);
    try {
      const monthStart = startOfMonth(currentMonth);
      const monthEnd = endOfMonth(currentMonth);

      const { data, error } = await supabase
        .from('calls')
        .select('id, caller_name, phone, followup_at, booking_status, lead_status, notes, assigned_to')
        .eq('organization_id', profile.organization_id)
        .eq('is_deleted', false)
        .not('followup_at', 'is', null)
        .gte('followup_at', monthStart.toISOString())
        .lte('followup_at', monthEnd.toISOString())
        .order('followup_at', { ascending: true });

      if (error) throw error;
      setFollowUps(data || []);
    } catch (error) {
      console.error('Error loading follow-ups:', error);
    } finally {
      setLoading(false);
    }
  };

  const getFollowUpsForDate = (date: Date) => {
    return followUps.filter(f => {
      const followupDate = new Date(f.followup_at);
      return isSameDay(followupDate, date);
    });
  };

  const monthDays = eachDayOfInterval({
    start: startOfMonth(currentMonth),
    end: endOfMonth(currentMonth),
  });

  // Add days from previous/next month to fill the calendar grid
  const firstDay = monthDays[0];
  const lastDay = monthDays[monthDays.length - 1];
  const startPadding = firstDay.getDay(); // 0 = Sunday, 6 = Saturday
  const endPadding = 6 - lastDay.getDay();

  const allDays: (Date | null)[] = [
    ...Array(startPadding).fill(null),
    ...monthDays,
    ...Array(endPadding).fill(null),
  ];

  const overdueCount = followUps.filter(f => isPast(new Date(f.followup_at))).length;
  const todayCount = followUps.filter(f => isToday(new Date(f.followup_at))).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Follow-ups Calendar"
        subtitle="View and manage scheduled call follow-ups"
        badge={
          (overdueCount > 0 || todayCount > 0) && (
            <div className="flex gap-2">
              {overdueCount > 0 && (
                <Badge variant="destructive">
                  {overdueCount} Overdue
                </Badge>
              )}
              {todayCount > 0 && (
                <Badge className="bg-amber-100 text-amber-700 border-0">
                  {todayCount} Today
                </Badge>
              )}
            </div>
          )
        }
      />

      {/* Calendar Navigation */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between mb-6">
            <Button
              variant="outline"
              size="icon"
              onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <h2 className="text-xl font-semibold text-slate-900">
              {format(currentMonth, 'MMMM yyyy')}
            </h2>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          {/* Calendar Grid */}
          <div className="grid grid-cols-7 gap-2">
            {/* Day Headers */}
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
              <div key={day} className="text-center text-xs font-semibold text-slate-500 py-2">
                {day}
              </div>
            ))}

            {/* Calendar Days */}
            {allDays.map((day, idx) => {
              if (!day) {
                return <div key={`empty-${idx}`} className="h-24" />;
              }

              const dayFollowUps = getFollowUpsForDate(day);
              const isCurrentMonth = isSameMonth(day, currentMonth);
              const isCurrentDay = isToday(day);
              const isPastDay = isPast(day) && !isCurrentDay;
              const hasOverdue = dayFollowUps.some(f => isPast(new Date(f.followup_at)));

              return (
                <button
                  key={day.toISOString()}
                  onClick={() => setSelectedDate(day)}
                  className={`
                    h-24 p-1.5 rounded-lg border text-left transition-all
                    ${!isCurrentMonth ? 'opacity-30' : ''}
                    ${isCurrentDay ? 'border-emerald-500 bg-emerald-50' : 'border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/30'}
                    ${hasOverdue && isCurrentMonth ? 'border-red-300 bg-red-50' : ''}
                    ${selectedDate && isSameDay(day, selectedDate) ? 'ring-2 ring-emerald-500' : ''}
                  `}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className={`
                      text-xs font-medium
                      ${isCurrentDay ? 'text-emerald-700' : isPastDay ? 'text-slate-400' : 'text-slate-600'}
                    `}>
                      {format(day, 'd')}
                    </span>
                    {dayFollowUps.length > 0 && (
                      <Badge 
                        variant={hasOverdue ? 'destructive' : 'secondary'} 
                        className="text-[10px] h-4 px-1"
                      >
                        {dayFollowUps.length}
                      </Badge>
                    )}
                  </div>
                  <div className="space-y-0.5">
                    {dayFollowUps.slice(0, 2).map(followUp => (
                      <div
                        key={followUp.id}
                        className={`
                          text-[10px] px-1 py-0.5 rounded truncate
                          ${isPast(new Date(followUp.followup_at)) 
                            ? 'bg-red-100 text-red-700' 
                            : 'bg-blue-100 text-blue-700'
                          }
                        `}
                        title={followUp.caller_name || 'Unknown'}
                      >
                        {followUp.caller_name || 'Unknown'}
                      </div>
                    ))}
                    {dayFollowUps.length > 2 && (
                      <div className="text-[10px] text-slate-500 px-1">
                        +{dayFollowUps.length - 2} more
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Selected Date Details */}
      {selectedDate && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-900">
                {format(selectedDate, 'EEEE, MMMM d, yyyy')}
              </h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedDate(null)}
              >
                Close
              </Button>
            </div>
            {getFollowUpsForDate(selectedDate).length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                <Calendar className="h-8 w-8 mx-auto mb-2 text-slate-300" />
                <p>No follow-ups scheduled for this date</p>
              </div>
            ) : (
              <div className="space-y-3">
                {getFollowUpsForDate(selectedDate).map(followUp => {
                  const isOverdue = isPast(new Date(followUp.followup_at));
                  
                  return (
                    <Link
                      key={followUp.id}
                      href={`/dashboard/calls/${followUp.id}`}
                      className="block p-4 rounded-lg border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50 transition-all"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            {isOverdue ? (
                              <Badge variant="destructive" className="text-xs">
                                Overdue
                              </Badge>
                            ) : (
                              <Badge className="bg-blue-100 text-blue-700 border-0 text-xs">
                                {format(new Date(followUp.followup_at), 'h:mm a')}
                              </Badge>
                            )}
                            {followUp.booking_status && (
                              <Badge variant="outline" className="text-xs">
                                {followUp.booking_status}
                              </Badge>
                            )}
                          </div>
                          <p className="font-medium text-slate-900">
                            {followUp.caller_name || 'Unknown Caller'}
                          </p>
                          {followUp.phone && (
                            <p className="text-sm text-blue-600 mt-0.5">
                              <Phone className="h-3 w-3 inline mr-1" />
                              {formatPhoneDisplay(followUp.phone)}
                            </p>
                          )}
                          {followUp.notes && (
                            <p className="text-sm text-slate-600 mt-2 line-clamp-2">
                              {followUp.notes}
                            </p>
                          )}
                        </div>
                        <ChevronRight className="h-5 w-5 text-slate-400 flex-shrink-0" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

