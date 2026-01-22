'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { PageHeader, DataCard } from '@/components/ops';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import {
  Users,
  UserPlus,
  Clock,
  AlertTriangle,
  MoreVertical,
  Edit,
  Trash2,
  Phone,
  Mail,
  DollarSign,
  Calendar,
  CheckCircle,
  XCircle,
  AlertCircle,
  Award,
  FileText,
  Plus,
  TrendingUp,
  BarChart3,
  Banknote,
  Truck,
} from 'lucide-react';

interface PerformanceData {
  totalHours: number;
  totalRevenue: number;
  totalJobs: number;
  totalEarnings: number;
  totalTips: number;
  totalScrapBonus: number;
  avgRPH: number;
  effectiveHourlyRate: number;
  shiftsWorked: number;
  recentShifts: Array<{
    date: string;
    truck_num: number;
    revenue: number;
    hours: number;
    tips: number;
    role: 'driver' | 'helper';
  }>;
}

interface CrewMember {
  id: string;
  organization_id: string;
  user_id: string | null;
  name: string;
  short_name: string | null;
  role: string;
  phone: string | null;
  email: string | null;
  is_active: boolean;
  hourly_rate: number | null;
  hire_date: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  zip_code: string | null;
  created_at: string;
}

interface AttendanceRecord {
  id: string;
  crew_member_id: string;
  date: string;
  status: 'present' | 'absent' | 'late' | 'excused' | 'no_call_no_show';
  clock_in: string | null;
  clock_out: string | null;
  hours_worked: number | null;
  notes: string | null;
  crew_member?: CrewMember;
}

interface HRIncident {
  id: string;
  crew_member_id: string;
  incident_date: string;
  incident_type: 'warning' | 'violation' | 'write_up' | 'suspension' | 'commendation' | 'note';
  severity: 'minor' | 'moderate' | 'major' | 'critical' | null;
  category: string | null;
  title: string;
  description: string | null;
  action_taken: string | null;
  created_at: string;
  crew_member?: CrewMember;
}

const ROLE_OPTIONS = [
  { value: 'driver', label: 'Lead Tech / Driver' },
  { value: 'laborer', label: 'Junk Tech / Laborer' },
  { value: 'crew_lead', label: 'Crew Lead' },
  { value: 'supervisor', label: 'Supervisor' },
  { value: 'dispatch_coordinator', label: 'Dispatch Coordinator' },
  { value: 'dispatcher', label: 'Dispatcher' },
];

const ATTENDANCE_STATUS_OPTIONS = [
  { value: 'present', label: 'Present', color: 'bg-emerald-100 text-emerald-700' },
  { value: 'late', label: 'Late', color: 'bg-amber-100 text-amber-700' },
  { value: 'absent', label: 'Absent', color: 'bg-red-100 text-red-700' },
  { value: 'excused', label: 'Excused', color: 'bg-blue-100 text-blue-700' },
  { value: 'no_call_no_show', label: 'No Call/No Show', color: 'bg-red-200 text-red-800' },
];

const INCIDENT_TYPE_OPTIONS = [
  { value: 'warning', label: 'Warning', icon: AlertCircle, color: 'text-amber-600' },
  { value: 'violation', label: 'Violation', icon: AlertTriangle, color: 'text-red-600' },
  { value: 'write_up', label: 'Write-Up', icon: FileText, color: 'text-orange-600' },
  { value: 'suspension', label: 'Suspension', icon: XCircle, color: 'text-red-700' },
  { value: 'commendation', label: 'Commendation', icon: Award, color: 'text-emerald-600' },
  { value: 'note', label: 'Note', icon: FileText, color: 'text-slate-600' },
];

const INCIDENT_CATEGORY_OPTIONS = [
  'attendance',
  'performance',
  'safety',
  'conduct',
  'policy',
  'customer_complaint',
  'other',
];

export default function TeamPage() {
  const { profile } = useAuth();
  const [activeTab, setActiveTab] = useState('roster');
  const [crewMembers, setCrewMembers] = useState<CrewMember[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [incidents, setIncidents] = useState<HRIncident[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal states
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [showAttendanceModal, setShowAttendanceModal] = useState(false);
  const [showIncidentModal, setShowIncidentModal] = useState(false);
  const [showPerformanceModal, setShowPerformanceModal] = useState(false);
  const [editingMember, setEditingMember] = useState<CrewMember | null>(null);
  const [selectedMemberForPerformance, setSelectedMemberForPerformance] = useState<CrewMember | null>(null);
  const [performanceData, setPerformanceData] = useState<PerformanceData | null>(null);
  const [loadingPerformance, setLoadingPerformance] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  // Form states
  const [memberForm, setMemberForm] = useState({
    name: '',
    short_name: '',
    role: 'laborer',
    phone: '',
    email: '',
    hourly_rate: '',
    hire_date: '',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    address: '',
    city: '',
    state: '',
    zip_code: '',
  });

  const [attendanceForm, setAttendanceForm] = useState({
    crew_member_id: '',
    date: new Date().toISOString().split('T')[0],
    status: 'present',
    clock_in: '07:30',
    clock_out: '15:30',
    notes: '',
  });

  const [incidentForm, setIncidentForm] = useState({
    crew_member_id: '',
    incident_date: new Date().toISOString().split('T')[0],
    incident_type: 'warning',
    severity: 'minor',
    category: 'performance',
    title: '',
    description: '',
    action_taken: '',
  });

  useEffect(() => {
    if (profile?.organization_id) {
      loadData();
    }
  }, [profile?.organization_id]);

  const loadData = async () => {
    setLoading(true);
    await Promise.all([loadCrewMembers(), loadAttendance(), loadIncidents()]);
    setLoading(false);
  };

  const loadCrewMembers = async () => {
    const { data, error } = await supabase
      .from('crew_members')
      .select('*')
      .eq('organization_id', profile?.organization_id)
      .order('name');

    if (!error && data) {
      setCrewMembers(data);
    }
  };

  const loadAttendance = async () => {
    // Load attendance for the last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const { data, error } = await supabase
      .from('attendance_records')
      .select('*, crew_member:crew_members(*)')
      .eq('organization_id', profile?.organization_id)
      .gte('date', thirtyDaysAgo.toISOString().split('T')[0])
      .order('date', { ascending: false });

    if (!error && data) {
      setAttendance(data);
    }
  };

  const loadIncidents = async () => {
    const { data, error } = await supabase
      .from('hr_incidents')
      .select('*, crew_member:crew_members(*)')
      .eq('organization_id', profile?.organization_id)
      .order('incident_date', { ascending: false })
      .limit(100);

    if (!error && data) {
      setIncidents(data);
    }
  };

  // Load historical performance data for a crew member
  const loadPerformanceData = async (member: CrewMember) => {
    setSelectedMemberForPerformance(member);
    setShowPerformanceModal(true);
    setLoadingPerformance(true);
    setPerformanceData(null);

    try {
      // Get all daily entries where this person worked
      const searchName = (member.short_name || member.name).toLowerCase();
      
      const { data: entries, error } = await supabase
        .from('daily_entries')
        .select('*')
        .eq('organization_id', profile?.organization_id)
        .eq('is_submitted', true)
        .order('entry_date', { ascending: false });

      if (error || !entries) {
        setLoadingPerformance(false);
        return;
      }

      // Filter entries where this person worked (as driver or junk tech)
      const myEntries = entries.filter(entry => {
        const driver = (entry.driver || '').toLowerCase();
        const junkTech = (entry.junk_tech || '').toLowerCase();
        return driver.includes(searchName) || junkTech.includes(searchName);
      });

      if (myEntries.length === 0) {
        setPerformanceData({
          totalHours: 0,
          totalRevenue: 0,
          totalJobs: 0,
          totalEarnings: 0,
          totalTips: 0,
          totalScrapBonus: 0,
          avgRPH: 0,
          effectiveHourlyRate: 0,
          shiftsWorked: 0,
          recentShifts: [],
        });
        setLoadingPerformance(false);
        return;
      }

      // Calculate metrics
      let totalHours = 0;
      let totalRevenue = 0;
      let totalJobs = 0;
      let totalEarnings = 0;
      let totalTips = 0;
      let totalScrapBonus = 0;

      const BASE_HOURLY_RATE = 22;
      const COMMISSION_RATE = 0.22;
      const SCRAP_COMMISSION_RATE = 0.20;

      const recentShifts: PerformanceData['recentShifts'] = [];

      myEntries.forEach(entry => {
        const driver = (entry.driver || '').toLowerCase();
        const junkTech = (entry.junk_tech || '').toLowerCase();
        const isDriver = driver.includes(searchName);
        
        const leadTechCount = entry.lead_tech_count || 1;
        const junkTechCount = entry.junk_tech_count || 1;
        const totalCrewCount = leadTechCount + junkTechCount;

        // Get this person's hours
        let myHours = 0;
        if (isDriver) {
          myHours = Number(entry.driver_hours) || 0;
        } else {
          myHours = Number(entry.helper_hours) || 0;
        }
        totalHours += myHours;

        // Calculate RPH and commission
        const shiftTotalHours = (Number(entry.driver_hours) || 0) + (Number(entry.helper_hours) || 0);
        const shiftRevenue = Number(entry.total_revenue) || 0;
        const crewRPH = shiftTotalHours > 0 ? shiftRevenue / shiftTotalHours : 0;
        const myRPH = crewRPH / totalCrewCount;
        
        const commissionPerHour = myRPH * COMMISSION_RATE;
        const baseWagePerHour = Math.max(BASE_HOURLY_RATE, commissionPerHour);

        // Scrap bonus
        const scrapRevenue = Number(entry.scrap_revenue) || 0;
        const myScrapBonus = (scrapRevenue * SCRAP_COMMISSION_RATE) / totalCrewCount;
        totalScrapBonus += myScrapBonus;

        // Tips
        const shiftTips = Number(entry.tips) || 0;
        const myTips = shiftTips / totalCrewCount;
        totalTips += myTips;

        // Calculate earnings
        const shiftEarnings = (baseWagePerHour * myHours) + myScrapBonus + myTips;
        totalEarnings += shiftEarnings;

        totalRevenue += shiftRevenue;
        totalJobs += Number(entry.total_jobs) || 0;

        // Add to recent shifts (limit to 10)
        if (recentShifts.length < 10) {
          recentShifts.push({
            date: entry.entry_date,
            truck_num: entry.truck_num,
            revenue: shiftRevenue,
            hours: myHours,
            tips: myTips,
            role: isDriver ? 'driver' : 'helper',
          });
        }
      });

      const avgRPH = totalHours > 0 ? totalRevenue / totalHours : 0;
      const effectiveHourlyRate = totalHours > 0 ? totalEarnings / totalHours : 0;

      setPerformanceData({
        totalHours,
        totalRevenue,
        totalJobs,
        totalEarnings,
        totalTips,
        totalScrapBonus,
        avgRPH,
        effectiveHourlyRate,
        shiftsWorked: myEntries.length,
        recentShifts,
      });
    } catch (err) {
      console.error('Error loading performance data:', err);
    } finally {
      setLoadingPerformance(false);
    }
  };

  // CRUD operations for crew members
  const saveMember = async () => {
    const memberData = {
      organization_id: profile?.organization_id,
      name: memberForm.name,
      short_name: memberForm.short_name || null,
      role: memberForm.role,
      phone: memberForm.phone || null,
      email: memberForm.email || null,
      hourly_rate: memberForm.hourly_rate ? parseFloat(memberForm.hourly_rate) : null,
      hire_date: memberForm.hire_date || null,
      emergency_contact_name: memberForm.emergency_contact_name || null,
      emergency_contact_phone: memberForm.emergency_contact_phone || null,
      address: memberForm.address || null,
      city: memberForm.city || null,
      state: memberForm.state || null,
      zip_code: memberForm.zip_code || null,
      is_active: true,
    };

    if (editingMember) {
      const { error } = await supabase
        .from('crew_members')
        .update(memberData)
        .eq('id', editingMember.id);

      if (!error) {
        loadCrewMembers();
        setShowMemberModal(false);
        resetMemberForm();
      }
    } else {
      const { error } = await supabase.from('crew_members').insert(memberData);

      if (!error) {
        loadCrewMembers();
        setShowMemberModal(false);
        resetMemberForm();
      }
    }
  };

  const deleteMember = async (id: string) => {
    if (!confirm('Are you sure you want to remove this team member?')) return;

    const { error } = await supabase
      .from('crew_members')
      .update({ is_active: false })
      .eq('id', id);

    if (!error) {
      loadCrewMembers();
    }
  };

  const toggleMemberStatus = async (member: CrewMember) => {
    const { error } = await supabase
      .from('crew_members')
      .update({ is_active: !member.is_active })
      .eq('id', member.id);

    if (!error) {
      loadCrewMembers();
    }
  };

  const resetMemberForm = () => {
    setMemberForm({
      name: '',
      short_name: '',
      role: 'laborer',
      phone: '',
      email: '',
      hourly_rate: '',
      hire_date: '',
      emergency_contact_name: '',
      emergency_contact_phone: '',
      address: '',
      city: '',
      state: '',
      zip_code: '',
    });
    setEditingMember(null);
  };

  const openEditMember = (member: CrewMember) => {
    setEditingMember(member);
    setMemberForm({
      name: member.name,
      short_name: member.short_name || '',
      role: member.role,
      phone: member.phone || '',
      email: member.email || '',
      hourly_rate: member.hourly_rate?.toString() || '',
      hire_date: member.hire_date || '',
      emergency_contact_name: member.emergency_contact_name || '',
      emergency_contact_phone: member.emergency_contact_phone || '',
      address: member.address || '',
      city: member.city || '',
      state: member.state || '',
      zip_code: member.zip_code || '',
    });
    setShowMemberModal(true);
  };

  // Attendance operations
  const saveAttendance = async () => {
    // Calculate hours worked
    let hoursWorked = null;
    if (attendanceForm.clock_in && attendanceForm.clock_out) {
      const [inH, inM] = attendanceForm.clock_in.split(':').map(Number);
      const [outH, outM] = attendanceForm.clock_out.split(':').map(Number);
      hoursWorked = (outH + outM / 60) - (inH + inM / 60);
      if (hoursWorked < 0) hoursWorked += 24; // Handle overnight shifts
    }

    const { error } = await supabase.from('attendance_records').upsert({
      organization_id: profile?.organization_id,
      crew_member_id: attendanceForm.crew_member_id,
      date: attendanceForm.date,
      status: attendanceForm.status,
      clock_in: attendanceForm.clock_in || null,
      clock_out: attendanceForm.clock_out || null,
      hours_worked: hoursWorked,
      notes: attendanceForm.notes || null,
    }, {
      onConflict: 'crew_member_id,date',
    });

    if (!error) {
      loadAttendance();
      setShowAttendanceModal(false);
      setAttendanceForm({
        crew_member_id: '',
        date: new Date().toISOString().split('T')[0],
        status: 'present',
        clock_in: '07:30',
        clock_out: '15:30',
        notes: '',
      });
    }
  };

  // Incident operations
  const saveIncident = async () => {
    const { error } = await supabase.from('hr_incidents').insert({
      organization_id: profile?.organization_id,
      crew_member_id: incidentForm.crew_member_id,
      incident_date: incidentForm.incident_date,
      incident_type: incidentForm.incident_type,
      severity: incidentForm.severity,
      category: incidentForm.category,
      title: incidentForm.title,
      description: incidentForm.description || null,
      action_taken: incidentForm.action_taken || null,
      created_by: profile?.id,
    });

    if (!error) {
      loadIncidents();
      setShowIncidentModal(false);
      setIncidentForm({
        crew_member_id: '',
        incident_date: new Date().toISOString().split('T')[0],
        incident_type: 'warning',
        severity: 'minor',
        category: 'performance',
        title: '',
        description: '',
        action_taken: '',
      });
    }
  };

  const deleteIncident = async (id: string) => {
    if (!confirm('Are you sure you want to delete this record?')) return;

    const { error } = await supabase.from('hr_incidents').delete().eq('id', id);

    if (!error) {
      loadIncidents();
    }
  };

  // Stats calculations
  const activeMembers = crewMembers.filter(m => m.is_active);
  const totalHoursThisMonth = attendance
    .filter(a => {
      const date = new Date(a.date);
      const now = new Date();
      return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
    })
    .reduce((sum, a) => sum + (a.hours_worked || 0), 0);

  const incidentCountThisMonth = incidents.filter(i => {
    const date = new Date(i.incident_date);
    const now = new Date();
    return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
  }).length;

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
        title="Team Management"
        subtitle="Manage crew members, attendance, and HR records"
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-100 rounded-lg">
              <Users className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{activeMembers.length}</p>
              <p className="text-xs text-slate-500">Active Members</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Clock className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{totalHoursThisMonth.toFixed(1)}</p>
              <p className="text-xs text-slate-500">Hours This Month</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-100 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{incidentCountThisMonth}</p>
              <p className="text-xs text-slate-500">Incidents This Month</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-violet-100 rounded-lg">
              <DollarSign className="w-5 h-5 text-violet-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">
                ${(activeMembers.reduce((sum, m) => sum + (m.hourly_rate || 0), 0) / (activeMembers.length || 1)).toFixed(2)}
              </p>
              <p className="text-xs text-slate-500">Avg Hourly Rate</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-slate-100">
          <TabsTrigger value="roster" className="flex items-center gap-2">
            <Users className="w-4 h-4" />
            Roster
          </TabsTrigger>
          <TabsTrigger value="attendance" className="flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            Attendance
          </TabsTrigger>
          <TabsTrigger value="hr" className="flex items-center gap-2">
            <FileText className="w-4 h-4" />
            HR Records
          </TabsTrigger>
        </TabsList>

        {/* ROSTER TAB */}
        <TabsContent value="roster" className="mt-4">
          <DataCard
            title="Team Roster"
            subtitle="Add, edit, and manage team members"
            headerAction={
              <Button
                onClick={() => {
                  resetMemberForm();
                  setShowMemberModal(true);
                }}
                className="bg-emerald-600 hover:bg-emerald-700"
              >
                <UserPlus className="w-4 h-4 mr-2" />
                Add Member
              </Button>
            }
            noPadding
          >
            <div className="divide-y divide-slate-100">
              {crewMembers.length === 0 ? (
                <div className="p-8 text-center text-slate-500">
                  No team members yet. Add your first team member to get started.
                </div>
              ) : (
                crewMembers.map((member) => (
                  <div
                    key={member.id}
                    className={`p-4 hover:bg-slate-50 ${!member.is_active ? 'opacity-50' : ''}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-slate-600 to-slate-700 flex items-center justify-center text-white font-semibold">
                          {member.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-medium text-slate-900">{member.name}</p>
                            {member.short_name && (
                              <span className="text-xs text-slate-400">({member.short_name})</span>
                            )}
                            {!member.is_active && (
                              <Badge variant="outline" className="text-red-600 border-red-200">
                                Inactive
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-3 mt-1 text-sm text-slate-500">
                            <span className="capitalize">{member.role.replace('_', ' ')}</span>
                            {member.hourly_rate && (
                              <>
                                <span>•</span>
                                <span className="text-emerald-600 font-medium">
                                  ${Number(member.hourly_rate).toFixed(2)}/hr
                                </span>
                              </>
                            )}
                            {member.phone && (
                              <>
                                <span>•</span>
                                <span className="flex items-center gap-1">
                                  <Phone className="w-3 h-3" />
                                  {member.phone}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm">
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => loadPerformanceData(member)}>
                            <BarChart3 className="w-4 h-4 mr-2" />
                            View Performance
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openEditMember(member)}>
                            <Edit className="w-4 h-4 mr-2" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => toggleMemberStatus(member)}>
                            {member.is_active ? (
                              <>
                                <XCircle className="w-4 h-4 mr-2" />
                                Deactivate
                              </>
                            ) : (
                              <>
                                <CheckCircle className="w-4 h-4 mr-2" />
                                Reactivate
                              </>
                            )}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => deleteMember(member.id)}
                            className="text-red-600"
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                ))
              )}
            </div>
          </DataCard>
        </TabsContent>

        {/* ATTENDANCE TAB */}
        <TabsContent value="attendance" className="mt-4">
          <DataCard
            title="Attendance Records"
            subtitle="Track daily attendance for team members"
            headerAction={
              <Button
                onClick={() => setShowAttendanceModal(true)}
                className="bg-emerald-600 hover:bg-emerald-700"
              >
                <Plus className="w-4 h-4 mr-2" />
                Log Attendance
              </Button>
            }
            noPadding
          >
            <div className="p-4 border-b border-slate-100">
              <Input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-48"
              />
            </div>
            <div className="divide-y divide-slate-100">
              {attendance.length === 0 ? (
                <div className="p-8 text-center text-slate-500">
                  No attendance records yet.
                </div>
              ) : (
                attendance
                  .filter(a => !selectedDate || a.date === selectedDate)
                  .slice(0, 50)
                  .map((record) => {
                    const statusConfig = ATTENDANCE_STATUS_OPTIONS.find(s => s.value === record.status);
                    return (
                      <div key={record.id} className="p-4 hover:bg-slate-50">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div>
                              <p className="font-medium text-slate-900">
                                {record.crew_member?.name || 'Unknown'}
                              </p>
                              <p className="text-sm text-slate-500">
                                {new Date(record.date).toLocaleDateString('en-US', {
                                  weekday: 'short',
                                  month: 'short',
                                  day: 'numeric',
                                })}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            {record.clock_in && record.clock_out && (
                              <span className="text-sm text-slate-500">
                                {record.clock_in} - {record.clock_out}
                                {record.hours_worked && (
                                  <span className="ml-2 font-medium">
                                    ({record.hours_worked.toFixed(1)}h)
                                  </span>
                                )}
                              </span>
                            )}
                            <Badge className={statusConfig?.color}>
                              {statusConfig?.label}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    );
                  })
              )}
            </div>
          </DataCard>
        </TabsContent>

        {/* HR RECORDS TAB */}
        <TabsContent value="hr" className="mt-4">
          <DataCard
            title="HR Incidents & Records"
            subtitle="Warnings, violations, and commendations"
            headerAction={
              <Button
                onClick={() => setShowIncidentModal(true)}
                className="bg-emerald-600 hover:bg-emerald-700"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Record
              </Button>
            }
            noPadding
          >
            <div className="divide-y divide-slate-100">
              {incidents.length === 0 ? (
                <div className="p-8 text-center text-slate-500">
                  No HR records yet.
                </div>
              ) : (
                incidents.map((incident) => {
                  const typeConfig = INCIDENT_TYPE_OPTIONS.find(t => t.value === incident.incident_type);
                  const Icon = typeConfig?.icon || FileText;
                  return (
                    <div key={incident.id} className="p-4 hover:bg-slate-50">
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-4">
                          <div className={`p-2 rounded-lg bg-slate-100 ${typeConfig?.color}`}>
                            <Icon className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="font-medium text-slate-900">{incident.title}</p>
                            <p className="text-sm text-slate-500">
                              {incident.crew_member?.name} •{' '}
                              {new Date(incident.incident_date).toLocaleDateString()}
                            </p>
                            {incident.description && (
                              <p className="text-sm text-slate-600 mt-1">{incident.description}</p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="capitalize">
                            {incident.incident_type.replace('_', ' ')}
                          </Badge>
                          {incident.severity && (
                            <Badge
                              variant="outline"
                              className={
                                incident.severity === 'critical'
                                  ? 'border-red-300 text-red-700'
                                  : incident.severity === 'major'
                                  ? 'border-orange-300 text-orange-700'
                                  : incident.severity === 'moderate'
                                  ? 'border-amber-300 text-amber-700'
                                  : 'border-slate-300 text-slate-600'
                              }
                            >
                              {incident.severity}
                            </Badge>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => deleteIncident(incident.id)}
                          >
                            <Trash2 className="w-4 h-4 text-slate-400" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </DataCard>
        </TabsContent>
      </Tabs>

      {/* ADD/EDIT MEMBER MODAL */}
      <Dialog open={showMemberModal} onOpenChange={setShowMemberModal}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingMember ? 'Edit Team Member' : 'Add Team Member'}</DialogTitle>
            <DialogDescription>
              {editingMember ? 'Update team member information' : 'Add a new team member to your roster'}
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-4">
            <div className="col-span-2 sm:col-span-1">
              <Label>Full Name *</Label>
              <Input
                value={memberForm.name}
                onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })}
                placeholder="John Smith"
              />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <Label>Short Name</Label>
              <Input
                value={memberForm.short_name}
                onChange={(e) => setMemberForm({ ...memberForm, short_name: e.target.value })}
                placeholder="John"
              />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <Label>Role *</Label>
              <Select
                value={memberForm.role}
                onValueChange={(v) => setMemberForm({ ...memberForm, role: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ROLE_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <Label>Hourly Rate ($)</Label>
              <Input
                type="number"
                step="0.01"
                value={memberForm.hourly_rate}
                onChange={(e) => setMemberForm({ ...memberForm, hourly_rate: e.target.value })}
                placeholder="22.00"
              />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <Label>Phone</Label>
              <Input
                value={memberForm.phone}
                onChange={(e) => setMemberForm({ ...memberForm, phone: e.target.value })}
                placeholder="(555) 123-4567"
              />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <Label>Email</Label>
              <Input
                type="email"
                value={memberForm.email}
                onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })}
                placeholder="john@example.com"
              />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <Label>Hire Date</Label>
              <Input
                type="date"
                value={memberForm.hire_date}
                onChange={(e) => setMemberForm({ ...memberForm, hire_date: e.target.value })}
              />
            </div>
            <div className="col-span-2">
              <p className="text-sm font-medium text-slate-700 mb-2">Emergency Contact</p>
              <div className="grid grid-cols-2 gap-4">
                <Input
                  value={memberForm.emergency_contact_name}
                  onChange={(e) =>
                    setMemberForm({ ...memberForm, emergency_contact_name: e.target.value })
                  }
                  placeholder="Contact Name"
                />
                <Input
                  value={memberForm.emergency_contact_phone}
                  onChange={(e) =>
                    setMemberForm({ ...memberForm, emergency_contact_phone: e.target.value })
                  }
                  placeholder="Contact Phone"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowMemberModal(false)}>
              Cancel
            </Button>
            <Button onClick={saveMember} disabled={!memberForm.name}>
              {editingMember ? 'Save Changes' : 'Add Member'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ATTENDANCE MODAL */}
      <Dialog open={showAttendanceModal} onOpenChange={setShowAttendanceModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Log Attendance</DialogTitle>
            <DialogDescription>Record attendance for a team member</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>Team Member *</Label>
              <Select
                value={attendanceForm.crew_member_id}
                onValueChange={(v) => setAttendanceForm({ ...attendanceForm, crew_member_id: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select team member" />
                </SelectTrigger>
                <SelectContent>
                  {activeMembers.map((member) => (
                    <SelectItem key={member.id} value={member.id}>
                      {member.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Date *</Label>
              <Input
                type="date"
                value={attendanceForm.date}
                onChange={(e) => setAttendanceForm({ ...attendanceForm, date: e.target.value })}
              />
            </div>
            <div>
              <Label>Status *</Label>
              <Select
                value={attendanceForm.status}
                onValueChange={(v) => setAttendanceForm({ ...attendanceForm, status: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ATTENDANCE_STATUS_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Clock In</Label>
                <Input
                  type="time"
                  value={attendanceForm.clock_in}
                  onChange={(e) => setAttendanceForm({ ...attendanceForm, clock_in: e.target.value })}
                />
              </div>
              <div>
                <Label>Clock Out</Label>
                <Input
                  type="time"
                  value={attendanceForm.clock_out}
                  onChange={(e) => setAttendanceForm({ ...attendanceForm, clock_out: e.target.value })}
                />
              </div>
            </div>
            <div>
              <Label>Notes</Label>
              <Textarea
                value={attendanceForm.notes}
                onChange={(e) => setAttendanceForm({ ...attendanceForm, notes: e.target.value })}
                placeholder="Optional notes..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAttendanceModal(false)}>
              Cancel
            </Button>
            <Button
              onClick={saveAttendance}
              disabled={!attendanceForm.crew_member_id || !attendanceForm.date}
            >
              Save Attendance
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* INCIDENT MODAL */}
      <Dialog open={showIncidentModal} onOpenChange={setShowIncidentModal}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Add HR Record</DialogTitle>
            <DialogDescription>Document a warning, violation, or commendation</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>Team Member *</Label>
              <Select
                value={incidentForm.crew_member_id}
                onValueChange={(v) => setIncidentForm({ ...incidentForm, crew_member_id: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select team member" />
                </SelectTrigger>
                <SelectContent>
                  {crewMembers.map((member) => (
                    <SelectItem key={member.id} value={member.id}>
                      {member.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Date *</Label>
                <Input
                  type="date"
                  value={incidentForm.incident_date}
                  onChange={(e) =>
                    setIncidentForm({ ...incidentForm, incident_date: e.target.value })
                  }
                />
              </div>
              <div>
                <Label>Type *</Label>
                <Select
                  value={incidentForm.incident_type}
                  onValueChange={(v) => setIncidentForm({ ...incidentForm, incident_type: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {INCIDENT_TYPE_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Severity</Label>
                <Select
                  value={incidentForm.severity}
                  onValueChange={(v) => setIncidentForm({ ...incidentForm, severity: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="minor">Minor</SelectItem>
                    <SelectItem value="moderate">Moderate</SelectItem>
                    <SelectItem value="major">Major</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Category</Label>
                <Select
                  value={incidentForm.category}
                  onValueChange={(v) => setIncidentForm({ ...incidentForm, category: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {INCIDENT_CATEGORY_OPTIONS.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>Title *</Label>
              <Input
                value={incidentForm.title}
                onChange={(e) => setIncidentForm({ ...incidentForm, title: e.target.value })}
                placeholder="Brief summary of the incident"
              />
            </div>
            <div>
              <Label>Description</Label>
              <Textarea
                value={incidentForm.description}
                onChange={(e) => setIncidentForm({ ...incidentForm, description: e.target.value })}
                placeholder="Detailed description of what happened..."
                rows={3}
              />
            </div>
            <div>
              <Label>Action Taken</Label>
              <Textarea
                value={incidentForm.action_taken}
                onChange={(e) => setIncidentForm({ ...incidentForm, action_taken: e.target.value })}
                placeholder="What action was taken in response..."
                rows={2}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowIncidentModal(false)}>
              Cancel
            </Button>
            <Button
              onClick={saveIncident}
              disabled={!incidentForm.crew_member_id || !incidentForm.title}
            >
              Save Record
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* PERFORMANCE MODAL */}
      <Dialog open={showPerformanceModal} onOpenChange={setShowPerformanceModal}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white font-semibold">
                {selectedMemberForPerformance?.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
              </div>
              <div>
                <p>{selectedMemberForPerformance?.name}</p>
                <p className="text-sm font-normal text-slate-500 capitalize">
                  {selectedMemberForPerformance?.role.replace('_', ' ')} • ${Number(selectedMemberForPerformance?.hourly_rate || 0).toFixed(2)}/hr
                </p>
              </div>
            </DialogTitle>
            <DialogDescription>Historical performance data from daily entries</DialogDescription>
          </DialogHeader>

          {loadingPerformance ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : performanceData ? (
            <div className="space-y-6 py-4">
              {/* Hero Stats */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl text-white">
                  <div className="flex items-center gap-2 mb-1">
                    <DollarSign className="w-4 h-4 text-emerald-200" />
                    <p className="text-xs font-medium text-emerald-100 uppercase">Total Earnings</p>
                  </div>
                  <p className="text-3xl font-bold">${performanceData.totalEarnings.toFixed(2)}</p>
                  <p className="text-xs text-emerald-200 mt-1">
                    ${performanceData.effectiveHourlyRate.toFixed(2)}/hr effective rate
                  </p>
                </div>
                <div className="p-4 bg-slate-100 rounded-xl">
                  <div className="flex items-center gap-2 mb-1">
                    <Clock className="w-4 h-4 text-slate-500" />
                    <p className="text-xs font-medium text-slate-500 uppercase">Total Hours</p>
                  </div>
                  <p className="text-3xl font-bold text-slate-900">{performanceData.totalHours.toFixed(1)}</p>
                  <p className="text-xs text-slate-500 mt-1">
                    {performanceData.shiftsWorked} shifts worked
                  </p>
                </div>
              </div>

              {/* Additional Stats */}
              <div className="grid grid-cols-4 gap-3">
                <div className="p-3 bg-blue-50 rounded-lg text-center">
                  <p className="text-lg font-bold text-blue-700">${performanceData.avgRPH.toFixed(0)}</p>
                  <p className="text-xs text-blue-600">Avg RPH</p>
                </div>
                <div className="p-3 bg-amber-50 rounded-lg text-center">
                  <p className="text-lg font-bold text-amber-700">${performanceData.totalScrapBonus.toFixed(0)}</p>
                  <p className="text-xs text-amber-600">Scrap Bonus</p>
                </div>
                <div className="p-3 bg-violet-50 rounded-lg text-center">
                  <p className="text-lg font-bold text-violet-700">${performanceData.totalTips.toFixed(0)}</p>
                  <p className="text-xs text-violet-600">Tips</p>
                </div>
                <div className="p-3 bg-slate-100 rounded-lg text-center">
                  <p className="text-lg font-bold text-slate-700">{performanceData.totalJobs}</p>
                  <p className="text-xs text-slate-600">Jobs</p>
                </div>
              </div>

              {/* Recent Shifts */}
              {performanceData.recentShifts.length > 0 && (
                <div>
                  <p className="text-sm font-semibold text-slate-700 mb-3">Recent Shifts</p>
                  <div className="space-y-2">
                    {performanceData.recentShifts.map((shift, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-3 bg-slate-50 rounded-lg"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center">
                            <Truck className="w-4 h-4 text-slate-600" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-slate-900">
                              {new Date(shift.date).toLocaleDateString('en-US', {
                                weekday: 'short',
                                month: 'short',
                                day: 'numeric',
                              })}
                            </p>
                            <p className="text-xs text-slate-500">
                              Truck #{shift.truck_num} • {shift.hours.toFixed(1)}h • {shift.role}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-semibold text-slate-900">
                            ${shift.revenue.toFixed(0)} rev
                          </p>
                          {shift.tips > 0 && (
                            <p className="text-xs text-violet-600">+${shift.tips.toFixed(0)} tips</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {performanceData.shiftsWorked === 0 && (
                <div className="text-center py-8 text-slate-500">
                  No shift data found for this team member.
                  <p className="text-sm mt-1">Make sure their name matches how it appears in daily entries.</p>
                </div>
              )}
            </div>
          ) : null}

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPerformanceModal(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

