'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { PageHeader, SummaryCard, DataCard } from '@/components/ops';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  CalendarDays, 
  Truck, 
  DollarSign,
  CheckCircle,
  Clock,
  Fuel,
  Users,
  TrendingUp,
  Save,
  Send,
  AlertTriangle,
  Plus,
  Trash2,
  UserPlus,
  Target,
} from 'lucide-react';

interface CrewMember {
  id: string;
  name: string;
  short_name: string | null;
  role: string;
  hourly_rate: number | null;
  is_active: boolean;
}

interface DailyEntryForm {
  entry_date: string;
  shift_start_time: string;
  shift_end_time: string;
  truck_num: number;
  sales_revenue: number;
  scrap_revenue: number;
  total_revenue: number;
  tips: number;
  estimates_went_to: number;
  estimates_closed: number;
  pre_quoted_jobs: number;
  lead_techs: string[];
  junk_techs: string[];
  lead_tech_count: number;
  junk_tech_count: number;
  driver_hours: number;
  helper_hours: number;
  fuel_cost: number;
  dump_runs: number;
  disposal_fees: number;
  notes: string;
}

// Labor rates
const LEAD_TECH_RATE = 22;
const JUNK_TECH_RATE = 18;

// Helper function to format date in local timezone (YYYY-MM-DD)
const formatLocalDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};


export default function DailyEntryPage() {
  const { profile, loading: authLoading } = useAuth();
  const router = useRouter();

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

  // Crew members can use the full Daily Entry form to log their shifts
  const isCrew = profile?.role === 'Truck Crew';

  const [formData, setFormData] = useState<DailyEntryForm>({
    entry_date: formatLocalDate(new Date()),
    shift_start_time: '07:30',
    shift_end_time: '15:30',
    truck_num: 1,
    sales_revenue: 0,
    scrap_revenue: 0,
    total_revenue: 0,
    tips: 0,
    estimates_went_to: 0,
    estimates_closed: 0,
    pre_quoted_jobs: 0,
    lead_techs: [''],
    junk_techs: [''],
    lead_tech_count: 1,
    junk_tech_count: 1,
    driver_hours: 0,
    helper_hours: 0,
    fuel_cost: 0,
    dump_runs: 0,
    disposal_fees: 0,
    notes: '',
  });
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [recentEntries, setRecentEntries] = useState<any[]>([]);
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  
  // Check if user can edit entries (manager level and above)
  const canEdit = ['admin', 'owner', 'manager'].includes(profile?.role || '');
  
  // Historical KPIs state
  const [kpiDateRange, setKpiDateRange] = useState({
    start: formatLocalDate(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)),
    end: formatLocalDate(new Date()),
  });
  const [filterTruck, setFilterTruck] = useState<string>('all');
  const [availableTrucks, setAvailableTrucks] = useState<number[]>([]);
  const [historicalKPIs, setHistoricalKPIs] = useState<{
    totalRevenue: number;
    totalCOGS: number;
    cogsPercentage: number;
    revenuePerHour: number;
    totalHours: number;
    totalJobs: number;
    avgJobSize: number;
    closeRate: number;
    estimatesWentTo: number;
    estimatesClosed: number;
  } | null>(null);
  const [loadingKPIs, setLoadingKPIs] = useState(false);

  // Crew-specific KPI state (for crew role)
  const [crewKpiDateRange, setCrewKpiDateRange] = useState({
    start: formatLocalDate(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)),
    end: formatLocalDate(new Date()),
  });
  const [crewKPIs, setCrewKPIs] = useState<{
    totalRevenue: number;
    revenuePerHour: number;
    effectiveHourlyRate: number;
    yourTips: number;
    yourScrapBonus: number;
    totalHours: number;
    totalJobs: number;
    daysWorked: number;
    avgHoursPerDay: number;
    totalEarnings: number;
    cogsPercentage: number;
    closeRate: number;
  } | null>(null);
  const [loadingCrewKPIs, setLoadingCrewKPIs] = useState(false);
  const [crewRecentEntries, setCrewRecentEntries] = useState<any[]>([]);

  // Team members from database
  const [crewMembers, setCrewMembers] = useState<CrewMember[]>([]);

  // Load crew members from database
  const loadCrewMembers = async () => {
    if (!profile?.organization_id) return;
    
    const { data, error } = await supabase
      .from('crew_members')
      .select('id, name, short_name, role, hourly_rate, is_active')
      .eq('organization_id', profile.organization_id)
      .eq('is_active', true)
      .order('name');
    
    if (!error && data) {
      setCrewMembers(data);
    }
  };

  // Calculate shift duration in hours
  const calculateShiftDuration = useCallback(() => {
    const { shift_start_time, shift_end_time } = formData;
    if (!shift_start_time || !shift_end_time) return 0;

    const [startH, startM] = shift_start_time.split(':').map(Number);
    const [endH, endM] = shift_end_time.split(':').map(Number);
    
    let startMinutes = startH * 60 + startM;
    let endMinutes = endH * 60 + endM;
    
    // Handle overnight shifts
    if (endMinutes < startMinutes) {
      endMinutes += 24 * 60;
    }
    
    return (endMinutes - startMinutes) / 60;
  }, [formData.shift_start_time, formData.shift_end_time]);

  // Auto-calculate hours when shift times or crew count changes
  useEffect(() => {
    const shiftDuration = calculateShiftDuration();
    const leadCount = formData.lead_techs.filter(t => t.trim()).length || 1;
    const junkCount = formData.junk_techs.filter(t => t.trim()).length || 1;
    
    setFormData(prev => ({
      ...prev,
      driver_hours: shiftDuration * leadCount,
      helper_hours: shiftDuration * junkCount,
      lead_tech_count: leadCount,
      junk_tech_count: junkCount,
    }));
  }, [formData.shift_start_time, formData.shift_end_time, formData.lead_techs.length, formData.junk_techs.length, calculateShiftDuration]);

  useEffect(() => {
    if (!profile?.organization_id) return;
    loadRecentEntries();
    loadCrewMembers();
  }, [profile?.organization_id]);

  useEffect(() => {
    if (!profile?.organization_id) return;
    loadAvailableTrucks();
  }, [profile?.organization_id, kpiDateRange]);

  useEffect(() => {
    if (!profile?.organization_id) return;
    loadHistoricalKPIs();
  }, [profile?.organization_id, kpiDateRange, filterTruck]);

  // Load crew KPIs when crew member views page
  useEffect(() => {
    if (!profile?.organization_id || !isCrew || !profile?.full_name) return;
    loadCrewKPIs();
    loadCrewRecentEntries();
  }, [profile?.organization_id, profile?.full_name, isCrew, crewKpiDateRange]);

  const loadCrewKPIs = async () => {
    if (!profile?.organization_id || !profile?.full_name) return;
    
    setLoadingCrewKPIs(true);
    try {
      const { data, error } = await supabase
        .from('daily_entries')
        .select('*')
        .eq('organization_id', profile.organization_id)
        .eq('is_submitted', true)
        .gte('entry_date', crewKpiDateRange.start)
        .lte('entry_date', crewKpiDateRange.end);

      if (error) throw error;

      if (!data || data.length === 0) {
        setCrewKPIs(null);
        return;
      }

      // Filter entries where this crew member worked
      const crewName = profile.full_name.trim().toLowerCase();
      const myEntries = data.filter(entry => {
        const driver = (entry.driver || '').toLowerCase();
        const junkTech = (entry.junk_tech || '').toLowerCase();
        return driver.includes(crewName) || junkTech.includes(crewName);
      });

      if (myEntries.length === 0) {
        setCrewKPIs(null);
        return;
      }

      // Calculate crew KPIs
      const BASE_HOURLY_RATE = 22;
      const COMMISSION_RATE = 0.22;
      const SCRAP_COMMISSION_RATE = 0.20;

      let totalHours = 0;
      let totalEarnings = 0;
      let yourTotalTips = 0;
      let yourTotalScrapBonus = 0;
      let totalRevenue = 0;
      let totalJobs = 0;
      let totalCOGS = 0;
      let estimatesWentTo = 0;
      let estimatesClosed = 0;

      myEntries.forEach(entry => {
        const driver = (entry.driver || '').toLowerCase();
        const junkTech = (entry.junk_tech || '').toLowerCase();
        const isDriver = driver.includes(crewName);
        
        // Count crew members for this shift
        const leadTechCount = entry.lead_tech_count || 1;
        const junkTechCount = entry.junk_tech_count || 1;
        const totalCrewCount = leadTechCount + junkTechCount;
        
        // Get hours for this person
        let myHours = 0;
        if (isDriver) {
          myHours = Number(entry.driver_hours) || 0;
        } else {
          myHours = Number(entry.helper_hours) || 0;
        }
        totalHours += myHours;
        
        // Calculate RPH - divide by crew count for per-person RPH
        const shiftTotalHours = (Number(entry.driver_hours) || 0) + (Number(entry.helper_hours) || 0);
        const shiftRevenue = Number(entry.total_revenue) || 0;
        const crewRPH = shiftTotalHours > 0 ? shiftRevenue / shiftTotalHours : 0;
        const myRPH = crewRPH / totalCrewCount;
        
        // Commission is 22% of per-person RPH
        const commissionPerHour = myRPH * COMMISSION_RATE;
        const baseWagePerHour = Math.max(BASE_HOURLY_RATE, commissionPerHour);
        
        // Scrap bonus: 20% of scrap revenue divided by crew count
        const scrapRevenue = Number(entry.scrap_revenue) || 0;
        const myScrapBonus = (scrapRevenue * SCRAP_COMMISSION_RATE) / totalCrewCount;
        yourTotalScrapBonus += myScrapBonus;
        
        // Tips divided by crew count
        const shiftTips = Number(entry.tips) || 0;
        const myTips = shiftTips / totalCrewCount;
        yourTotalTips += myTips;
        
        // Calculate total earnings for this shift
        const shiftEarnings = (baseWagePerHour * myHours) + myScrapBonus + myTips;
        totalEarnings += shiftEarnings;
        
        totalRevenue += shiftRevenue;
        totalJobs += Number(entry.total_jobs) || 0;
        
        // COGS calculation
        const laborCost = ((Number(entry.driver_hours) || 0) * 22) + ((Number(entry.helper_hours) || 0) * 18);
        const fuelCost = Number(entry.fuel_cost) || 0;
        const disposalFees = Number(entry.disposal_fees) || 0;
        totalCOGS += laborCost + fuelCost + disposalFees;
        
        estimatesWentTo += Number(entry.estimates_went_to) || 0;
        estimatesClosed += Number(entry.estimates_closed) || 0;
      });

      const daysWorked = myEntries.length;
      const avgHoursPerDay = daysWorked > 0 ? totalHours / daysWorked : 0;
      const avgRPH = totalHours > 0 ? totalRevenue / totalHours : 0;
      const effectiveHourlyRate = totalHours > 0 ? totalEarnings / totalHours : 0;
      const cogsPercentage = totalRevenue > 0 ? (totalCOGS / totalRevenue) * 100 : 0;
      const closeRate = estimatesWentTo > 0 ? (estimatesClosed / estimatesWentTo) * 100 : 0;

      setCrewKPIs({
        totalRevenue,
        revenuePerHour: avgRPH,
        effectiveHourlyRate,
        yourTips: yourTotalTips,
        yourScrapBonus: yourTotalScrapBonus,
        totalHours,
        totalJobs,
        daysWorked,
        avgHoursPerDay,
        totalEarnings,
        cogsPercentage,
        closeRate,
      });
    } catch (error) {
      console.error('Error loading crew KPIs:', error);
      setCrewKPIs(null);
    } finally {
      setLoadingCrewKPIs(false);
    }
  };

  const loadCrewRecentEntries = async () => {
    if (!profile?.organization_id || !profile?.full_name) return;
    
    try {
      const { data, error } = await supabase
        .from('daily_entries')
        .select('*')
        .eq('organization_id', profile.organization_id)
        .eq('is_submitted', true)
        .gte('entry_date', crewKpiDateRange.start)
        .lte('entry_date', crewKpiDateRange.end)
        .order('entry_date', { ascending: false });

      if (error) throw error;

      if (!data) return;

      // Filter to only entries where this person worked
      const crewName = profile.full_name.trim().toLowerCase();
      const myEntries = data.filter(entry => {
        const driver = (entry.driver || '').toLowerCase();
        const junkTech = (entry.junk_tech || '').toLowerCase();
        return driver.includes(crewName) || junkTech.includes(crewName);
      });

      setCrewRecentEntries(myEntries.slice(0, 10));
    } catch (error) {
      console.error('Error loading crew recent entries:', error);
    }
  };

  const loadAvailableTrucks = async () => {
    if (!profile?.organization_id) return;
    
    try {
      const { data, error } = await supabase
        .from('daily_entries')
        .select('truck_num')
        .eq('organization_id', profile.organization_id)
        .eq('is_submitted', true)
        .gte('entry_date', kpiDateRange.start)
        .lte('entry_date', kpiDateRange.end);

      if (error) throw error;

      // Get unique truck numbers and sort them
      const uniqueTrucks = Array.from(new Set(data?.map(e => e.truck_num).filter(Boolean) || []))
        .map(n => Number(n))
        .sort((a, b) => a - b);
      
      setAvailableTrucks(uniqueTrucks);
    } catch (error) {
      console.error('Error loading available trucks:', error);
    }
  };

  const loadHistoricalKPIs = async () => {
    if (!profile?.organization_id) return;
    
    setLoadingKPIs(true);
    try {
      let query = supabase
        .from('daily_entries')
        .select('*')
        .eq('organization_id', profile.organization_id)
        .eq('is_submitted', true)
        .gte('entry_date', kpiDateRange.start)
        .lte('entry_date', kpiDateRange.end);

      // Filter by truck if selected
      if (filterTruck !== 'all') {
        query = query.eq('truck_num', parseInt(filterTruck));
      }

      const { data, error } = await query;

      if (error) throw error;

      if (!data || data.length === 0) {
        setHistoricalKPIs(null);
        return;
      }

      // Aggregate the data
      const totalRevenue = data.reduce((sum, entry) => sum + (Number(entry.total_revenue) || 0), 0);
      const totalHours = data.reduce((sum, entry) => 
        sum + (Number(entry.driver_hours) || 0) + (Number(entry.helper_hours) || 0), 0);
      const totalJobs = data.reduce((sum, entry) => sum + (Number(entry.total_jobs) || 0), 0);
      const estimatesWentTo = data.reduce((sum, entry) => sum + (Number(entry.estimates_went_to) || 0), 0);
      const estimatesClosed = data.reduce((sum, entry) => sum + (Number(entry.estimates_closed) || 0), 0);
      
      // Calculate COGS
      const laborCost = data.reduce((sum, entry) => 
        sum + ((Number(entry.driver_hours) || 0) * LEAD_TECH_RATE) + ((Number(entry.helper_hours) || 0) * JUNK_TECH_RATE), 0);
      const fuelCost = data.reduce((sum, entry) => sum + (Number(entry.fuel_cost) || 0), 0);
      const disposalFees = data.reduce((sum, entry) => sum + (Number(entry.disposal_fees) || 0), 0);
      const totalCOGS = laborCost + fuelCost + disposalFees;
      
      const cogsPercentage = totalRevenue > 0 ? (totalCOGS / totalRevenue) * 100 : 0;
      const revenuePerHour = totalHours > 0 ? totalRevenue / totalHours : 0;
      const avgJobSize = totalJobs > 0 ? totalRevenue / totalJobs : 0;
      const closeRate = estimatesWentTo > 0 ? (estimatesClosed / estimatesWentTo) * 100 : 0;

      setHistoricalKPIs({
        totalRevenue,
        totalCOGS,
        cogsPercentage,
        revenuePerHour,
        totalHours,
        totalJobs,
        avgJobSize,
        closeRate,
        estimatesWentTo,
        estimatesClosed,
      });
    } catch (error) {
      console.error('Error loading historical KPIs:', error);
      setHistoricalKPIs(null);
    } finally {
      setLoadingKPIs(false);
    }
  };

  useEffect(() => {
    const total = formData.sales_revenue + formData.scrap_revenue;
    if (total !== formData.total_revenue) {
      setFormData(prev => ({ ...prev, total_revenue: total }));
    }
  }, [formData.sales_revenue, formData.scrap_revenue]);

  const loadRecentEntries = async () => {
    if (!profile?.organization_id) return;
    
    try {
      const { data, error } = await supabase
        .from('daily_entries')
        .select('*')
        .eq('organization_id', profile.organization_id)
        .order('entry_date', { ascending: false })
        .limit(10); // Show more entries for editing

      if (error) throw error;
      setRecentEntries(data || []);
    } catch (error) {
      console.error('Error loading recent entries:', error);
    }
  };

  // Load an entry for editing (manager level and above)
  const loadEntryForEdit = (entry: any) => {
    setEditingEntryId(entry.id);
    
    // Parse lead techs and junk techs from comma-separated strings
    const leadTechs = entry.driver ? entry.driver.split(',').map((t: string) => t.trim()) : [''];
    const junkTechs = entry.junk_tech ? entry.junk_tech.split(',').map((t: string) => t.trim()) : [''];
    
    setFormData({
      entry_date: entry.entry_date || formatLocalDate(new Date()),
      shift_start_time: entry.shift_start_time || '07:30',
      shift_end_time: entry.shift_end_time || '15:30',
      truck_num: entry.truck_num || 1,
      sales_revenue: entry.sales_revenue || 0,
      scrap_revenue: entry.scrap_revenue || 0,
      total_revenue: entry.total_revenue || 0,
      tips: entry.tips || 0,
      estimates_went_to: entry.estimates_went_to || 0,
      estimates_closed: entry.estimates_closed || 0,
      pre_quoted_jobs: entry.pre_quoted_jobs || 0,
      lead_techs: leadTechs.length > 0 ? leadTechs : [''],
      junk_techs: junkTechs.length > 0 ? junkTechs : [''],
      lead_tech_count: entry.lead_tech_count || 1,
      junk_tech_count: entry.junk_tech_count || 1,
      driver_hours: entry.driver_hours || 0,
      helper_hours: entry.helper_hours || 0,
      fuel_cost: entry.fuel_cost || 0,
      dump_runs: entry.dump_runs || 0,
      disposal_fees: entry.disposal_fees || 0,
      notes: entry.notes || '',
    });
    
    // Scroll to top of page
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Cancel editing and reset form
  const cancelEdit = () => {
    setEditingEntryId(null);
    setFormData({
      entry_date: formatLocalDate(new Date()),
      shift_start_time: '07:30',
      shift_end_time: '15:30',
      truck_num: 1,
      sales_revenue: 0,
      scrap_revenue: 0,
      total_revenue: 0,
      tips: 0,
      estimates_went_to: 0,
      estimates_closed: 0,
      pre_quoted_jobs: 0,
      lead_techs: [''],
      junk_techs: [''],
      lead_tech_count: 1,
      junk_tech_count: 1,
      driver_hours: 0,
      helper_hours: 0,
      fuel_cost: 0,
      dump_runs: 0,
      disposal_fees: 0,
      notes: '',
    });
  };

  const updateField = (field: keyof DailyEntryForm, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // Lead Tech management
  const addLeadTech = () => {
    setFormData(prev => ({
      ...prev,
      lead_techs: [...prev.lead_techs, ''],
    }));
  };

  const removeLeadTech = (index: number) => {
    if (formData.lead_techs.length > 1) {
      setFormData(prev => ({
        ...prev,
        lead_techs: prev.lead_techs.filter((_, i) => i !== index),
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        lead_techs: [''],
      }));
    }
  };

  const updateLeadTech = (index: number, value: string) => {
    setFormData(prev => ({
      ...prev,
      lead_techs: prev.lead_techs.map((t, i) => i === index ? value : t),
    }));
  };

  // Junk Tech management
  const addJunkTech = () => {
    setFormData(prev => ({
      ...prev,
      junk_techs: [...prev.junk_techs, ''],
    }));
  };

  const removeJunkTech = (index: number) => {
    if (formData.junk_techs.length > 1) {
      setFormData(prev => ({
        ...prev,
        junk_techs: prev.junk_techs.filter((_, i) => i !== index),
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        junk_techs: [''],
      }));
    }
  };

  const updateJunkTech = (index: number, value: string) => {
    setFormData(prev => ({
      ...prev,
      junk_techs: prev.junk_techs.map((t, i) => i === index ? value : t),
    }));
  };

  const calculateMetrics = () => {
    const totalRevenue = formData.total_revenue;
    const totalHours = formData.driver_hours + formData.helper_hours;
    
    // COGS calculation with labor (like Matt's version)
    const laborCost = (formData.driver_hours * LEAD_TECH_RATE) + (formData.helper_hours * JUNK_TECH_RATE);
    const totalCOGS = formData.fuel_cost + formData.disposal_fees + laborCost;
    const cogsPercentage = totalRevenue > 0 ? (totalCOGS / totalRevenue) * 100 : 0;
    
    const revenuePerHour = totalHours > 0 ? totalRevenue / totalHours : 0;
    const hourlyWageEarned = revenuePerHour * 0.22;
    const avgJobSize = formData.estimates_closed > 0 ? totalRevenue / formData.estimates_closed : 0;
    const closeRate = formData.estimates_went_to > 0 
      ? (formData.estimates_closed / formData.estimates_went_to) * 100 
      : 0;
    
    return { 
      totalRevenue, 
      totalCOGS,
      laborCost,
      cogsPercentage, 
      totalHours, 
      revenuePerHour, 
      hourlyWageEarned,
      avgJobSize,
      closeRate,
    };
  };

  const metrics = calculateMetrics();
  
  // Performance indicators (like Matt's version)
  const getCOGSStatus = () => {
    if (metrics.cogsPercentage < 35.01) return { color: 'emerald', emoji: '✅', text: 'There we go!' };
    if (metrics.cogsPercentage < 40.01) return { color: 'emerald', emoji: '👍', text: 'Great!' };
    return { color: 'red', emoji: '❌', text: 'High' };
  };

  const getRPHStatus = () => {
    if (metrics.revenuePerHour >= 115) return { color: 'emerald', emoji: '✅', text: "LET'S GO!" };
    if (metrics.revenuePerHour >= 100) return { color: 'emerald', emoji: '👍', text: 'Great!' };
    return { color: 'red', emoji: '❌', text: 'Low' };
  };

  const cogsStatus = getCOGSStatus();
  const rphStatus = getRPHStatus();

  const handleSubmit = async (isDraft: boolean = false) => {
    if (!profile?.organization_id) return;

    const submitFunction = isDraft ? setSaving : setSubmitting;
    submitFunction(true);

    try {
      const calculatedMetrics = calculateMetrics();
      
      const entryData = {
        organization_id: profile.organization_id,
        entry_date: formData.entry_date,
        shift_start_time: formData.shift_start_time,
        shift_end_time: formData.shift_end_time,
        truck_num: formData.truck_num,
        sales_revenue: formData.sales_revenue,
        scrap_revenue: formData.scrap_revenue,
        total_revenue: formData.total_revenue,
        tips: formData.tips,
        estimates_went_to: formData.estimates_went_to,
        estimates_closed: formData.estimates_closed,
        pre_quoted_jobs: formData.pre_quoted_jobs,
        total_jobs: formData.estimates_closed + formData.pre_quoted_jobs,
        driver: formData.lead_techs.filter(t => t.trim()).join(', ') || null,
        junk_tech: formData.junk_techs.filter(t => t.trim()).join(', ') || null,
        lead_tech_count: formData.lead_tech_count,
        junk_tech_count: formData.junk_tech_count,
        driver_hours: formData.driver_hours,
        helper_hours: formData.helper_hours,
        fuel_cost: formData.fuel_cost,
        dump_runs: formData.dump_runs,
        disposal_fees: formData.disposal_fees,
        cogs_pct: calculatedMetrics.cogsPercentage,
        revenue_per_hour: calculatedMetrics.revenuePerHour,
        hourly_wage_earned: calculatedMetrics.hourlyWageEarned,
        notes: formData.notes || null,
        entered_by: profile.id,
        is_submitted: !isDraft,
        ...(isDraft ? {} : { submitted_at: new Date().toISOString() }),
      };

      const { error } = await supabase
        .from('daily_entries')
        .upsert(entryData, { onConflict: 'organization_id,entry_date,truck_num' });

      if (error) throw error;

      if (!isDraft) {
        alert(editingEntryId ? 'Entry updated successfully!' : 'Data submitted successfully!');
        setEditingEntryId(null);
        setFormData({
          entry_date: formatLocalDate(new Date()),
          shift_start_time: '07:30',
          shift_end_time: '15:30',
          truck_num: 1,
          sales_revenue: 0,
          scrap_revenue: 0,
          total_revenue: 0,
          tips: 0,
          estimates_went_to: 0,
          estimates_closed: 0,
          pre_quoted_jobs: 0,
          lead_techs: [''],
          junk_techs: [''],
          lead_tech_count: 1,
          junk_tech_count: 1,
          driver_hours: 0,
          helper_hours: 0,
          fuel_cost: 0,
          dump_runs: 0,
          disposal_fees: 0,
          notes: '',
        });
        loadRecentEntries();
      } else {
        alert(editingEntryId ? 'Changes saved as draft!' : 'Draft saved successfully!');
      }
    } catch (error) {
      console.error('Error saving entry:', error);
      alert('Failed to save entry. Please try again.');
    } finally {
      submitFunction(false);
    }
  };

  // Handle audio file selection
  return (
    <div className="space-y-6">
      <PageHeader
        title={editingEntryId ? "Edit Daily Entry" : "End of Day COGS Entry"}
        subtitle={editingEntryId ? `Editing entry for ${formData.entry_date}` : "Log revenue, costs, and crew information"}
        badge={
          editingEntryId ? (
            <Badge className="bg-amber-100 text-amber-700 border-0">
              Editing
            </Badge>
          ) : formData.total_revenue > 0 ? (
            <Badge className={cogsStatus.color === 'emerald' ? 'bg-emerald-100 text-emerald-700 border-0' : 'bg-red-100 text-red-700 border-0'}>
              {cogsStatus.emoji} COGS {metrics.cogsPercentage.toFixed(1)}%
            </Badge>
          ) : null
        }
        actions={
          editingEntryId && (
            <Button variant="outline" onClick={cancelEdit}>
              Cancel Edit
            </Button>
          )
        }
      />

      {/* Historical KPIs Section - Hidden for crew, they'll have their own KPIs */}
      {!isCrew && (
      <DataCard title="Truck Crew KPIs" subtitle="Historical performance metrics">
        <div className="space-y-4">
          {/* Date Range and Filter Selection */}
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <Label htmlFor="kpiStartDate" className="text-xs text-slate-500">From:</Label>
                <Input
                  id="kpiStartDate"
                  type="date"
                  value={kpiDateRange.start}
                  onChange={(e) => setKpiDateRange(prev => ({ ...prev, start: e.target.value }))}
                  className="w-40 h-8 text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <Label htmlFor="kpiEndDate" className="text-xs text-slate-500">To:</Label>
                <Input
                  id="kpiEndDate"
                  type="date"
                  value={kpiDateRange.end}
                  onChange={(e) => setKpiDateRange(prev => ({ ...prev, end: e.target.value }))}
                  className="w-40 h-8 text-sm"
                />
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <Label htmlFor="filterTruck" className="text-xs text-slate-500">Truck:</Label>
              <select
                id="filterTruck"
                value={filterTruck}
                onChange={(e) => setFilterTruck(e.target.value)}
                className="h-8 px-3 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              >
                <option value="all">All Trucks</option>
                {availableTrucks.map(num => (
                  <option key={num} value={num.toString()}>Truck #{num}</option>
                ))}
              </select>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const thirtyDaysAgo = formatLocalDate(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000));
                const today = formatLocalDate(new Date());
                setKpiDateRange({ start: thirtyDaysAgo, end: today });
              }}
              className="h-8 text-xs"
            >
              Last 30 Days
            </Button>
          </div>

          {/* KPI Display */}
          {loadingKPIs ? (
            <div className="flex items-center justify-center py-8">
              <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : historicalKPIs ? (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {/* COGS Percentage */}
              <div className={`p-4 rounded-xl border ${
                historicalKPIs.cogsPercentage < 35.01
                  ? 'bg-gradient-to-br from-emerald-50 to-teal-50 border-emerald-200'
                  : historicalKPIs.cogsPercentage < 40.01
                  ? 'bg-emerald-50 border-emerald-200'
                  : 'bg-red-50 border-red-200'
              }`}>
                <div className="flex items-center gap-2 mb-2">
                  <Target className={`w-4 h-4 ${
                    historicalKPIs.cogsPercentage < 35.01 ? 'text-emerald-600' : historicalKPIs.cogsPercentage < 40.01 ? 'text-emerald-600' : 'text-red-600'
                  }`} />
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">COGS %</p>
                </div>
                <p className={`text-2xl font-bold ${
                  historicalKPIs.cogsPercentage < 35.01 ? 'text-emerald-700' : historicalKPIs.cogsPercentage < 40.01 ? 'text-emerald-700' : 'text-red-700'
                }`}>
                  {historicalKPIs.cogsPercentage.toFixed(1)}%
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  ${historicalKPIs.totalCOGS.toLocaleString()} / ${historicalKPIs.totalRevenue.toLocaleString()}
                </p>
              </div>

              {/* Revenue Per Hour */}
              <div className={`p-4 rounded-xl border ${
                historicalKPIs.revenuePerHour >= 115
                  ? 'bg-gradient-to-br from-emerald-50 to-teal-50 border-emerald-200'
                  : historicalKPIs.revenuePerHour >= 100
                  ? 'bg-emerald-50 border-emerald-200'
                  : 'bg-red-50 border-red-200'
              }`}>
                <div className="flex items-center gap-2 mb-2">
                  <TrendingUp className={`w-4 h-4 ${
                    historicalKPIs.revenuePerHour >= 115 ? 'text-emerald-600' : historicalKPIs.revenuePerHour >= 100 ? 'text-emerald-600' : 'text-red-600'
                  }`} />
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">RPH</p>
                </div>
                <p className={`text-2xl font-bold ${
                  historicalKPIs.revenuePerHour >= 115 ? 'text-emerald-700' : historicalKPIs.revenuePerHour >= 100 ? 'text-emerald-700' : 'text-red-700'
                }`}>
                  ${historicalKPIs.revenuePerHour.toFixed(2)}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {historicalKPIs.totalHours.toFixed(1)} hrs
                </p>
              </div>

              {/* Close Rate */}
              <div className="p-4 bg-blue-50 rounded-xl border border-blue-200">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle className="w-4 h-4 text-blue-600" />
                  <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">Close Rate</p>
                </div>
                <p className="text-2xl font-bold text-blue-700">
                  {historicalKPIs.closeRate.toFixed(1)}%
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {historicalKPIs.estimatesClosed} / {historicalKPIs.estimatesWentTo} estimates
                </p>
              </div>

              {/* Average Job Size */}
              <div className="p-4 bg-violet-50 rounded-xl border border-violet-200">
                <div className="flex items-center gap-2 mb-2">
                  <DollarSign className="w-4 h-4 text-violet-600" />
                  <p className="text-xs font-semibold uppercase tracking-wide text-violet-600">Avg Job Size</p>
                </div>
                <p className="text-2xl font-bold text-violet-700">
                  ${historicalKPIs.avgJobSize.toFixed(2)}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {historicalKPIs.totalJobs} jobs
                </p>
              </div>

              {/* Total Revenue */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                <div className="flex items-center gap-2 mb-2">
                  <DollarSign className="w-4 h-4 text-slate-500" />
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Total Revenue</p>
                </div>
                <p className="text-2xl font-bold text-slate-900">
                  ${historicalKPIs.totalRevenue.toLocaleString()}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {historicalKPIs.totalJobs} jobs completed
                </p>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-slate-500">
              No data available for selected date range
            </div>
          )}
        </div>
      </DataCard>
      )}

      {/* Crew KPI Dashboard - For crew role only */}
      {isCrew && (
      <DataCard title="Your Performance Dashboard" subtitle={`KPIs for ${profile?.full_name || 'Crew Member'}`}>
        <div className="space-y-4">
          {/* Date Range Selection with Quick Presets */}
          <div className="flex items-center gap-4 flex-wrap">
            {/* Quick Date Presets */}
            <select
              value=""
              onChange={(e) => {
                const today = new Date();
                const todayStr = formatLocalDate(today);
                let start = todayStr;
                let end = todayStr;
                
                switch (e.target.value) {
                  case 'today':
                    start = todayStr;
                    end = todayStr;
                    break;
                  case 'yesterday':
                    const yesterday = new Date(today);
                    yesterday.setDate(yesterday.getDate() - 1);
                    start = formatLocalDate(yesterday);
                    end = start;
                    break;
                  case 'thisWeek':
                    const thisWeekStart = new Date(today);
                    thisWeekStart.setDate(today.getDate() - today.getDay());
                    start = formatLocalDate(thisWeekStart);
                    end = todayStr;
                    break;
                  case 'lastWeek':
                    const lastWeekEnd = new Date(today);
                    lastWeekEnd.setDate(today.getDate() - today.getDay() - 1);
                    const lastWeekStart = new Date(lastWeekEnd);
                    lastWeekStart.setDate(lastWeekEnd.getDate() - 6);
                    start = formatLocalDate(lastWeekStart);
                    end = formatLocalDate(lastWeekEnd);
                    break;
                  case 'thisMonth':
                    start = formatLocalDate(new Date(today.getFullYear(), today.getMonth(), 1));
                    end = todayStr;
                    break;
                  case 'lastMonth':
                    const lastMonthStart = new Date(today.getFullYear(), today.getMonth() - 1, 1);
                    const lastMonthEnd = new Date(today.getFullYear(), today.getMonth(), 0);
                    start = formatLocalDate(lastMonthStart);
                    end = formatLocalDate(lastMonthEnd);
                    break;
                  case 'last30':
                    start = formatLocalDate(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000));
                    end = todayStr;
                    break;
                  case 'ytd':
                    start = formatLocalDate(new Date(today.getFullYear(), 0, 1));
                    end = todayStr;
                    break;
                  default:
                    return;
                }
                setCrewKpiDateRange({ start, end });
              }}
              className="h-8 px-3 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            >
              <option value="">Quick Select...</option>
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="thisWeek">This Week</option>
              <option value="lastWeek">Last Week</option>
              <option value="thisMonth">This Month</option>
              <option value="lastMonth">Last Month</option>
              <option value="last30">Last 30 Days</option>
              <option value="ytd">Year to Date</option>
            </select>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <Label className="text-xs text-slate-500">From:</Label>
                <Input
                  type="date"
                  value={crewKpiDateRange.start}
                  onChange={(e) => setCrewKpiDateRange(prev => ({ ...prev, start: e.target.value }))}
                  className="w-40 h-8 text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <Label className="text-xs text-slate-500">To:</Label>
                <Input
                  type="date"
                  value={crewKpiDateRange.end}
                  onChange={(e) => setCrewKpiDateRange(prev => ({ ...prev, end: e.target.value }))}
                  className="w-40 h-8 text-sm"
                />
              </div>
            </div>
          </div>

          {/* KPI Display */}
          {loadingCrewKPIs ? (
            <div className="flex items-center justify-center py-8">
              <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : crewKPIs ? (
            <div className="space-y-6">
              {/* HERO: Effective Hourly Rate */}
              <div className="p-6 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl border border-emerald-400 text-white">
                <div className="flex items-center gap-2 mb-3">
                  <DollarSign className="w-6 h-6 text-emerald-100" />
                  <p className="text-sm font-semibold uppercase tracking-wide text-emerald-100">Effective Hourly Rate</p>
                </div>
                <p className="text-5xl font-bold">
                  ${crewKPIs.effectiveHourlyRate.toFixed(2)}/hr
                </p>
                <p className="text-emerald-100 mt-3 text-sm">
                  Your actual average earnings per hour (base pay + scrap + tips)
                </p>
                <div className="mt-4 pt-4 border-t border-emerald-400/30">
                  <p className="text-emerald-100 text-xs">
                    Total Earnings: <span className="font-bold text-white">${crewKPIs.totalEarnings.toFixed(2)}</span> over <span className="font-bold text-white">{crewKPIs.totalHours.toFixed(1)}</span> hours
                  </p>
                </div>
              </div>

              {/* Earnings Breakdown */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Your Tips */}
                <div className="p-4 bg-violet-50 rounded-xl border border-violet-200">
                  <div className="flex items-center gap-2 mb-2">
                    <DollarSign className="w-4 h-4 text-violet-600" />
                    <p className="text-xs font-semibold uppercase tracking-wide text-violet-700">Your Tips</p>
                  </div>
                  <p className="text-2xl font-bold text-violet-700">
                    ${crewKPIs.yourTips.toFixed(2)}
                  </p>
                  <p className="text-xs text-violet-600 mt-1">
                    ${crewKPIs.daysWorked > 0 ? (crewKPIs.yourTips / crewKPIs.daysWorked).toFixed(2) : '0.00'} avg/shift
                  </p>
                </div>

                {/* Your Scrap Bonus */}
                <div className="p-4 bg-amber-50 rounded-xl border border-amber-200">
                  <div className="flex items-center gap-2 mb-2">
                    <TrendingUp className="w-4 h-4 text-amber-600" />
                    <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">Your Scrap Bonus</p>
                  </div>
                  <p className="text-2xl font-bold text-amber-700">
                    ${crewKPIs.yourScrapBonus.toFixed(2)}
                  </p>
                  <p className="text-xs text-amber-600 mt-1">
                    20% of scrap ÷ crew
                  </p>
                </div>

                {/* Revenue Per Hour */}
                <div className={`p-4 rounded-xl border ${
                  crewKPIs.revenuePerHour >= 115
                    ? 'bg-emerald-50 border-emerald-200'
                    : crewKPIs.revenuePerHour >= 100
                    ? 'bg-emerald-50/50 border-emerald-200'
                    : 'bg-amber-50 border-amber-200'
                }`}>
                  <div className="flex items-center gap-2 mb-2">
                    <TrendingUp className={`w-4 h-4 ${
                      crewKPIs.revenuePerHour >= 100 ? 'text-emerald-600' : 'text-amber-600'
                    }`} />
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">Crew RPH</p>
                  </div>
                  <p className={`text-2xl font-bold ${
                    crewKPIs.revenuePerHour >= 100 ? 'text-emerald-700' : 'text-amber-700'
                  }`}>
                    ${crewKPIs.revenuePerHour.toFixed(2)}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Target: $100+
                  </p>
                </div>
              </div>

              {/* Performance Stats */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {/* COGS % */}
                <div className={`p-4 rounded-xl border ${
                  crewKPIs.cogsPercentage < 35.01
                    ? 'bg-emerald-50 border-emerald-200'
                    : crewKPIs.cogsPercentage < 40.01
                    ? 'bg-emerald-50/50 border-emerald-200'
                    : 'bg-red-50 border-red-200'
                }`}>
                  <div className="flex items-center gap-2 mb-2">
                    <Target className={`w-4 h-4 ${
                      crewKPIs.cogsPercentage < 40 ? 'text-emerald-600' : 'text-red-600'
                    }`} />
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">COGS %</p>
                  </div>
                  <p className={`text-2xl font-bold ${
                    crewKPIs.cogsPercentage < 40 ? 'text-emerald-700' : 'text-red-700'
                  }`}>
                    {crewKPIs.cogsPercentage.toFixed(1)}%
                  </p>
                  <p className="text-xs text-slate-500 mt-1">Target: &lt;40%</p>
                </div>

                {/* Close Rate */}
                <div className="p-4 bg-blue-50 rounded-xl border border-blue-200">
                  <div className="flex items-center gap-2 mb-2">
                    <CheckCircle className="w-4 h-4 text-blue-600" />
                    <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">Close Rate</p>
                  </div>
                  <p className="text-2xl font-bold text-blue-700">
                    {crewKPIs.closeRate.toFixed(1)}%
                  </p>
                  <p className="text-xs text-slate-500 mt-1">Estimates closed</p>
                </div>

                {/* Total Hours */}
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="flex items-center gap-2 mb-2">
                    <Clock className="w-4 h-4 text-slate-500" />
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Your Hours</p>
                  </div>
                  <p className="text-2xl font-bold text-slate-900">
                    {crewKPIs.totalHours.toFixed(1)}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {crewKPIs.avgHoursPerDay.toFixed(1)} avg/day
                  </p>
                </div>

                {/* Days Worked */}
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="flex items-center gap-2 mb-2">
                    <CalendarDays className="w-4 h-4 text-slate-500" />
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Days Worked</p>
                  </div>
                  <p className="text-2xl font-bold text-slate-900">
                    {crewKPIs.daysWorked}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {crewKPIs.totalJobs} jobs
                  </p>
                </div>
              </div>

              {/* Recent Shifts Table */}
              {crewRecentEntries.length > 0 && (
                <div>
                  <h4 className="font-semibold text-slate-900 mb-3">Recent Shifts</h4>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-slate-200">
                          <th className="text-left py-2 px-3 font-semibold text-slate-600">Date</th>
                          <th className="text-left py-2 px-3 font-semibold text-slate-600">Truck</th>
                          <th className="text-right py-2 px-3 font-semibold text-slate-600">Revenue</th>
                          <th className="text-right py-2 px-3 font-semibold text-slate-600">COGS %</th>
                          <th className="text-right py-2 px-3 font-semibold text-slate-600">RPH</th>
                          <th className="text-right py-2 px-3 font-semibold text-slate-600">Tips</th>
                          <th className="text-right py-2 px-3 font-semibold text-emerald-600">Eff. Rate</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {crewRecentEntries.map((entry) => {
                          const crewName = profile?.full_name?.trim().toLowerCase() || '';
                          const driver = (entry.driver || '').toLowerCase();
                          const isDriver = driver.includes(crewName);
                          
                          const leadTechCount = entry.lead_tech_count || 1;
                          const junkTechCount = entry.junk_tech_count || 1;
                          const totalCrewCount = leadTechCount + junkTechCount;
                          
                          let myHours = isDriver ? (Number(entry.driver_hours) || 0) : (Number(entry.helper_hours) || 0);
                          const shiftTotalHours = (Number(entry.driver_hours) || 0) + (Number(entry.helper_hours) || 0);
                          const shiftRevenue = Number(entry.total_revenue) || 0;
                          const shiftRPH = shiftTotalHours > 0 ? shiftRevenue / shiftTotalHours : 0;
                          const commissionPerHour = shiftRPH * 0.22;
                          const baseWagePerHour = Math.max(22, commissionPerHour);
                          const scrapRevenue = Number(entry.scrap_revenue) || 0;
                          const myScrapBonus = (scrapRevenue * 0.20) / totalCrewCount;
                          const shiftTips = Number(entry.tips) || 0;
                          const myTips = shiftTips / totalCrewCount;
                          const shiftEarnings = (baseWagePerHour * myHours) + myScrapBonus + myTips;
                          const effectiveRate = myHours > 0 ? shiftEarnings / myHours : 0;
                          const cogsPercent = entry.cogs_pct || 0;

                          return (
                            <tr key={entry.id} className="hover:bg-slate-50">
                              <td className="py-2 px-3">
                                {new Date(entry.entry_date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                              </td>
                              <td className="py-2 px-3">#{entry.truck_num}</td>
                              <td className="py-2 px-3 text-right">${shiftRevenue.toLocaleString()}</td>
                              <td className={`py-2 px-3 text-right ${cogsPercent < 40 ? 'text-emerald-600' : 'text-red-600'}`}>
                                {cogsPercent.toFixed(1)}%
                              </td>
                              <td className={`py-2 px-3 text-right ${shiftRPH >= 100 ? 'text-emerald-600' : 'text-amber-600'}`}>
                                ${shiftRPH.toFixed(0)}
                              </td>
                              <td className="py-2 px-3 text-right text-violet-600">${myTips.toFixed(0)}</td>
                              <td className="py-2 px-3 text-right font-semibold text-emerald-700">${effectiveRate.toFixed(2)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8 text-slate-500">
              <CalendarDays className="w-12 h-12 mx-auto mb-3 text-slate-300" />
              <p className="font-medium">No data found for selected period</p>
              <p className="text-sm mt-1">Make sure your name matches how it appears in daily entries.</p>
            </div>
          )}
        </div>
      </DataCard>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Main Form */}
        <div className="xl:col-span-2 space-y-6">
          {/* Date, Time & Truck Section */}
          <DataCard>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <Label htmlFor="entry_date" className="text-xs font-semibold uppercase tracking-wide text-slate-500">Shift Date</Label>
                <Input
                  id="entry_date"
                  type="date"
                  value={formData.entry_date}
                  onChange={(e) => updateField('entry_date', e.target.value)}
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="shift_start_time" className="text-xs font-semibold uppercase tracking-wide text-slate-500">Start Time</Label>
                <Input
                  id="shift_start_time"
                  type="time"
                  value={formData.shift_start_time}
                  onChange={(e) => updateField('shift_start_time', e.target.value)}
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="shift_end_time" className="text-xs font-semibold uppercase tracking-wide text-slate-500">End Time</Label>
                <Input
                  id="shift_end_time"
                  type="time"
                  value={formData.shift_end_time}
                  onChange={(e) => updateField('shift_end_time', e.target.value)}
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="truck_num" className="text-xs font-semibold uppercase tracking-wide text-slate-500">Truck #</Label>
                <Input
                  id="truck_num"
                  type="text"
                  value={formData.truck_num}
                  onChange={(e) => updateField('truck_num', parseInt(e.target.value) || 1)}
                  className="mt-1.5"
                />
              </div>
            </div>
          </DataCard>

          {/* Revenue Section */}
          <DataCard title="Revenue" subtitle="Sales and additional income">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <Label className="text-xs text-slate-500">Total Sales</Label>
                <p className="text-[11px] text-slate-400 mb-1">If multi-day job, enter today's portion</p>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
                  <Input
                    type="number"
                    step="0.01"
                    className="pl-7"
                    value={formData.sales_revenue || ''}
                    onChange={(e) => updateField('sales_revenue', parseFloat(e.target.value) || 0)}
                    placeholder="0.00"
                  />
                </div>
              </div>
              <div>
                <Label className="text-xs text-slate-500">Scrap Metal Revenue</Label>
                <p className="text-[11px] text-slate-400 mb-1">&nbsp;</p>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
                  <Input
                    type="number"
                    step="0.01"
                    className="pl-7"
                    value={formData.scrap_revenue || ''}
                    onChange={(e) => updateField('scrap_revenue', parseFloat(e.target.value) || 0)}
                    placeholder="0.00"
                  />
                </div>
              </div>
              <div>
                <Label className="text-xs text-slate-500">Total Revenue</Label>
                <p className="text-[11px] text-slate-400 mb-1">Auto-calculated</p>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
                  <Input
                    type="number"
                    step="0.01"
                    className="pl-7 bg-slate-50 font-semibold"
                    value={formData.total_revenue || ''}
                    readOnly
                    placeholder="0.00"
                  />
                </div>
              </div>
              <div>
                <Label className="text-xs text-slate-500">Tips</Label>
                <p className="text-[11px] text-slate-400 mb-1">Down to the penny</p>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
                  <Input
                    type="number"
                    step="0.01"
                    className="pl-7"
                    value={formData.tips || ''}
                    onChange={(e) => updateField('tips', parseFloat(e.target.value) || 0)}
                    placeholder="0.00"
                  />
                </div>
              </div>
            </div>
          </DataCard>

          {/* Job Tracking Section */}
          <DataCard title="Job Tracking" subtitle="Estimates and pre-quoted jobs">
            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label className="text-xs text-slate-500">Estimates Went To</Label>
                <p className="text-[11px] text-slate-400 mb-1">Exclude estimate-only jobs</p>
                <Input
                  type="number"
                  min="0"
                  className="mt-1"
                  value={formData.estimates_went_to || ''}
                  onChange={(e) => updateField('estimates_went_to', parseInt(e.target.value) || 0)}
                  placeholder="0"
                />
              </div>
              <div>
                <Label className="text-xs text-slate-500">Estimates Closed</Label>
                <p className="text-[11px] text-slate-400 mb-1">&nbsp;</p>
                <Input
                  type="number"
                  min="0"
                  className="mt-1"
                  value={formData.estimates_closed || ''}
                  onChange={(e) => updateField('estimates_closed', parseInt(e.target.value) || 0)}
                  placeholder="0"
                />
              </div>
              <div>
                <Label className="text-xs text-slate-500">Pre-Quoted Jobs</Label>
                <p className="text-[11px] text-slate-400 mb-1">&nbsp;</p>
                <Input
                  type="number"
                  min="0"
                  className="mt-1"
                  value={formData.pre_quoted_jobs || ''}
                  onChange={(e) => updateField('pre_quoted_jobs', parseInt(e.target.value) || 0)}
                  placeholder="0"
                />
              </div>
            </div>
            {formData.estimates_went_to > 0 && (
              <div className="mt-4 p-3 bg-slate-50 rounded-lg">
                <p className="text-sm">
                  <span className="text-slate-500">Close Rate:</span>{' '}
                  <span className="font-semibold text-slate-900">
                    {metrics.closeRate.toFixed(0)}%
                  </span>
                  <span className="text-slate-400 ml-2">
                    ({formData.estimates_closed} of {formData.estimates_went_to})
                  </span>
                </p>
              </div>
            )}
          </DataCard>

          {/* Crew Section - Dynamic Lead Techs & Junk Techs */}
          <DataCard title="Crew" subtitle="Lead techs and junk techs on the shift">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Lead Techs */}
              <div className="space-y-3">
                <Label className="text-xs text-slate-500 uppercase tracking-wide">Lead Tech(s)</Label>
                {formData.lead_techs.map((tech, index) => (
                  <div key={index} className="flex gap-2">
                    {crewMembers.length > 0 ? (
                      <Select
                        value={tech}
                        onValueChange={(value) => updateLeadTech(index, value)}
                      >
                        <SelectTrigger className="flex-1">
                          <SelectValue placeholder="Select Lead Tech" />
                        </SelectTrigger>
                        <SelectContent>
                          {crewMembers
                            .filter(m => m.role === 'driver' || m.role === 'crew_lead' || m.role === 'supervisor')
                            .map((member) => (
                              <SelectItem key={member.id} value={member.short_name || member.name}>
                                {member.name}
                                {member.hourly_rate && (
                                  <span className="text-slate-400 ml-2">(${member.hourly_rate}/hr)</span>
                                )}
                              </SelectItem>
                            ))}
                          {/* Also show all other crew in case they fill in */}
                          {crewMembers
                            .filter(m => m.role !== 'driver' && m.role !== 'crew_lead' && m.role !== 'supervisor')
                            .map((member) => (
                              <SelectItem key={member.id} value={member.short_name || member.name}>
                                {member.name}
                                {member.hourly_rate && (
                                  <span className="text-slate-400 ml-2">(${member.hourly_rate}/hr)</span>
                                )}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <Input
                        value={tech}
                        onChange={(e) => updateLeadTech(index, e.target.value)}
                        placeholder={`Lead Tech ${index + 1}`}
                        className="flex-1"
                      />
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeLeadTech(index)}
                      className="text-slate-400 hover:text-red-500 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addLeadTech}
                  className="w-full border-dashed text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Lead Tech
                </Button>
              </div>

              {/* Junk Techs */}
              <div className="space-y-3">
                <Label className="text-xs text-slate-500 uppercase tracking-wide">Junk Tech(s)</Label>
                {formData.junk_techs.map((tech, index) => (
                  <div key={index} className="flex gap-2">
                    {crewMembers.length > 0 ? (
                      <Select
                        value={tech}
                        onValueChange={(value) => updateJunkTech(index, value)}
                      >
                        <SelectTrigger className="flex-1">
                          <SelectValue placeholder="Select Junk Tech" />
                        </SelectTrigger>
                        <SelectContent>
                          {crewMembers
                            .filter(m => m.role === 'laborer')
                            .map((member) => (
                              <SelectItem key={member.id} value={member.short_name || member.name}>
                                {member.name}
                                {member.hourly_rate && (
                                  <span className="text-slate-400 ml-2">(${member.hourly_rate}/hr)</span>
                                )}
                              </SelectItem>
                            ))}
                          {/* Also show all other crew in case they fill in */}
                          {crewMembers
                            .filter(m => m.role !== 'laborer')
                            .map((member) => (
                              <SelectItem key={member.id} value={member.short_name || member.name}>
                                {member.name}
                                {member.hourly_rate && (
                                  <span className="text-slate-400 ml-2">(${member.hourly_rate}/hr)</span>
                                )}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <Input
                        value={tech}
                        onChange={(e) => updateJunkTech(index, e.target.value)}
                        placeholder={`Junk Tech ${index + 1}`}
                        className="flex-1"
                      />
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeJunkTech(index)}
                      className="text-slate-400 hover:text-red-500 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addJunkTech}
                  className="w-full border-dashed text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Junk Tech
                </Button>
              </div>
            </div>

            {/* Auto-calculated hours display */}
            <div className="mt-4 p-3 bg-slate-50 rounded-lg grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-slate-500">Lead Tech Hours:</span>{' '}
                <span className="font-semibold">{formData.driver_hours.toFixed(2)} hrs</span>
                <span className="text-slate-400 text-xs ml-1">
                  ({formData.lead_tech_count} × {calculateShiftDuration().toFixed(1)}h)
                </span>
              </div>
              <div>
                <span className="text-slate-500">Junk Tech Hours:</span>{' '}
                <span className="font-semibold">{formData.helper_hours.toFixed(2)} hrs</span>
                <span className="text-slate-400 text-xs ml-1">
                  ({formData.junk_tech_count} × {calculateShiftDuration().toFixed(1)}h)
                </span>
              </div>
            </div>
          </DataCard>

          {/* Costs Section */}
          <DataCard title="Costs" subtitle="Fuel, disposal, and other expenses">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div>
                <Label className="text-xs text-slate-500">Total Fuel Cost</Label>
                <p className="text-[11px] text-slate-400 mb-1">Down to the penny</p>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
                  <Input
                    type="number"
                    step="0.01"
                    className="pl-7"
                    value={formData.fuel_cost || ''}
                    onChange={(e) => updateField('fuel_cost', parseFloat(e.target.value) || 0)}
                    placeholder="0.00"
                  />
                </div>
              </div>
              <div>
                <Label className="text-xs text-slate-500">Total # of Dump Runs</Label>
                <p className="text-[11px] text-slate-400 mb-1">&nbsp;</p>
                <Input
                  type="number"
                  min="0"
                  className="mt-1"
                  value={formData.dump_runs || ''}
                  onChange={(e) => updateField('dump_runs', parseInt(e.target.value) || 0)}
                  placeholder="0"
                />
              </div>
              <div>
                <Label className="text-xs text-slate-500">Disposal Fees</Label>
                <p className="text-[11px] text-slate-400 mb-1">Down to the penny</p>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
                  <Input
                    type="number"
                    step="0.01"
                    className="pl-7"
                    value={formData.disposal_fees || ''}
                    onChange={(e) => updateField('disposal_fees', parseFloat(e.target.value) || 0)}
                    placeholder="0.00"
                  />
                </div>
              </div>
            </div>
          </DataCard>

          {/* Notes Section */}
          <DataCard title="Notes" subtitle="Additional comments or observations">
            <Textarea
              value={formData.notes}
              onChange={(e) => updateField('notes', e.target.value)}
              placeholder="Any notes about the day..."
              rows={3}
              className="resize-none"
            />
          </DataCard>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 pt-2">
            <Button
              variant="outline"
              onClick={() => handleSubmit(true)}
              disabled={saving || submitting}
              className="flex-1 sm:flex-none"
            >
              {saving ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-slate-300 border-t-slate-600 rounded-full animate-spin" />
                  Saving...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Save className="w-4 h-4" />
                  Save Draft
                </span>
              )}
            </Button>
            <Button
              onClick={() => handleSubmit(false)}
              disabled={saving || submitting}
              className={`flex-1 sm:flex-none ${editingEntryId ? 'bg-amber-600 hover:bg-amber-700' : 'bg-emerald-600 hover:bg-emerald-700'}`}
            >
              {submitting ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  {editingEntryId ? 'Updating...' : 'Submitting...'}
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Send className="w-4 h-4" />
                  {editingEntryId ? 'Update Entry' : 'Submit'}
                </span>
              )}
            </Button>
          </div>
        </div>

        {/* Sidebar - Live Performance Metrics */}
        <div className="space-y-4">
          {/* Your Performance Today - Like Matt's version */}
          <DataCard title="Your Performance Today" subtitle="Real-time calculations">
            <div className="space-y-4">
              {/* COGS Percentage */}
              <div className={`p-4 rounded-lg border ${
                cogsStatus.color === 'emerald' 
                  ? 'bg-emerald-50 border-emerald-200' 
                  : 'bg-red-50 border-red-200'
              }`}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">COGS Percentage</span>
                  <span className="text-lg">{cogsStatus.emoji}</span>
                </div>
                <p className={`text-3xl font-bold ${
                  cogsStatus.color === 'emerald' ? 'text-emerald-700' : 'text-red-700'
                }`}>
                  {metrics.cogsPercentage.toFixed(2)}%
                </p>
                <p className={`text-xs mt-1 ${
                  cogsStatus.color === 'emerald' ? 'text-emerald-600' : 'text-red-600'
                }`}>
                  {cogsStatus.text}
                </p>
                <p className="text-xs text-slate-400 mt-1">Target: &lt;35% (✅) or &lt;40% (👍)</p>
              </div>

              {/* Revenue Per Hour */}
              <div className={`p-4 rounded-lg border ${
                rphStatus.color === 'emerald' 
                  ? 'bg-emerald-50 border-emerald-200' 
                  : 'bg-red-50 border-red-200'
              }`}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Revenue Per Hour</span>
                  <span className="text-lg">{rphStatus.emoji}</span>
                </div>
                <p className={`text-3xl font-bold ${
                  rphStatus.color === 'emerald' ? 'text-emerald-700' : 'text-red-700'
                }`}>
                  ${metrics.revenuePerHour.toFixed(2)}
                </p>
                <p className={`text-xs mt-1 ${
                  rphStatus.color === 'emerald' ? 'text-emerald-600' : 'text-red-600'
                }`}>
                  {rphStatus.text}
                </p>
                <p className="text-xs text-slate-400 mt-1">Target: $115+ (✅) or $100+ (👍)</p>
              </div>

              {/* Hourly Wage Earned (22% of RPH) */}
              <div className="p-4 rounded-lg bg-violet-50 border border-violet-200">
                <div className="flex items-center gap-2 mb-1">
                  <DollarSign className="w-4 h-4 text-violet-600" />
                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Hourly Wage Earned</span>
                </div>
                <p className="text-3xl font-bold text-violet-700">
                  ${metrics.hourlyWageEarned.toFixed(2)}
                </p>
                <p className="text-xs text-slate-400 mt-1">22% of Revenue Per Hour</p>
                <p className="text-xs text-violet-600 mt-1 font-medium">Whichever is higher: hourly rate or commission</p>
              </div>

              {/* Total Hours */}
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                <div className="flex items-center gap-2 mb-1">
                  <Clock className="w-4 h-4 text-slate-500" />
                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Total Hours</span>
                </div>
                <p className="text-2xl font-bold text-slate-900">
                  {metrics.totalHours.toFixed(1)} hrs
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Shift: {calculateShiftDuration().toFixed(1)}h × {formData.lead_tech_count + formData.junk_tech_count} crew
                </p>
              </div>
            </div>
          </DataCard>

          {/* Recent Entries */}
          {recentEntries.length > 0 && (
            <DataCard title="Recent Entries" subtitle={canEdit ? "Click Edit to modify" : undefined} noPadding>
              <div className="divide-y divide-slate-100">
                {recentEntries.slice(0, canEdit ? 10 : 3).map((entry) => (
                  <div 
                    key={entry.id} 
                    className={`px-5 py-3 hover:bg-slate-50/50 ${editingEntryId === entry.id ? 'bg-amber-50 border-l-2 border-amber-400' : ''}`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-900">
                          {new Date(entry.entry_date + 'T00:00:00').toLocaleDateString()}
                        </p>
                        <p className="text-xs text-slate-500">
                          Truck #{entry.truck_num}
                          {entry.driver && <span className="ml-2">• {entry.driver}</span>}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className="text-sm font-semibold text-slate-900">
                            ${entry.total_revenue?.toLocaleString() || 0}
                          </p>
                          <p className="text-xs text-slate-500">
                            {entry.cogs_pct?.toFixed(1) || 0}% COGS
                          </p>
                        </div>
                        {canEdit && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => loadEntryForEdit(entry)}
                            className={`text-xs ${editingEntryId === entry.id ? 'text-amber-600' : 'text-blue-600 hover:text-blue-700'}`}
                          >
                            {editingEntryId === entry.id ? 'Editing...' : 'Edit'}
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </DataCard>
          )}
        </div>
      </div>
    </div>
  );
}
