/**
 * Commission Calculation Utilities
 * 
 * Pay Formula (Hourly OR Commission, whichever is higher):
 * - Base Hourly Rate: $22/hr
 * - Commission Rate: 22% of Revenue Per Hour (RPH)
 * - Final Pay Rate: MAX(Base Hourly, Commission Rate) per hour
 * 
 * Additional Earnings:
 * - Scrap Bonus: 20% of scrap revenue ÷ crew count
 * - Tips: Total tips ÷ crew count
 * 
 * Drivers: Get full (100%) revenue credit for their entries
 * Helpers: Get 40% of revenue credit (split among multiple helpers)
 */

import { supabase } from './supabase';

// Pay rates
export const BASE_HOURLY_RATE = 22; // Base hourly rate
export const COMMISSION_RATE_PERCENT = 22; // 22% of RPH
export const SCRAP_COMMISSION_RATE = 0.20; // 20% of scrap revenue
export const HELPER_REVENUE_CREDIT = 0.40; // Helpers get 40% revenue credit

export interface CommissionCalculation {
  crew_member_id: string;
  crew_member_name: string;
  period_start: Date;
  period_end: Date;
  base_amount: number; // Total revenue credited
  commission_rate: number;
  commission_amount: number; // Total pay (base pay portion)
  commission_type: string;
  total_hours: number;
  total_jobs: number;
  role: 'driver' | 'helper';
  // New fields for detailed breakdown
  base_hourly_pay: number; // What they'd earn at $22/hr
  commission_pay: number; // What they'd earn at 22% of RPH
  effective_hourly_rate: number; // Actual rate used (higher of the two)
  scrap_bonus: number;
  tips_earned: number;
  total_earnings: number; // Everything combined
  pay_type: 'hourly' | 'commission'; // Which rate was used
}

/**
 * Calculate commissions for a given period and organization
 * Uses the MAX(base hourly, commission) formula
 */
export async function calculateCommissions(
  organizationId: string,
  periodStart: Date,
  periodEnd: Date,
  periodType: 'daily' | 'weekly' | 'monthly' = 'weekly',
  filterCrewMember?: string // Optional: filter to specific crew member
): Promise<CommissionCalculation[]> {
  
  const startDateStr = periodStart.toISOString().split('T')[0];
  const endDateStr = periodEnd.toISOString().split('T')[0];
  
  console.log(`Calculating commissions for org ${organizationId} from ${startDateStr} to ${endDateStr}`);

  // Load daily entries for the period
  let entries: any[] | null = null;

  // Try with organization_id filter first
  const result1 = await supabase
    .from('daily_entries')
    .select('*')
    .eq('organization_id', organizationId)
    .eq('is_submitted', true)
    .gte('entry_date', startDateStr)
    .lte('entry_date', endDateStr);

  if (!result1.error && result1.data && result1.data.length > 0) {
    entries = result1.data;
  } else {
    // Try without organization filter (for testing/demo)
    const result2 = await supabase
      .from('daily_entries')
      .select('*')
      .eq('is_submitted', true)
      .gte('entry_date', startDateStr)
      .lte('entry_date', endDateStr)
      .limit(100);

    if (!result2.error && result2.data && result2.data.length > 0) {
      entries = result2.data;
    } else {
      return [];
    }
  }

  if (!entries || entries.length === 0) {
    return [];
  }

  // Track crew members with detailed data
  const crewData = new Map<string, {
    totalRevenue: number;
    totalHours: number;
    totalJobs: number;
    role: 'driver' | 'helper';
    entries: number;
    scrapBonus: number;
    tipsEarned: number;
    // Track per-shift data for accurate calculations
    shifts: Array<{
      revenue: number;
      hours: number;
      scrap: number;
      tips: number;
      crewCount: number;
      // Full shift data for crew RPH calculation
      shiftTotalRevenue: number;
      shiftTotalHours: number;
    }>;
  }>();

  entries.forEach((entry: any) => {
    const revenue = Number(entry.total_revenue) || 0;
    const driverHours = Number(entry.driver_hours) || 0;
    const helperHours = Number(entry.helper_hours) || 0;
    const jobs = Number(entry.total_jobs) || 0;
    const scrapRevenue = Number(entry.scrap_revenue) || 0;
    const tips = Number(entry.tips) || 0;
    
    // Count crew for this shift
    const leadTechCount = entry.lead_tech_count || 1;
    const junkTechCount = entry.junk_tech_count || 1;
    const totalCrewCount = leadTechCount + junkTechCount;

    // Process driver(s) - get 100% revenue credit
    if (entry.driver && entry.driver.trim()) {
      const drivers = entry.driver
        .split(/[,\/]/)
        .map((d: string) => d.trim())
        .filter((d: string) => d.length > 0);
      
      if (drivers.length > 0) {
        const revenuePerDriver = revenue / drivers.length;
        const hoursPerDriver = driverHours / drivers.length;
        const jobsPerDriver = jobs / drivers.length;
        const scrapPerPerson = (scrapRevenue * SCRAP_COMMISSION_RATE) / totalCrewCount;
        const tipsPerPerson = tips / totalCrewCount;

        // Calculate total shift hours for crew RPH
        const shiftTotalHours = driverHours + helperHours;
        
        drivers.forEach((driverName: string) => {
          const key = driverName.toLowerCase();
          
          // Skip if filtering to specific crew member
          if (filterCrewMember && key !== filterCrewMember.toLowerCase()) {
            return;
          }
          
          if (!crewData.has(key)) {
            crewData.set(key, { 
              totalRevenue: 0, 
              totalHours: 0, 
              totalJobs: 0, 
              role: 'driver',
              entries: 0,
              scrapBonus: 0,
              tipsEarned: 0,
              shifts: []
            });
          }
          const data = crewData.get(key)!;
          data.totalRevenue += revenuePerDriver;
          data.totalHours += hoursPerDriver;
          data.totalJobs += jobsPerDriver;
          data.scrapBonus += scrapPerPerson;
          data.tipsEarned += tipsPerPerson;
          data.entries += 1;
          data.shifts.push({
            revenue: revenuePerDriver,
            hours: hoursPerDriver,
            scrap: scrapPerPerson,
            tips: tipsPerPerson,
            crewCount: totalCrewCount,
            shiftTotalRevenue: revenue,
            shiftTotalHours: shiftTotalHours
          });
        });
      }
    }

    // Process helper(s) / junk tech - get 40% revenue credit
    if (entry.junk_tech && entry.junk_tech.trim()) {
      const helpers = entry.junk_tech
        .split(/[,\/]/)
        .map((h: string) => h.trim())
        .filter((h: string) => h.length > 0);
      
      if (helpers.length > 0) {
        const helperRevenuePool = revenue * HELPER_REVENUE_CREDIT;
        const revenuePerHelper = helperRevenuePool / helpers.length;
        const hoursPerHelper = helperHours / helpers.length;
        const jobsPerHelper = jobs / helpers.length;
        const scrapPerPerson = (scrapRevenue * SCRAP_COMMISSION_RATE) / totalCrewCount;
        const tipsPerPerson = tips / totalCrewCount;
        
        // Calculate total shift hours for crew RPH
        const shiftTotalHours = driverHours + helperHours;

        helpers.forEach((helperName: string) => {
          const key = helperName.toLowerCase();
          
          // Skip if filtering to specific crew member
          if (filterCrewMember && key !== filterCrewMember.toLowerCase()) {
            return;
          }
          
          if (!crewData.has(key)) {
            crewData.set(key, { 
              totalRevenue: 0, 
              totalHours: 0, 
              totalJobs: 0, 
              role: 'helper',
              entries: 0,
              scrapBonus: 0,
              tipsEarned: 0,
              shifts: []
            });
          }
          const data = crewData.get(key)!;
          data.totalRevenue += revenuePerHelper;
          data.totalHours += hoursPerHelper;
          data.totalJobs += jobsPerHelper;
          data.scrapBonus += scrapPerPerson;
          data.tipsEarned += tipsPerPerson;
          data.entries += 1;
          data.shifts.push({
            revenue: revenuePerHelper,
            hours: hoursPerHelper,
            scrap: scrapPerPerson,
            tips: tipsPerPerson,
            crewCount: totalCrewCount,
            shiftTotalRevenue: revenue,
            shiftTotalHours: shiftTotalHours
          });
        });
      }
    }
  });

  // Calculate pay using MAX(base hourly, commission) formula
  const calculations: CommissionCalculation[] = [];

  crewData.forEach((data, crewKey) => {
    if (data.totalHours <= 0) {
      return;
    }

    // Calculate what they'd earn each way
    const baseHourlyPay = BASE_HOURLY_RATE * data.totalHours;
    
    // Calculate commission per shift, accounting for crew count
    // Commission = (crew RPH / crew count) × 22% × hours
    let commissionPay = 0;
    data.shifts.forEach(shift => {
      if (shift.hours > 0 && shift.shiftTotalHours > 0) {
        // Crew RPH for this shift (total revenue / total crew hours)
        const crewRPH = shift.shiftTotalRevenue / shift.shiftTotalHours;
        // Per-person RPH = crew RPH / crew count
        const perPersonRPH = crewRPH / shift.crewCount;
        // Commission rate per hour
        const commissionRatePerHour = perPersonRPH * (COMMISSION_RATE_PERCENT / 100);
        // For this shift, use the higher of base or commission
        const effectiveRateForShift = Math.max(BASE_HOURLY_RATE, commissionRatePerHour);
        commissionPay += effectiveRateForShift * shift.hours;
      }
    });
    
    // Average metrics for display
    const revenuePerHour = data.totalRevenue / data.totalHours;
    const commissionRate = commissionPay / data.totalHours;
    
    // Use the per-shift calculation which already applies MAX
    const basePay = commissionPay;
    const effectiveHourlyRate = basePay / data.totalHours;
    
    // Total earnings = base pay + scrap bonus + tips
    const totalEarnings = basePay + data.scrapBonus + data.tipsEarned;
    
    // Determine if commission was higher than base (for display purposes)
    const useCommission = effectiveHourlyRate > BASE_HOURLY_RATE;

    // Format crew name
    const displayName = crewKey
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');

    calculations.push({
      crew_member_id: crewKey,
      crew_member_name: displayName,
      period_start: periodStart,
      period_end: periodEnd,
      base_amount: data.totalRevenue,
      commission_rate: COMMISSION_RATE_PERCENT,
      commission_amount: basePay, // The base pay portion (hourly or commission)
      commission_type: useCommission ? 'commission' : 'hourly',
      total_hours: data.totalHours,
      total_jobs: data.totalJobs,
      role: data.role,
      // Detailed breakdown
      base_hourly_pay: baseHourlyPay,
      commission_pay: basePay, // This now reflects the per-shift MAX calculation
      effective_hourly_rate: effectiveHourlyRate,
      scrap_bonus: data.scrapBonus,
      tips_earned: data.tipsEarned,
      total_earnings: totalEarnings,
      pay_type: useCommission ? 'commission' : 'hourly',
    });
  });

  // Sort by total earnings descending
  calculations.sort((a, b) => b.total_earnings - a.total_earnings);
  
  return calculations;
}

/**
 * Get list of all crew members who have worked in a period
 */
export async function getCrewMembers(
  organizationId: string,
  periodStart: Date,
  periodEnd: Date
): Promise<string[]> {
  const startDateStr = periodStart.toISOString().split('T')[0];
  const endDateStr = periodEnd.toISOString().split('T')[0];

  const { data, error } = await supabase
    .from('daily_entries')
    .select('driver, junk_tech')
    .eq('organization_id', organizationId)
    .eq('is_submitted', true)
    .gte('entry_date', startDateStr)
    .lte('entry_date', endDateStr);

  if (error || !data) {
    return [];
  }

  const crewSet = new Set<string>();
  
  data.forEach((entry: any) => {
    if (entry.driver) {
      entry.driver.split(/[,\/]/).forEach((name: string) => {
        const trimmed = name.trim();
        if (trimmed) crewSet.add(trimmed);
      });
    }
    if (entry.junk_tech) {
      entry.junk_tech.split(/[,\/]/).forEach((name: string) => {
        const trimmed = name.trim();
        if (trimmed) crewSet.add(trimmed);
      });
    }
  });

  return Array.from(crewSet).sort();
}

/**
 * Save commission calculations to database
 */
export async function saveCommissions(
  organizationId: string,
  calculations: CommissionCalculation[]
): Promise<void> {
  if (calculations.length === 0) {
    return;
  }

  const commissionRecords = calculations.map(calc => ({
    organization_id: organizationId,
    crew_member_id: calc.crew_member_id,
    period_start: calc.period_start.toISOString().split('T')[0],
    period_end: calc.period_end.toISOString().split('T')[0],
    period_type: 'weekly',
    base_amount: calc.base_amount,
    commission_rate: calc.commission_rate,
    commission_amount: calc.commission_amount,
    commission_type: calc.commission_type,
    status: 'pending',
  }));

  const { error } = await supabase
    .from('commissions')
    .insert(commissionRecords);

  if (error) {
    console.error('Error saving commissions:', error);
  }
}
