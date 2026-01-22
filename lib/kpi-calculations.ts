/**
 * KPI Calculation Utilities
 * 
 * Functions to calculate key performance indicators from raw job and cost data.
 * Now supports both:
 * - Pre-aggregated KPIs from kpi_aggregations table (fast, auto-updated by triggers)
 * - Live calculation from raw data (fallback)
 * 
 * Main KPIs:
 * - Revenue Per Hour: Total revenue / hours worked
 * - COGS: Labor + Gas + Disposal fees
 * - Average Job Size: Total revenue / number of jobs
 */

import { supabase } from './supabase';

export interface KPICalculationResult {
  // Primary KPIs
  revenuePerHour: number;
  cogs: number;
  cogsPercentage: number;        // COGS as % of revenue
  averageJobSize: number;
  
  // Supporting data
  totalRevenue: number;
  totalHoursWorked: number;
  jobsCompleted: number;
  laborCosts: number;
  laborPercentage: number;       // Labor as % of revenue
  gasCosts: number;
  gasPercentage: number;         // Gas as % of revenue
  disposalCosts: number;
  disposalPercentage: number;    // Disposal as % of revenue
  
  // Additional metrics
  grossProfit: number;
  netProfit: number;
  jobsScheduled: number;
  jobsFailed: number;
  
  // Metadata
  dataSource: 'aggregated' | 'live';
  lastUpdated?: string;
}

/**
 * Try to fetch pre-aggregated KPIs from kpi_aggregations table
 */
async function fetchAggregatedKPIs(
  organizationId: string,
  startDate: Date,
  endDate: Date,
  periodType: 'daily' | 'weekly' | 'monthly'
): Promise<KPICalculationResult | null> {
  try {
    const { data, error } = await supabase
      .from('kpi_aggregations')
      .select('*')
      .eq('organization_id', organizationId)
      .eq('period_type', periodType)
      .gte('metric_date', startDate.toISOString().split('T')[0])
      .lte('metric_date', endDate.toISOString().split('T')[0])
      .is('truck_id', null); // Get org-wide aggregations

    if (error || !data || data.length === 0) {
      return null;
    }

    // Sum up all aggregations in the range
    const totals = data.reduce((acc, row) => ({
      totalRevenue: acc.totalRevenue + Number(row.total_revenue || 0),
      totalCosts: acc.totalCosts + Number(row.total_costs || 0),
      grossProfit: acc.grossProfit + Number(row.gross_profit || 0),
      netProfit: acc.netProfit + Number(row.net_profit || 0),
      jobsCompleted: acc.jobsCompleted + Number(row.jobs_completed || 0),
      jobsScheduled: acc.jobsScheduled + Number(row.jobs_scheduled || 0),
      jobsFailed: acc.jobsFailed + Number(row.jobs_failed || 0),
    }), {
      totalRevenue: 0,
      totalCosts: 0,
      grossProfit: 0,
      netProfit: 0,
      jobsCompleted: 0,
      jobsScheduled: 0,
      jobsFailed: 0,
    });

    // We still need hours from daily_entries for RPH
    const { data: entriesData } = await supabase
      .from('daily_entries')
      .select('driver_hours, helper_hours, fuel_cost, disposal_fees')
      .eq('organization_id', organizationId)
      .gte('entry_date', startDate.toISOString().split('T')[0])
      .lte('entry_date', endDate.toISOString().split('T')[0])
      .eq('is_submitted', true);

    const totalHours = entriesData?.reduce((sum, e) => 
      sum + Number(e.driver_hours || 0) + Number(e.helper_hours || 0), 0) || 0;
    
    const gasCosts = entriesData?.reduce((sum, e) => sum + Number(e.fuel_cost || 0), 0) || 0;
    const disposalCosts = entriesData?.reduce((sum, e) => sum + Number(e.disposal_fees || 0), 0) || 0;
    const laborCosts = totals.totalCosts - gasCosts - disposalCosts;

    const revenuePerHour = totalHours > 0 ? totals.totalRevenue / totalHours : 0;
    const averageJobSize = totals.jobsCompleted > 0 ? totals.totalRevenue / totals.jobsCompleted : 0;
    const cogsPercentage = totals.totalRevenue > 0 ? (totals.totalCosts / totals.totalRevenue) * 100 : 0;

    return {
      revenuePerHour,
      cogs: totals.totalCosts,
      cogsPercentage,
      averageJobSize,
      totalRevenue: totals.totalRevenue,
      totalHoursWorked: totalHours,
      jobsCompleted: totals.jobsCompleted,
      laborCosts,
      laborPercentage: totals.totalRevenue > 0 ? (laborCosts / totals.totalRevenue) * 100 : 0,
      gasCosts,
      gasPercentage: totals.totalRevenue > 0 ? (gasCosts / totals.totalRevenue) * 100 : 0,
      disposalCosts,
      disposalPercentage: totals.totalRevenue > 0 ? (disposalCosts / totals.totalRevenue) * 100 : 0,
      grossProfit: totals.grossProfit,
      netProfit: totals.netProfit,
      jobsScheduled: totals.jobsScheduled,
      jobsFailed: totals.jobsFailed,
      dataSource: 'aggregated',
      lastUpdated: data[data.length - 1]?.created_at,
    };
  } catch (error) {
    console.error('Error fetching aggregated KPIs:', error);
    return null;
  }
}

/**
 * Calculate all KPIs for a given organization and time period
 * First tries to use pre-aggregated data, falls back to live calculation
 */
export async function calculateKPIs(
  organizationId: string,
  startDate: Date,
  endDate: Date
): Promise<KPICalculationResult> {
  // Determine period type based on date range
  const daysDiff = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
  const periodType = daysDiff <= 7 ? 'daily' : daysDiff <= 31 ? 'weekly' : 'monthly';

  // Try to get pre-aggregated data first (much faster)
  const aggregatedResult = await fetchAggregatedKPIs(organizationId, startDate, endDate, periodType);
  if (aggregatedResult && aggregatedResult.totalRevenue > 0) {
    return aggregatedResult;
  }

  // Fall back to live calculation from raw data
  // Get all completed jobs in date range
  const { data: jobs, error: jobsError } = await supabase
    .from('jobs')
    .select('id, actual_price, actual_completion_time, actual_start_time, actual_duration_minutes, status, scheduled_date')
    .eq('organization_id', organizationId)
    .gte('scheduled_date', startDate.toISOString().split('T')[0])
    .lte('scheduled_date', endDate.toISOString().split('T')[0]);

  if (jobsError) {
    console.error('Error fetching jobs:', jobsError);
    throw new Error('Failed to load job data');
  }

  // Get all job costs in date range
  const { data: jobCosts, error: costsError } = await supabase
    .from('job_costs')
    .select('job_id, cost_type, amount')
    .eq('organization_id', organizationId)
    .in('job_id', jobs?.map(j => j.id) || []);

  if (costsError) {
    console.error('Error fetching job costs:', costsError);
    throw new Error('Failed to load cost data');
  }

  // Get all payments in date range
  const { data: payments, error: paymentsError } = await supabase
    .from('payments')
    .select('amount, job_id')
    .eq('organization_id', organizationId)
    .gte('payment_date', startDate.toISOString().split('T')[0])
    .lte('payment_date', endDate.toISOString().split('T')[0]);

  if (paymentsError) {
    console.error('Error fetching payments:', paymentsError);
    // Payments error is not critical, continue with job prices
  }

  // Calculate total revenue
  // Use actual_price from jobs, or sum of payments if available
  let totalRevenue = 0;
  const completedJobs = jobs?.filter(j => j.status === 'completed') || [];
  
  completedJobs.forEach(job => {
    if (job.actual_price) {
      totalRevenue += Number(job.actual_price);
    } else if (payments) {
      // Fallback to payments if actual_price not set
      const jobPayments = payments.filter(p => p.job_id === job.id);
      totalRevenue += jobPayments.reduce((sum, p) => sum + Number(p.amount), 0);
    }
  });

  // Calculate total hours worked
  // Sum actual_duration_minutes from completed jobs, or calculate from start/end times
  let totalHoursWorked = 0;
  completedJobs.forEach(job => {
    if (job.actual_duration_minutes) {
      totalHoursWorked += job.actual_duration_minutes / 60;
    } else if (job.actual_start_time && job.actual_completion_time) {
      const start = new Date(job.actual_start_time);
      const end = new Date(job.actual_completion_time);
      const hours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
      totalHoursWorked += hours;
    }
  });

  // Calculate COGS (Cost of Goods Sold)
  // Sum costs by type: labor, fuel (gas), disposal
  let laborCosts = 0;
  let gasCosts = 0;
  let disposalCosts = 0;

  jobCosts?.forEach(cost => {
    const amount = Number(cost.amount);
    switch (cost.cost_type) {
      case 'labor':
        laborCosts += amount;
        break;
      case 'fuel':
        gasCosts += amount;
        break;
      case 'disposal':
        disposalCosts += amount;
        break;
    }
  });

  const cogs = laborCosts + gasCosts + disposalCosts;

  // Calculate jobs metrics
  const jobsCompleted = completedJobs.length;
  const jobsScheduled = jobs?.length || 0;
  const jobsFailed = jobs?.filter(j => j.status === 'failed' || j.status === 'cancelled').length || 0;

  // Calculate primary KPIs
  const revenuePerHour = totalHoursWorked > 0 ? totalRevenue / totalHoursWorked : 0;
  const averageJobSize = jobsCompleted > 0 ? totalRevenue / jobsCompleted : 0;

  // Calculate percentages (as % of revenue)
  const cogsPercentage = totalRevenue > 0 ? (cogs / totalRevenue) * 100 : 0;
  const laborPercentage = totalRevenue > 0 ? (laborCosts / totalRevenue) * 100 : 0;
  const gasPercentage = totalRevenue > 0 ? (gasCosts / totalRevenue) * 100 : 0;
  const disposalPercentage = totalRevenue > 0 ? (disposalCosts / totalRevenue) * 100 : 0;

  // Calculate profit
  const grossProfit = totalRevenue - cogs;
  // Net profit would subtract overhead and other costs, but for now use gross profit
  const netProfit = grossProfit;

  return {
    revenuePerHour,
    cogs,
    cogsPercentage,
    averageJobSize,
    totalRevenue,
    totalHoursWorked,
    jobsCompleted,
    laborCosts,
    laborPercentage,
    gasCosts,
    gasPercentage,
    disposalCosts,
    disposalPercentage,
    grossProfit,
    netProfit,
    jobsScheduled,
    jobsFailed,
    dataSource: 'live',
  };
}

/**
 * Trigger a KPI recalculation for a specific organization
 * Useful for manual refresh or after bulk imports
 */
export async function triggerKPIRecalculation(organizationId: string): Promise<boolean> {
  try {
    const { error } = await supabase.rpc('recalculate_all_kpis', {
      p_organization_id: organizationId
    });
    
    if (error) {
      console.error('Error recalculating KPIs:', error);
      return false;
    }
    return true;
  } catch (error) {
    console.error('Error triggering KPI recalculation:', error);
    return false;
  }
}

/**
 * Get date range for a given period type
 */
export function getDateRange(periodType: 'daily' | 'weekly' | 'monthly' | 'quarterly', dateRange: 'current' | 'last' | 'ytd'): { start: Date; end: Date } {
  const now = new Date();
  let start: Date;
  let end: Date = new Date(now);

  if (dateRange === 'ytd') {
    start = new Date(now.getFullYear(), 0, 1);
    end = new Date(now);
    return { start, end };
  }

  const isLast = dateRange === 'last';

  switch (periodType) {
    case 'daily':
      start = new Date(now);
      start.setHours(0, 0, 0, 0);
      if (isLast) {
        start.setDate(start.getDate() - 1);
        end = new Date(start);
        end.setHours(23, 59, 59, 999);
      }
      break;

    case 'weekly':
      start = new Date(now);
      const dayOfWeek = start.getDay();
      const diff = start.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1); // Monday
      start.setDate(diff);
      start.setHours(0, 0, 0, 0);
      if (isLast) {
        start.setDate(start.getDate() - 7);
        end = new Date(start);
        end.setDate(end.getDate() + 6);
        end.setHours(23, 59, 59, 999);
      } else {
        end = new Date(now);
      }
      break;

    case 'monthly':
      start = new Date(now.getFullYear(), now.getMonth(), 1);
      start.setHours(0, 0, 0, 0);
      if (isLast) {
        start.setMonth(start.getMonth() - 1);
        end = new Date(start.getFullYear(), start.getMonth() + 1, 0);
        end.setHours(23, 59, 59, 999);
      } else {
        end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        end.setHours(23, 59, 59, 999);
      }
      break;

    case 'quarterly':
      const quarter = Math.floor(now.getMonth() / 3);
      start = new Date(now.getFullYear(), quarter * 3, 1);
      start.setHours(0, 0, 0, 0);
      if (isLast) {
        start.setMonth(start.getMonth() - 3);
        end = new Date(start.getFullYear(), start.getMonth() + 3, 0);
        end.setHours(23, 59, 59, 999);
      } else {
        end = new Date(now.getFullYear(), (quarter + 1) * 3, 0);
        end.setHours(23, 59, 59, 999);
      }
      break;
  }

  return { start, end };
}

