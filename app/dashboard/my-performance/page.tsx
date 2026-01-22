'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { PageHeader, DataCard } from '@/components/ops';
import { 
  TrendingUp,
  DollarSign,
  Clock,
  Truck,
  Banknote,
  Wallet,
  Calendar,
} from 'lucide-react';

// Labor rates
const BASE_HOURLY_RATE = 22; // Base hourly rate for crew
const COMMISSION_RATE = 0.22; // 22% of RPH
const SCRAP_COMMISSION_RATE = 0.20; // 20% of scrap revenue

export default function MyPerformancePage() {
  const { profile, loading: authLoading } = useAuth();
  const [kpiDateRange, setKpiDateRange] = useState({
    start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0],
  });
  const [historicalKPIs, setHistoricalKPIs] = useState<{
    totalRevenue: number;
    revenuePerHour: number;           // RPH divided by crew count
    commissionRate: number;           // 22% of RPH (per person)
    yourTips: number;                 // Tips divided by crew count
    yourScrapBonus: number;           // 20% of scrap divided by crew count
    effectiveHourlyRate: number;      // Total earnings / hours
    totalHours: number;
    totalJobs: number;
    daysWorked: number;
    avgHoursPerDay: number;
    totalEarnings: number;            // All earnings combined
  } | null>(null);
  const [loadingKPIs, setLoadingKPIs] = useState(false);
  const [recentEntries, setRecentEntries] = useState<any[]>([]);

  useEffect(() => {
    if (!profile?.organization_id || !profile?.full_name) return;
    loadHistoricalKPIs();
    loadRecentEntries();
  }, [profile?.organization_id, profile?.full_name, kpiDateRange]);

  const loadHistoricalKPIs = async () => {
    if (!profile?.organization_id || !profile?.full_name) return;
    
    setLoadingKPIs(true);
    try {
      // Get all entries for the organization in the date range
      const { data, error } = await supabase
        .from('daily_entries')
        .select('*')
        .eq('organization_id', profile.organization_id)
        .eq('is_submitted', true)
        .gte('entry_date', kpiDateRange.start)
        .lte('entry_date', kpiDateRange.end);

      if (error) throw error;

      if (!data || data.length === 0) {
        setHistoricalKPIs(null);
        return;
      }

      // Filter entries where this crew member worked
      // Check if their name appears in driver or junk_tech fields
      const crewName = profile.full_name.trim();
      const myEntries = data.filter(entry => {
        const driver = (entry.driver || '').toLowerCase();
        const junkTech = (entry.junk_tech || '').toLowerCase();
        const nameLower = crewName.toLowerCase();
        
        // Check if name appears in either field (handles comma-separated lists)
        return driver.includes(nameLower) || junkTech.includes(nameLower);
      });

      if (myEntries.length === 0) {
        setHistoricalKPIs(null);
        return;
      }

      // Calculate hours worked and earnings per shift
      let totalHours = 0;
      let totalEarnings = 0;
      let yourTotalTips = 0;
      let yourTotalScrapBonus = 0;
      let totalRevenue = 0;
      let totalJobs = 0;
      
      myEntries.forEach(entry => {
        const driver = (entry.driver || '').toLowerCase();
        const junkTech = (entry.junk_tech || '').toLowerCase();
        const nameLower = crewName.toLowerCase();
        
        const isDriver = driver.includes(nameLower);
        const isJunkTech = junkTech.includes(nameLower);
        
        // Count crew members for this shift
        const leadTechCount = entry.lead_tech_count || 1;
        const junkTechCount = entry.junk_tech_count || 1;
        const totalCrewCount = leadTechCount + junkTechCount;
        
        // Get hours for this person
        let myHours = 0;
        if (isDriver && isJunkTech) {
          myHours = Number(entry.driver_hours) || 0;
        } else if (isDriver) {
          myHours = Number(entry.driver_hours) || 0;
        } else if (isJunkTech) {
          myHours = Number(entry.helper_hours) || 0;
        }
        totalHours += myHours;
        
        // Calculate RPH divided by crew count
        const shiftTotalHours = (Number(entry.driver_hours) || 0) + (Number(entry.helper_hours) || 0);
        const shiftRevenue = Number(entry.total_revenue) || 0;
        const crewRPH = shiftTotalHours > 0 ? shiftRevenue / shiftTotalHours : 0;
        
        // Per-person RPH is crew RPH divided by crew count
        const myRPH = crewRPH / totalCrewCount;
        
        // Commission is 22% of per-person RPH
        const commissionPerHour = myRPH * COMMISSION_RATE;
        
        // Base wage is the higher of: base hourly rate OR commission rate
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
        // (base_wage * hours) + scrap_bonus + tips
        const shiftEarnings = (baseWagePerHour * myHours) + myScrapBonus + myTips;
        totalEarnings += shiftEarnings;
        
        totalRevenue += shiftRevenue;
        totalJobs += Number(entry.total_jobs) || 0;
      });

      const daysWorked = myEntries.length;
      const avgHoursPerDay = daysWorked > 0 ? totalHours / daysWorked : 0;
      
      // Average metrics across all shifts
      // Calculate weighted average per-person RPH (total earnings method gives more accurate picture)
      const avgCrewRPH = totalHours > 0 ? totalRevenue / totalHours : 0;
      // For display, we show avg crew RPH and calculate commission based on effective rate
      const avgCommissionRate = totalHours > 0 
        ? (totalEarnings - yourTotalScrapBonus - yourTotalTips) / totalHours 
        : 0;
      
      // Effective hourly rate = total earnings / total hours
      const effectiveHourlyRate = totalHours > 0 ? totalEarnings / totalHours : 0;

      setHistoricalKPIs({
        totalRevenue,
        revenuePerHour: avgCrewRPH,
        commissionRate: avgCommissionRate,
        yourTips: yourTotalTips,
        yourScrapBonus: yourTotalScrapBonus,
        effectiveHourlyRate,
        totalHours,
        totalJobs,
        daysWorked,
        avgHoursPerDay,
        totalEarnings,
      });
    } catch (error) {
      console.error('Error loading historical KPIs:', error);
      setHistoricalKPIs(null);
    } finally {
      setLoadingKPIs(false);
    }
  };

  const loadRecentEntries = async () => {
    if (!profile?.organization_id || !profile?.full_name) return;
    
    try {
      const { data, error } = await supabase
        .from('daily_entries')
        .select('*')
        .eq('organization_id', profile.organization_id)
        .eq('is_submitted', true)
        .order('entry_date', { ascending: false })
        .limit(10);

      if (error) throw error;

      if (!data) return;

      // Filter to only entries where this person worked
      const crewName = profile.full_name.trim().toLowerCase();
      const myEntries = data.filter(entry => {
        const driver = (entry.driver || '').toLowerCase();
        const junkTech = (entry.junk_tech || '').toLowerCase();
        return driver.includes(crewName) || junkTech.includes(crewName);
      });

      setRecentEntries(myEntries.slice(0, 5));
    } catch (error) {
      console.error('Error loading recent entries:', error);
    }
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

  if (!profile?.full_name) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <p className="text-slate-500">Unable to load your performance data.</p>
          <p className="text-sm text-slate-400 mt-2">Please ensure your profile has a name set.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Performance"
        subtitle={`Your pay, commission & performance metrics`}
      />

      {/* Pay Summary Section */}
      <DataCard title="Your Pay Performance" subtitle="Metrics that impact your paycheck">
        <div className="space-y-4">
          {/* Date Range Selection */}
          <div className="flex items-center gap-4 flex-wrap">
            {/* Quick Date Presets */}
            <select
              value=""
              onChange={(e) => {
                const today = new Date();
                const todayStr = today.toISOString().split('T')[0];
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
                    start = yesterday.toISOString().split('T')[0];
                    end = start;
                    break;
                  case 'thisWeek':
                    const thisWeekStart = new Date(today);
                    thisWeekStart.setDate(today.getDate() - today.getDay());
                    start = thisWeekStart.toISOString().split('T')[0];
                    end = todayStr;
                    break;
                  case 'lastWeek':
                    const lastWeekEnd = new Date(today);
                    lastWeekEnd.setDate(today.getDate() - today.getDay() - 1);
                    const lastWeekStart = new Date(lastWeekEnd);
                    lastWeekStart.setDate(lastWeekEnd.getDate() - 6);
                    start = lastWeekStart.toISOString().split('T')[0];
                    end = lastWeekEnd.toISOString().split('T')[0];
                    break;
                  case 'thisMonth':
                    start = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
                    end = todayStr;
                    break;
                  case 'lastMonth':
                    const lastMonthStart = new Date(today.getFullYear(), today.getMonth() - 1, 1);
                    const lastMonthEnd = new Date(today.getFullYear(), today.getMonth(), 0);
                    start = lastMonthStart.toISOString().split('T')[0];
                    end = lastMonthEnd.toISOString().split('T')[0];
                    break;
                  case 'last30':
                    start = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
                    end = todayStr;
                    break;
                  case 'ytd':
                    start = new Date(today.getFullYear(), 0, 1).toISOString().split('T')[0];
                    end = todayStr;
                    break;
                  default:
                    return;
                }
                setKpiDateRange({ start, end });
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
          </div>

          {/* KPI Display */}
          {loadingKPIs ? (
            <div className="flex items-center justify-center py-8">
              <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : historicalKPIs ? (
            <div className="space-y-6">
              {/* HERO: Effective Hourly Rate - The main number they care about */}
              <div className="p-6 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl border border-emerald-400 text-white">
                <div className="flex items-center gap-2 mb-3">
                  <DollarSign className="w-6 h-6 text-emerald-100" />
                  <p className="text-sm font-semibold uppercase tracking-wide text-emerald-100">Effective Hourly Rate</p>
                </div>
                <p className="text-5xl font-bold">
                  ${historicalKPIs.effectiveHourlyRate.toFixed(2)}/hr
                </p>
                <p className="text-emerald-100 mt-3 text-sm">
                  Your actual average earnings per hour worked (base pay + scrap + tips)
                </p>
                <div className="mt-4 pt-4 border-t border-emerald-400/30">
                  <p className="text-emerald-100 text-xs">
                    Total Earnings: <span className="font-bold text-white">${historicalKPIs.totalEarnings.toFixed(2)}</span> over <span className="font-bold text-white">{historicalKPIs.totalHours.toFixed(1)}</span> hours
                  </p>
                </div>
              </div>

              {/* Earnings Breakdown */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Base Pay Component */}
                <div className="p-5 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="flex items-center gap-2 mb-2">
                    <Wallet className="w-4 h-4 text-slate-600" />
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">Base Pay Rate</p>
                  </div>
                  <p className="text-2xl font-bold text-slate-900">
                    ${historicalKPIs.commissionRate.toFixed(2)}/hr
                  </p>
                  {historicalKPIs.commissionRate > BASE_HOURLY_RATE ? (
                    <>
                      <p className="text-xs text-emerald-600 mt-2">
                        Commission rate (higher than ${BASE_HOURLY_RATE}/hr base)
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        (22% of your RPH)
                      </p>
                    </>
                  ) : (
                    <p className="text-xs text-slate-500 mt-2">
                      Base rate (22% commission would be lower)
                    </p>
                  )}
                </div>

                {/* Scrap Bonus */}
                <div className="p-5 bg-amber-50 rounded-xl border border-amber-200">
                  <div className="flex items-center gap-2 mb-2">
                    <TrendingUp className="w-4 h-4 text-amber-600" />
                    <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">Your Scrap Bonus</p>
                  </div>
                  <p className="text-2xl font-bold text-amber-700">
                    ${historicalKPIs.yourScrapBonus.toFixed(2)}
                  </p>
                  <p className="text-xs text-amber-600 mt-2">
                    20% of scrap ÷ crew
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    ${(historicalKPIs.yourScrapBonus / historicalKPIs.daysWorked).toFixed(2)} avg per shift
                  </p>
                </div>

                {/* Your Tips */}
                <div className="p-5 bg-violet-50 rounded-xl border border-violet-200">
                  <div className="flex items-center gap-2 mb-2">
                    <Banknote className="w-4 h-4 text-violet-600" />
                    <p className="text-xs font-semibold uppercase tracking-wide text-violet-700">Your Tips</p>
                  </div>
                  <p className="text-2xl font-bold text-violet-700">
                    ${historicalKPIs.yourTips.toFixed(2)}
                  </p>
                  <p className="text-xs text-violet-600 mt-2">
                    Tips ÷ crew count
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    ${(historicalKPIs.yourTips / historicalKPIs.daysWorked).toFixed(2)} avg per shift
                  </p>
                </div>
              </div>

              {/* Work Stats */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {/* Revenue Per Hour */}
                <div className={`p-4 rounded-xl border ${
                  historicalKPIs.revenuePerHour >= 115
                    ? 'bg-emerald-50 border-emerald-200'
                    : historicalKPIs.revenuePerHour >= 100
                    ? 'bg-emerald-50/50 border-emerald-200'
                    : 'bg-amber-50 border-amber-200'
                }`}>
                  <div className="flex items-center gap-2 mb-2">
                    <TrendingUp className={`w-4 h-4 ${
                      historicalKPIs.revenuePerHour >= 100 ? 'text-emerald-600' : 'text-amber-600'
                    }`} />
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">Crew RPH</p>
                  </div>
                  <p className={`text-2xl font-bold ${
                    historicalKPIs.revenuePerHour >= 100 ? 'text-emerald-700' : 'text-amber-700'
                  }`}>
                    ${historicalKPIs.revenuePerHour.toFixed(2)}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Target: $100+
                  </p>
                </div>

                {/* Total Hours */}
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="flex items-center gap-2 mb-2">
                    <Clock className="w-4 h-4 text-slate-500" />
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Your Hours</p>
                  </div>
                  <p className="text-2xl font-bold text-slate-900">
                    {historicalKPIs.totalHours.toFixed(1)}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {historicalKPIs.avgHoursPerDay.toFixed(1)} avg/day
                  </p>
                </div>

                {/* Days Worked */}
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="flex items-center gap-2 mb-2">
                    <Calendar className="w-4 h-4 text-slate-500" />
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Days Worked</p>
                  </div>
                  <p className="text-2xl font-bold text-slate-900">
                    {historicalKPIs.daysWorked}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    In selected period
                  </p>
                </div>

                {/* Total Jobs */}
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="flex items-center gap-2 mb-2">
                    <Truck className="w-4 h-4 text-slate-500" />
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Jobs Completed</p>
                  </div>
                  <p className="text-2xl font-bold text-slate-900">
                    {historicalKPIs.totalJobs}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    ${historicalKPIs.totalJobs > 0 ? (historicalKPIs.totalRevenue / historicalKPIs.totalJobs).toFixed(0) : 0} avg
                  </p>
                </div>
              </div>

              {/* How It's Calculated - Educational */}
              <div className="p-4 bg-blue-50 rounded-xl border border-blue-200">
                <div className="flex items-center gap-2 mb-3">
                  <DollarSign className="w-5 h-5 text-blue-600" />
                  <p className="text-sm font-semibold text-blue-700">How Your Effective Hourly Rate is Calculated</p>
                </div>
                <div className="text-sm text-blue-800 space-y-1">
                  <p>• <strong>Base Pay:</strong> Higher of ${BASE_HOURLY_RATE}/hr OR 22% of Revenue Per Hour</p>
                  <p>• <strong>Scrap Bonus:</strong> 20% of scrap revenue ÷ number of crew</p>
                  <p>• <strong>Tips:</strong> Total tips ÷ number of crew</p>
                  <p className="pt-2 border-t border-blue-200 mt-2">
                    <strong>Formula:</strong> (Base × Hours) + Scrap Bonus + Tips = Total ÷ Hours = <strong>Effective Rate</strong>
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-slate-500">
              No data available for selected date range. Make sure your name matches how it appears in daily entries.
            </div>
          )}
        </div>
      </DataCard>

      {/* Recent Shifts */}
      {recentEntries.length > 0 && (
        <DataCard title="Recent Shifts" subtitle="Your effective hourly rate by day" noPadding>
          <div className="divide-y divide-slate-100">
            {recentEntries.map((entry) => {
              // Calculate effective hourly rate for this shift
              const crewName = profile?.full_name?.trim().toLowerCase() || '';
              const driver = (entry.driver || '').toLowerCase();
              const junkTech = (entry.junk_tech || '').toLowerCase();
              const isDriver = driver.includes(crewName);
              
              // Get crew count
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
              
              // Tips divided by crew count
              const shiftTips = Number(entry.tips) || 0;
              const myTips = shiftTips / totalCrewCount;
              
              // Calculate total earnings and effective rate for this shift
              const shiftEarnings = (baseWagePerHour * myHours) + myScrapBonus + myTips;
              const effectiveRate = myHours > 0 ? shiftEarnings / myHours : 0;
              
              return (
                <div key={entry.id} className="px-5 py-4 hover:bg-slate-50/50">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-900">
                        {new Date(entry.entry_date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                      </p>
                      <p className="text-xs text-slate-500">
                        Truck #{entry.truck_num} • {entry.total_jobs || 0} jobs • {totalCrewCount} crew
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-emerald-700">
                        ${effectiveRate.toFixed(2)}/hr
                      </p>
                      <div className="flex gap-2 text-xs text-slate-500 justify-end">
                        {myScrapBonus > 0 && (
                          <span className="text-amber-600">+${myScrapBonus.toFixed(0)} scrap</span>
                        )}
                        {myTips > 0 && (
                          <span className="text-violet-600">+${myTips.toFixed(0)} tips</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </DataCard>
      )}
    </div>
  );
}

