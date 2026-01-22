/**
 * Bonus Calculation Utilities
 * 
 * Bonus Formula:
 * - Revenue per hour for truck = total_revenue / total_hours
 * - Revenue per hour per person = (revenue per hour for truck) / number of people
 * - Bonus rate = 22% of revenue per hour per person
 * - If bonus rate > hourly wage, they earn bonus rate instead of regular wage
 * 
 * Example:
 * - $1800 revenue in 8 hours = $225 revenue/hour for truck
 * - 2 people work = $112.5 per person
 * - $112.5 × 0.22 = $24.75 per hour
 * - If hourly wage is $22, they earn $24.75 instead
 */

import { supabase } from './supabase';

export const BONUS_RATE_PERCENT = 22; // 22% of revenue per hour per person

export interface BonusCalculation {
  employee_name: string;
  entry_date: string;
  truck_num: number;
  total_revenue: number;
  total_hours: number;
  revenue_per_hour_truck: number;
  crew_count: number;
  revenue_per_hour_per_person: number;
  bonus_rate_per_hour: number;
  hourly_wage: number;
  hours_worked: number;
  regular_pay: number; // hours × hourly_wage
  bonus_pay: number; // hours × bonus_rate (if bonus_rate > hourly_wage)
  total_bonus_earned: number; // The extra amount earned (bonus_pay - regular_pay)
  effective_rate: number; // The rate actually used
  used_bonus: boolean; // Whether bonus rate was higher than hourly wage
}

/**
 * Calculate bonuses for a given period and employee
 */
export async function calculateBonuses(
  organizationId: string,
  startDate: Date,
  endDate: Date,
  employeeName?: string // Optional: filter to specific employee
): Promise<BonusCalculation[]> {
  const startDateStr = startDate.toISOString().split('T')[0];
  const endDateStr = endDate.toISOString().split('T')[0];

  console.log(`Calculating bonuses for org ${organizationId} from ${startDateStr} to ${endDateStr}`);

  // Load daily entries for the period
  // Include both submitted and unsubmitted entries for bonus calculation
  const { data: entries, error } = await supabase
    .from('daily_entries')
    .select('*')
    .eq('organization_id', organizationId)
    .gte('entry_date', startDateStr)
    .lte('entry_date', endDateStr)
    .order('entry_date', { ascending: true });

  if (error) {
    console.error('Error loading daily entries:', error);
    return [];
  }

  if (!entries || entries.length === 0) {
    console.log('No daily entries found for the selected date range');
    return [];
  }

  console.log(`Found ${entries.length} daily entries for bonus calculation`);

  // Get organization settings for default wages (fallback)
  const { data: orgSettings } = await supabase
    .from('organizations')
    .select('lead_tech_rate, junk_tech_rate')
    .eq('id', organizationId)
    .single();

  const defaultLeadTechRate = Number(orgSettings?.lead_tech_rate) || 22;
  const defaultJunkTechRate = Number(orgSettings?.junk_tech_rate) || 18;

  // Load all crew members with their hourly rates
  const { data: crewMembers } = await supabase
    .from('crew_members')
    .select('name, short_name, hourly_rate, role')
    .eq('organization_id', organizationId)
    .eq('is_active', true);

  // Create a map of employee name -> hourly rate
  // Store both full name and short name variations
  const employeeWageMap = new Map<string, number>();
  if (crewMembers) {
    crewMembers.forEach((member: any) => {
      const hourlyRate = Number(member.hourly_rate);
      if (!hourlyRate) return;

      // Add full name
      if (member.name) {
        const fullName = member.name.trim().toLowerCase();
        employeeWageMap.set(fullName, hourlyRate);
        
        // Also add first name only (for partial matching)
        const firstName = fullName.split(' ')[0];
        if (firstName && firstName !== fullName) {
          // Only set if not already set (prefer full name match)
          if (!employeeWageMap.has(firstName)) {
            employeeWageMap.set(firstName, hourlyRate);
          }
        }
      }

      // Add short name if it exists
      if (member.short_name) {
        const shortName = member.short_name.trim().toLowerCase();
        employeeWageMap.set(shortName, hourlyRate);
      }
    });
  }

  const calculations: BonusCalculation[] = [];

  entries.forEach((entry: any) => {
    const totalRevenue = Number(entry.total_revenue) || 0;
    const driverHours = Number(entry.driver_hours) || 0;
    const helperHours = Number(entry.helper_hours) || 0;
    const totalHours = driverHours + helperHours;

    if (totalRevenue <= 0 || totalHours <= 0) {
      console.log(`Skipping entry ${entry.entry_date}: no revenue (${totalRevenue}) or hours (${totalHours})`);
      return; // Skip entries with no revenue or hours
    }

    // Calculate revenue per hour for the truck
    const revenuePerHourTruck = totalRevenue / totalHours;

    // Count crew members
    const leadTechCount = entry.lead_tech_count || 1;
    const junkTechCount = entry.junk_tech_count || 1;
    const crewCount = leadTechCount + junkTechCount;

    // Revenue per hour per person
    const revenuePerHourPerPerson = revenuePerHourTruck / crewCount;

    // Bonus rate (22% of revenue per hour per person)
    const bonusRatePerHour = revenuePerHourPerPerson * (BONUS_RATE_PERCENT / 100);
    
    console.log(`Entry ${entry.entry_date}: Revenue=$${totalRevenue}, Hours=${totalHours}, RPH Truck=$${revenuePerHourTruck.toFixed(2)}, Crew=${crewCount}, RPH Per Person=$${revenuePerHourPerPerson.toFixed(2)}, Bonus Rate=$${bonusRatePerHour.toFixed(2)}/hr`);

    // Process drivers
    if (entry.driver && entry.driver.trim()) {
      const drivers = entry.driver
        .split(/[,\/]/)
        .map((d: string) => d.trim())
        .filter((d: string) => d.length > 0);

      drivers.forEach((driverName: string) => {
        // Skip if filtering to specific employee
        if (employeeName && driverName.toLowerCase() !== employeeName.toLowerCase()) {
          return;
        }

        const hoursPerDriver = driverHours / drivers.length;
        // Look up individual hourly rate, fallback to default
        const employeeKey = driverName.trim().toLowerCase();
        // Try exact match first, then first name only
        let hourlyWage = employeeWageMap.get(employeeKey);
        if (!hourlyWage) {
          const firstName = employeeKey.split(' ')[0];
          hourlyWage = employeeWageMap.get(firstName);
        }
        hourlyWage = hourlyWage || defaultLeadTechRate;
        
        // Calculate bonus using Matt's formula:
        // hourly_wage_earned = person_revenue_per_hour * 0.22
        // bonus_wage_per_hour = hourly_wage_earned - base_hourly_rate
        // total_daily_bonus = bonus_wage_per_hour * hours_worked
        const hourlyWageEarned = bonusRatePerHour; // Already calculated as person_revenue * 0.22
        const bonusWagePerHour = hourlyWageEarned - hourlyWage; // Can be negative
        const totalBonusEarned = bonusWagePerHour * hoursPerDriver; // Can be negative
        
        const usedBonus = bonusRatePerHour > hourlyWage;
        const regularPay = hoursPerDriver * hourlyWage;
        const bonusPay = hoursPerDriver * bonusRatePerHour;
        const effectiveRate = bonusRatePerHour; // Always use the calculated rate for display
        
        console.log(`  ${driverName}: Hours=${hoursPerDriver.toFixed(2)}, Wage=$${hourlyWage.toFixed(2)}/hr, Bonus Rate=$${bonusRatePerHour.toFixed(2)}/hr, Used Bonus=${usedBonus}, Effective Rate=$${effectiveRate.toFixed(2)}/hr, Bonus Earned=$${totalBonusEarned.toFixed(2)}`);

        calculations.push({
          employee_name: driverName,
          entry_date: entry.entry_date,
          truck_num: entry.truck_num || 1,
          total_revenue: totalRevenue,
          total_hours: totalHours,
          revenue_per_hour_truck: revenuePerHourTruck,
          crew_count: crewCount,
          revenue_per_hour_per_person: revenuePerHourPerPerson,
          bonus_rate_per_hour: bonusRatePerHour,
          hourly_wage: hourlyWage,
          hours_worked: hoursPerDriver,
          regular_pay: regularPay,
          bonus_pay: bonusPay,
          total_bonus_earned: totalBonusEarned,
          effective_rate: effectiveRate,
          used_bonus: usedBonus,
        });
      });
    }

    // Process helpers/junk techs
    if (entry.junk_tech && entry.junk_tech.trim()) {
      const helpers = entry.junk_tech
        .split(/[,\/]/)
        .map((h: string) => h.trim())
        .filter((h: string) => h.length > 0);

      helpers.forEach((helperName: string) => {
        // Skip if filtering to specific employee
        if (employeeName && helperName.toLowerCase() !== employeeName.toLowerCase()) {
          return;
        }

        const hoursPerHelper = helperHours / helpers.length;
        // Look up individual hourly rate, fallback to default
        const employeeKey = helperName.trim().toLowerCase();
        // Try exact match first, then first name only
        let hourlyWage = employeeWageMap.get(employeeKey);
        if (!hourlyWage) {
          const firstName = employeeKey.split(' ')[0];
          hourlyWage = employeeWageMap.get(firstName);
        }
        hourlyWage = hourlyWage || defaultJunkTechRate;
        
        // Calculate bonus using Matt's formula:
        // hourly_wage_earned = person_revenue_per_hour * 0.22
        // bonus_wage_per_hour = hourly_wage_earned - base_hourly_rate
        // total_daily_bonus = bonus_wage_per_hour * hours_worked
        const hourlyWageEarned = bonusRatePerHour; // Already calculated as person_revenue * 0.22
        const bonusWagePerHour = hourlyWageEarned - hourlyWage; // Can be negative
        const totalBonusEarned = bonusWagePerHour * hoursPerHelper; // Can be negative
        
        const usedBonus = bonusRatePerHour > hourlyWage;
        const regularPay = hoursPerHelper * hourlyWage;
        const bonusPay = hoursPerHelper * bonusRatePerHour;
        const effectiveRate = bonusRatePerHour; // Always use the calculated rate for display

        calculations.push({
          employee_name: helperName,
          entry_date: entry.entry_date,
          truck_num: entry.truck_num || 1,
          total_revenue: totalRevenue,
          total_hours: totalHours,
          revenue_per_hour_truck: revenuePerHourTruck,
          crew_count: crewCount,
          revenue_per_hour_per_person: revenuePerHourPerPerson,
          bonus_rate_per_hour: bonusRatePerHour,
          hourly_wage: hourlyWage,
          hours_worked: hoursPerHelper,
          regular_pay: regularPay,
          bonus_pay: bonusPay,
          total_bonus_earned: totalBonusEarned,
          effective_rate: effectiveRate,
          used_bonus: usedBonus,
        });
      });
    }
  });

  // Sort by date, then by employee name
  calculations.sort((a, b) => {
    if (a.entry_date !== b.entry_date) {
      return a.entry_date.localeCompare(b.entry_date);
    }
    return a.employee_name.localeCompare(b.employee_name);
  });

  return calculations;
}

/**
 * Get list of all employees who have worked in a period
 */
export async function getEmployeesForBonus(
  organizationId: string,
  startDate: Date,
  endDate: Date
): Promise<string[]> {
  const startDateStr = startDate.toISOString().split('T')[0];
  const endDateStr = endDate.toISOString().split('T')[0];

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

  const employeeSet = new Set<string>();

  data.forEach((entry: any) => {
    if (entry.driver) {
      entry.driver.split(/[,\/]/).forEach((name: string) => {
        const trimmed = name.trim();
        if (trimmed) employeeSet.add(trimmed);
      });
    }
    if (entry.junk_tech) {
      entry.junk_tech.split(/[,\/]/).forEach((name: string) => {
        const trimmed = name.trim();
        if (trimmed) employeeSet.add(trimmed);
      });
    }
  });

  return Array.from(employeeSet).sort();
}

/**
 * Aggregate bonuses by employee for summary view
 */
export interface EmployeeBonusSummary {
  employee_name: string;
  total_days: number;
  total_hours: number;
  total_regular_pay: number;
  total_bonus_pay: number;
  total_bonus_earned: number; // Extra amount earned
  avg_effective_rate: number;
  days_with_bonus: number;
}

export function aggregateBonusesByEmployee(
  calculations: BonusCalculation[]
): EmployeeBonusSummary[] {
  const employeeMap = new Map<string, {
    days: Set<string>;
    totalHours: number;
    totalRegularPay: number;
    totalBonusPay: number;
    daysWithBonus: number;
  }>();

  calculations.forEach(calc => {
    if (!employeeMap.has(calc.employee_name)) {
      employeeMap.set(calc.employee_name, {
        days: new Set(),
        totalHours: 0,
        totalRegularPay: 0,
        totalBonusPay: 0,
        daysWithBonus: 0,
      });
    }

    const data = employeeMap.get(calc.employee_name)!;
    data.days.add(calc.entry_date);
    data.totalHours += calc.hours_worked;
    data.totalRegularPay += calc.regular_pay;
    data.totalBonusPay += calc.bonus_pay;
    if (calc.used_bonus) {
      data.daysWithBonus += 1;
    }
  });

  const summaries: EmployeeBonusSummary[] = [];

  employeeMap.forEach((data, employeeName) => {
    const totalBonusEarned = data.totalBonusPay - data.totalRegularPay;
    const avgEffectiveRate = data.totalHours > 0 ? data.totalBonusPay / data.totalHours : 0;

    summaries.push({
      employee_name: employeeName,
      total_days: data.days.size,
      total_hours: data.totalHours,
      total_regular_pay: data.totalRegularPay,
      total_bonus_pay: data.totalBonusPay,
      total_bonus_earned: totalBonusEarned,
      avg_effective_rate: avgEffectiveRate,
      days_with_bonus: data.daysWithBonus,
    });
  });

  // Sort by total bonus earned descending
  summaries.sort((a, b) => b.total_bonus_earned - a.total_bonus_earned);

  return summaries;
}

