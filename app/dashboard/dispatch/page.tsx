'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { PageHeader } from '@/components/ops';
import Link from 'next/link';
import { 
  PhoneCall, 
  Calendar, 
  BookOpen, 
  ArrowRight,
  Clock,
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  ChevronDown,
  ChevronUp,
  Square,
  CheckSquare,
  FileText,
} from 'lucide-react';

// Helper to get EST timezone offset (handles DST)
function getESTOffset(): string {
  const month = new Date().getMonth();
  // DST: March-November is EDT (-04:00), otherwise EST (-05:00)
  if (month >= 2 && month <= 10) {
    return '-04:00';
  }
  return '-05:00';
}

// Get today's date in EST
function getTodayEST(): string {
  const now = new Date();
  const offset = getESTOffset();
  // Get current time in EST
  const estTime = new Date(now.toLocaleString('en-US', { timeZone: 'America/New_York' }));
  return estTime.toISOString().split('T')[0];
}

// Get start/end of day in EST as ISO string for database queries
function getESTDayStart(dateStr: string): string {
  return `${dateStr}T00:00:00${getESTOffset()}`;
}

function getESTDayEnd(dateStr: string): string {
  return `${dateStr}T23:59:59${getESTOffset()}`;
}

const DAILY_TASKS = [
  'Check OneStep to see if the crew is on time',
  'Review clock in / clock out - Adjust to 7:30am if needed',
  'Frequently review emails',
  'Check for missed calls from overnight',
  'Check Workiz for correct status, payment information, and photo',
  'Follow up calls with past customers',
  'Follow up calls',
  'Consistently update call log',
  'Reply to Google Reviews',
  'Review daily cogs - update if needed',
  'Review time on job versus price paid - Report if off',
  'Review job photos versus price paid - Report if off',
  'Review courtesy calls by crew - Report if off',
  'Frequently check if crew is on time',
  'Call booking requests within 60 seconds',
];

const WEEKLY_TASKS = [
  'Post 2 Google Posts',
  'Ask crew for 2 photos (of them or big crazy job) for Google Posts',
  'Final review of time sheet, COGS, Workiz, Call log',
  '1 suggestion to improve the business',
  'Check Workiz for correct status, payment information, and photo',
];

export default function DispatchPage() {
  const { profile } = useAuth();
  const [stats, setStats] = useState({
    todayCalls: 0,
    pendingFollowups: 0,
    overdueFollowups: 0,
    todayBookings: 0,
  });
  const [loading, setLoading] = useState(true);
  const [showTasks, setShowTasks] = useState(true);
  const [completedTasks, setCompletedTasks] = useState<Set<string>>(new Set());

  const toggleTask = (task: string) => {
    setCompletedTasks(prev => {
      const newSet = new Set(prev);
      if (newSet.has(task)) {
        newSet.delete(task);
      } else {
        newSet.add(task);
      }
      return newSet;
    });
  };

  useEffect(() => {
    if (profile?.organization_id) {
      loadStats();
    }
  }, [profile?.organization_id]);

  const loadStats = async () => {
    try {
      const today = getTodayEST();
      const now = new Date().toISOString();

      // Today's calls (using EST day boundaries)
      const { count: todayCalls } = await supabase
        .from('calls')
        .select('*', { count: 'exact', head: true })
        .eq('organization_id', profile?.organization_id)
        .eq('is_deleted', false)
        .gte('call_timestamp', getESTDayStart(today))
        .lte('call_timestamp', getESTDayEnd(today));

      // Pending follow-ups (future, not yet booked)
      const { count: pendingFollowups } = await supabase
        .from('calls')
        .select('*', { count: 'exact', head: true })
        .eq('organization_id', profile?.organization_id)
        .eq('is_deleted', false)
        .not('followup_at', 'is', null)
        .gte('followup_at', now)
        .neq('booking_status', 'Yes');

      // Overdue follow-ups (past, not yet booked)
      const { count: overdueFollowups } = await supabase
        .from('calls')
        .select('*', { count: 'exact', head: true })
        .eq('organization_id', profile?.organization_id)
        .eq('is_deleted', false)
        .not('followup_at', 'is', null)
        .lt('followup_at', now)
        .neq('booking_status', 'Yes');

      // Today's bookings (booking_status is 'Yes', not 'Booked')
      const { count: todayBookings } = await supabase
        .from('calls')
        .select('*', { count: 'exact', head: true })
        .eq('organization_id', profile?.organization_id)
        .eq('is_deleted', false)
        .eq('booking_status', 'Yes')
        .gte('call_timestamp', getESTDayStart(today))
        .lte('call_timestamp', getESTDayEnd(today));

      setStats({
        todayCalls: todayCalls || 0,
        pendingFollowups: pendingFollowups || 0,
        overdueFollowups: overdueFollowups || 0,
        todayBookings: todayBookings || 0,
      });
    } catch (err) {
      console.error('Error loading dispatch stats:', err);
    } finally {
      setLoading(false);
    }
  };

  const sections = [
    {
      href: '/dashboard/dispatch/calls',
      title: 'Call Log',
      description: 'Log and manage incoming calls, track leads, and update booking status',
      icon: PhoneCall,
      color: 'bg-blue-500',
      stats: [
        { label: 'Today', value: stats.todayCalls },
        { label: 'Booked', value: stats.todayBookings },
      ],
    },
    {
      href: '/dashboard/dispatch/followups',
      title: 'Follow-ups',
      description: 'Calendar view of scheduled follow-up calls and reminders',
      icon: Calendar,
      color: 'bg-amber-500',
      stats: [
        { label: 'Pending', value: stats.pendingFollowups },
        { label: 'Overdue', value: stats.overdueFollowups, alert: stats.overdueFollowups > 0 },
      ],
    },
    {
      href: '/dashboard/dispatch/playbook',
      title: 'Playbook',
      description: 'Call scripts, pricing guides, FAQ, and objection handling',
      icon: BookOpen,
      color: 'bg-emerald-500',
      stats: [],
    },
    {
      href: '/dashboard/dispatch/guides',
      title: 'Guides',
      description: 'Step-by-step procedures for estimates, invoices, and common tasks',
      icon: FileText,
      color: 'bg-purple-500',
      stats: [],
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dispatch Center"
        subtitle="Manage calls, follow-ups, and access dispatch resources"
      />

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <PhoneCall className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{stats.todayCalls}</p>
              <p className="text-xs text-slate-500">Calls Today</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-100 rounded-lg">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{stats.todayBookings}</p>
              <p className="text-xs text-slate-500">Booked Today</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-100 rounded-lg">
              <Clock className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{stats.pendingFollowups}</p>
              <p className="text-xs text-slate-500">Pending Follow-ups</p>
            </div>
          </div>
        </div>
        <div className={`bg-white rounded-xl border p-4 ${stats.overdueFollowups > 0 ? 'border-red-200 bg-red-50' : 'border-slate-200'}`}>
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${stats.overdueFollowups > 0 ? 'bg-red-100' : 'bg-slate-100'}`}>
              <AlertCircle className={`w-5 h-5 ${stats.overdueFollowups > 0 ? 'text-red-600' : 'text-slate-500'}`} />
            </div>
            <div>
              <p className={`text-2xl font-bold ${stats.overdueFollowups > 0 ? 'text-red-700' : 'text-slate-900'}`}>
                {stats.overdueFollowups}
              </p>
              <p className="text-xs text-slate-500">Overdue</p>
            </div>
          </div>
        </div>
      </div>

      {/* Section Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {sections.map((section) => {
          const Icon = section.icon;
          return (
            <Link
              key={section.href}
              href={section.href}
              className="group bg-white rounded-xl border border-slate-200 p-6 hover:border-slate-300 hover:shadow-md transition-all"
            >
              <div className="flex items-start justify-between mb-4">
                <div className={`p-3 rounded-xl ${section.color} text-white`}>
                  <Icon className="w-6 h-6" />
                </div>
                <ArrowRight className="w-5 h-5 text-slate-300 group-hover:text-slate-500 group-hover:translate-x-1 transition-all" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900 mb-1">{section.title}</h3>
              <p className="text-sm text-slate-500 mb-4">{section.description}</p>
              {section.stats.length > 0 && (
                <div className="flex gap-4 pt-4 border-t border-slate-100">
                  {section.stats.map((stat, idx) => (
                    <div key={idx}>
                      <p className={`text-xl font-bold ${stat.alert ? 'text-red-600' : 'text-slate-900'}`}>
                        {stat.value}
                      </p>
                      <p className="text-xs text-slate-500">{stat.label}</p>
                    </div>
                  ))}
                </div>
              )}
            </Link>
          );
        })}
      </div>

      {/* Daily/Weekly Tasks Checklist */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <button
          onClick={() => setShowTasks(!showTasks)}
          className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-violet-100 rounded-lg">
              <ClipboardList className="w-5 h-5 text-violet-600" />
            </div>
            <div className="text-left">
              <h3 className="font-semibold text-slate-900">Daily/Weekly Tasks - Dispatch Coordinator</h3>
              <p className="text-sm text-slate-500">
                {completedTasks.size} of {DAILY_TASKS.length + WEEKLY_TASKS.length} tasks completed
              </p>
            </div>
          </div>
          {showTasks ? (
            <ChevronUp className="w-5 h-5 text-slate-400" />
          ) : (
            <ChevronDown className="w-5 h-5 text-slate-400" />
          )}
        </button>

        {showTasks && (
          <div className="border-t border-slate-100">
            {/* Daily Tasks */}
            <div className="p-4">
              <h4 className="font-semibold text-slate-900 mb-3">Daily</h4>
              <div className="space-y-2">
                {DAILY_TASKS.map((task) => (
                  <button
                    key={task}
                    onClick={() => toggleTask(task)}
                    className="w-full flex items-start gap-3 p-2 rounded-lg hover:bg-slate-50 transition-colors text-left"
                  >
                    {completedTasks.has(task) ? (
                      <CheckSquare className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                    ) : (
                      <Square className="w-5 h-5 text-slate-300 flex-shrink-0 mt-0.5" />
                    )}
                    <span className={`text-sm ${completedTasks.has(task) ? 'text-slate-400 line-through' : 'text-slate-700'}`}>
                      {task}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Weekly Tasks */}
            <div className="p-4 border-t border-slate-100">
              <h4 className="font-semibold text-slate-900 mb-3">Weekly</h4>
              <div className="space-y-2">
                {WEEKLY_TASKS.map((task) => (
                  <button
                    key={task}
                    onClick={() => toggleTask(task)}
                    className="w-full flex items-start gap-3 p-2 rounded-lg hover:bg-slate-50 transition-colors text-left"
                  >
                    {completedTasks.has(task) ? (
                      <CheckSquare className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                    ) : (
                      <Square className="w-5 h-5 text-slate-300 flex-shrink-0 mt-0.5" />
                    )}
                    <span className={`text-sm ${completedTasks.has(task) ? 'text-slate-400 line-through' : 'text-slate-700'}`}>
                      {task}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

