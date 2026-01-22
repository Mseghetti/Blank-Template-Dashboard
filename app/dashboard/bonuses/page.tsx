'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PageHeader, SummaryCard, ActionBar, ActionBarGroup, ActionBarDivider, EmptyState, DataCard } from '@/components/ops';
import { 
  DollarSign, 
  Clock,
  Calculator,
  Users,
  TrendingUp,
  Wallet,
  Info,
  Banknote,
  ArrowUpRight,
  Download,
} from 'lucide-react';
import { 
  calculateBonuses, 
  getEmployeesForBonus,
  aggregateBonusesByEmployee,
  BonusCalculation,
  EmployeeBonusSummary,
  BONUS_RATE_PERCENT,
} from '@/lib/bonus-calculations';
import { supabase } from '@/lib/supabase';

export default function BonusesPage() {
  const { profile } = useAuth();
  const router = useRouter();
  const [calculations, setCalculations] = useState<BonusCalculation[]>([]);
  const [summaries, setSummaries] = useState<EmployeeBonusSummary[]>([]);
  const [calculating, setCalculating] = useState(false);
  const [employees, setEmployees] = useState<string[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState<string>('all');
  const [startDate, setStartDate] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() - 7);
    return date.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => {
    return new Date().toISOString().split('T')[0];
  });
  const [showDetails, setShowDetails] = useState(false);

  // Hardcoded org ID for Two Dudes
  const TWODUDES_ORG_ID = '9785cd7d-595f-4cdf-9bd5-3fe188d0230b';
  const orgId = profile?.organization_id || TWODUDES_ORG_ID;

  // Check if user is admin/owner (intended for Matt Allen)
  useEffect(() => {
    if (!profile) return;

    const isAdminOrOwner = profile.role === 'admin' || profile.role === 'owner';

    if (!isAdminOrOwner) {
      // Redirect non-authorized users
      router.push('/dashboard');
      return;
    }
  }, [profile, router]);

  // Load employees when date range changes
  useEffect(() => {
    if (profile?.organization_id) {
      loadEmployees();
    }
  }, [startDate, endDate, orgId]);

  const loadEmployees = async () => {
    try {
      const start = new Date(startDate);
      const end = new Date(endDate);
      const employeeList = await getEmployeesForBonus(orgId, start, end);
      setEmployees(employeeList);
    } catch (error) {
      console.error('Error loading employees:', error);
    }
  };

  const handleCalculateBonuses = async () => {
    setCalculating(true);
    try {
      const start = new Date(startDate);
      const end = new Date(endDate);

      const filterEmployee = selectedEmployee === 'all' ? undefined : selectedEmployee;
      const calcs = await calculateBonuses(orgId, start, end, filterEmployee);
      setCalculations(calcs);
      
      // Aggregate by employee
      const employeeSummaries = aggregateBonusesByEmployee(calcs);
      setSummaries(employeeSummaries);
      
      if (calcs.length === 0) {
        alert(`No bonus data found for ${startDate} to ${endDate}.\n\nMake sure you have Daily Entries with:\n• Employee names filled in\n• Hours > 0\n• Total revenue > 0\n\nGo to Daily Entry page to add data first.`);
      }
    } catch (error: any) {
      console.error('Error calculating bonuses:', error);
      alert(`Failed to calculate bonuses:\n${error?.message || 'Unknown error'}`);
    } finally {
      setCalculating(false);
    }
  };

  // Quick period selectors
  const setLastWeek = () => {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - 7);
    setStartDate(start.toISOString().split('T')[0]);
    setEndDate(end.toISOString().split('T')[0]);
  };

  const setLastMonth = () => {
    const end = new Date();
    const start = new Date();
    start.setMonth(end.getMonth() - 1);
    setStartDate(start.toISOString().split('T')[0]);
    setEndDate(end.toISOString().split('T')[0]);
  };

  const setThisMonth = () => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    setStartDate(start.toISOString().split('T')[0]);
    setEndDate(now.toISOString().split('T')[0]);
  };

  const setThisWeek = () => {
    const now = new Date();
    const start = new Date(now);
    start.setDate(now.getDate() - now.getDay());
    setStartDate(start.toISOString().split('T')[0]);
    setEndDate(now.toISOString().split('T')[0]);
  };

  // Summary totals
  const totalBonusEarned = summaries.reduce((sum, s) => sum + s.total_bonus_earned, 0);
  const totalRegularPay = summaries.reduce((sum, s) => sum + s.total_regular_pay, 0);
  const totalBonusPay = summaries.reduce((sum, s) => sum + s.total_bonus_pay, 0);
  const totalHours = summaries.reduce((sum, s) => sum + s.total_hours, 0);
  const avgEffectiveRate = totalHours > 0 ? totalBonusPay / totalHours : 0;
  const employeesWithBonuses = summaries.filter(s => s.total_bonus_earned > 0).length;

  // Check authorization
  if (!profile) {
    return null;
  }

  const isAdminOrOwner = profile.role === 'admin' || profile.role === 'owner';

  if (!isAdminOrOwner) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-slate-900 mb-2">Access Restricted</h2>
          <p className="text-slate-600">This page is only accessible to administrators.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Bonus Calculator"
        subtitle={`Calculate bonuses: ${BONUS_RATE_PERCENT}% of revenue per hour per person (if higher than hourly wage)`}
        badge={
          summaries.length > 0 && (
            <Badge className="bg-emerald-100 text-emerald-700 border-0">
              {summaries.length} employees
            </Badge>
          )
        }
      />

      {/* Action Bar - Filters & Controls */}
      <ActionBar>
        <ActionBarGroup>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={setThisWeek}
            className="text-xs hover:bg-slate-100 whitespace-nowrap"
          >
            This Week
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={setLastWeek}
            className="text-xs hover:bg-slate-100 whitespace-nowrap"
          >
            Last 7 Days
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={setThisMonth}
            className="text-xs hover:bg-slate-100 whitespace-nowrap"
          >
            This Month
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={setLastMonth}
            className="text-xs hover:bg-slate-100 whitespace-nowrap"
          >
            Last Month
          </Button>
        </ActionBarGroup>

        <ActionBarDivider />

        <ActionBarGroup>
          <div className="flex items-center gap-2">
            <Label htmlFor="start-date" className="text-xs text-slate-500 whitespace-nowrap">From</Label>
            <Input
              id="start-date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="h-8 text-sm w-32 sm:w-36"
            />
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="end-date" className="text-xs text-slate-500 whitespace-nowrap">To</Label>
            <Input
              id="end-date"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="h-8 text-sm w-32 sm:w-36"
            />
          </div>
        </ActionBarGroup>

        <ActionBarDivider />

        {/* Employee Filter */}
        <ActionBarGroup>
          <div className="flex items-center gap-2">
            <Label className="text-xs text-slate-500 whitespace-nowrap">Employee</Label>
            <select
              value={selectedEmployee}
              onChange={(e) => setSelectedEmployee(e.target.value)}
              className="h-8 px-3 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 min-w-[120px] max-w-[200px]"
            >
              <option value="all">All Employees</option>
              {employees.map(emp => (
                <option key={emp} value={emp}>{emp}</option>
              ))}
            </select>
          </div>
        </ActionBarGroup>

        <ActionBarDivider />

        <ActionBarGroup>
          <Button 
            onClick={handleCalculateBonuses} 
            disabled={calculating}
            className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm whitespace-nowrap"
            size="sm"
          >
            {calculating ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Calculating...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Calculator className="h-4 w-4" />
                Calculate
              </span>
            )}
          </Button>
        </ActionBarGroup>
      </ActionBar>

      {/* Summary Cards - Only show when we have data */}
      {summaries.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <SummaryCard
            title="Total Bonus Earned"
            value={`$${totalBonusEarned.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
            subtitle={`${employeesWithBonuses} employees earned bonuses`}
            icon={TrendingUp}
            variant="primary"
          />
          <SummaryCard
            title="Total Bonus Pay"
            value={`$${totalBonusPay.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
            subtitle={`vs $${totalRegularPay.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} regular`}
            icon={Wallet}
            variant="default"
          />
          <SummaryCard
            title="Regular Pay"
            value={`$${totalRegularPay.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
            subtitle="At hourly wage rate"
            icon={DollarSign}
            variant="default"
          />
          <SummaryCard
            title="Avg Effective Rate"
            value={`$${avgEffectiveRate.toFixed(2)}/hr`}
            subtitle={`${totalHours.toFixed(1)} total hours`}
            icon={Clock}
            variant="info"
          />
          <SummaryCard
            title="Employees"
            value={summaries.length}
            subtitle={`${employeesWithBonuses} with bonuses`}
            icon={Users}
            variant="default"
          />
        </div>
      )}

      {/* Employee Summary */}
      {summaries.length > 0 && (
        <DataCard
          title="Employee Bonus Summary"
          subtitle={`${startDate} to ${endDate}`}
          noPadding
        >
          <div className="divide-y divide-slate-100">
            {summaries.map((summary, index) => (
              <div 
                key={index} 
                className="p-5 hover:bg-slate-50/50 transition-colors"
              >
                <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                  {/* Employee info */}
                  <div className="flex items-center gap-3 lg:w-56">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center text-white font-semibold text-sm">
                      {summary.employee_name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900">{summary.employee_name}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {summary.total_days} day{summary.total_days !== 1 ? 's' : ''} • {summary.total_hours.toFixed(1)} hrs
                      </p>
                    </div>
                  </div>

                  {/* Stats grid */}
                  <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wide">Regular Pay</p>
                      <p className="font-semibold text-slate-900">
                        ${summary.total_regular_pay.toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wide">Bonus Pay</p>
                      <p className="font-semibold text-emerald-600">
                        ${summary.total_bonus_pay.toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wide">Bonus Earned</p>
                      <p className={`font-semibold ${summary.total_bonus_earned > 0 ? 'text-emerald-600' : 'text-slate-600'}`}>
                        {summary.total_bonus_earned > 0 ? '+' : ''}${summary.total_bonus_earned.toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wide">Avg Rate</p>
                      <p className="font-semibold text-slate-900">
                        ${summary.avg_effective_rate.toFixed(2)}/hr
                      </p>
                    </div>
                  </div>

                  {/* Bonus indicator */}
                  <div className="lg:w-32 lg:text-right">
                    {summary.total_bonus_earned > 0 ? (
                      <Badge className="bg-emerald-100 text-emerald-700 border-0">
                        <ArrowUpRight className="w-3 h-3 mr-1" />
                        Bonus Earned
                      </Badge>
                    ) : (
                      <div className="flex flex-col items-end gap-1">
                        <Badge variant="secondary" className="text-xs">
                          Regular Rate
                        </Badge>
                        <p className="text-xs text-slate-500 mt-1">
                          Bonus rate never exceeded hourly wage
                        </p>
                      </div>
                    )}
                  </div>
                </div>
                
                {/* Show why no bonus if applicable */}
                {summary.total_bonus_earned === 0 && summary.total_days > 0 && (
                  <div className="mt-3 pt-3 border-t border-slate-200">
                    <p className="text-xs text-slate-600">
                      <strong>Why no bonus:</strong> On all {summary.total_days} day{summary.total_days !== 1 ? 's' : ''}, the bonus rate (22% of revenue/hour/person) was less than or equal to the hourly wage of ${summary.avg_effective_rate.toFixed(2)}/hr. 
                      Check the detailed breakdown below to see daily calculations.
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </DataCard>
      )}

      {/* Detailed Breakdown - Toggle */}
      {calculations.length > 0 && (
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Detailed Breakdown</h2>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowDetails(!showDetails)}
          >
            {showDetails ? 'Hide Details' : 'Show Details'}
          </Button>
        </div>
      )}

      {/* Detailed Breakdown */}
      {showDetails && calculations.length > 0 && (
        <DataCard
          title="Daily Bonus Breakdown"
          subtitle={`${startDate} to ${endDate}`}
          noPadding
        >
          <div className="divide-y divide-slate-100">
            {calculations.map((calc, index) => (
              <div 
                key={index} 
                className="p-4 hover:bg-slate-50/50 transition-colors"
              >
                <div className="flex flex-col gap-3">
                  {/* Header */}
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-semibold text-slate-900">{calc.employee_name}</h4>
                      <p className="text-xs text-slate-500">
                        {new Date(calc.entry_date + 'T00:00:00').toLocaleDateString('en-US', { 
                          weekday: 'short', 
                          year: 'numeric', 
                          month: 'short', 
                          day: 'numeric' 
                        })} • Truck {calc.truck_num}
                      </p>
                    </div>
                    {calc.used_bonus && (
                      <Badge className="bg-emerald-100 text-emerald-700 border-0">
                        <ArrowUpRight className="w-3 h-3 mr-1" />
                        Bonus Applied
                      </Badge>
                    )}
                  </div>

                  {/* Calculation details */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm bg-slate-50 p-3 rounded-lg">
                    <div>
                      <p className="text-xs text-slate-500">Revenue/Hour (Truck)</p>
                      <p className="font-semibold text-slate-900">${calc.revenue_per_hour_truck.toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Revenue/Hour (Per Person)</p>
                      <p className="font-semibold text-slate-900">${calc.revenue_per_hour_per_person.toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Bonus Rate ({BONUS_RATE_PERCENT}%)</p>
                      <p className="font-semibold text-emerald-600">${calc.bonus_rate_per_hour.toFixed(2)}/hr</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Hourly Wage</p>
                      <p className="font-semibold text-slate-900">${calc.hourly_wage.toFixed(2)}/hr</p>
                    </div>
                  </div>

                  {/* Pay breakdown */}
                  <div className="flex flex-wrap gap-2">
                    <div className="px-3 py-1.5 bg-slate-100 rounded-lg text-sm">
                      <span className="text-slate-600">Hours:</span>{' '}
                      <span className="font-semibold text-slate-900">{calc.hours_worked.toFixed(2)}</span>
                    </div>
                    <div className="px-3 py-1.5 bg-slate-100 rounded-lg text-sm">
                      <span className="text-slate-600">Regular Pay:</span>{' '}
                      <span className="font-semibold text-slate-900">${calc.regular_pay.toFixed(2)}</span>
                    </div>
                    {calc.used_bonus && (
                      <>
                        <div className="px-3 py-1.5 bg-emerald-50 rounded-lg text-sm">
                          <span className="text-emerald-600">Bonus Pay:</span>{' '}
                          <span className="font-semibold text-emerald-700">${calc.bonus_pay.toFixed(2)}</span>
                        </div>
                        <div className="px-3 py-1.5 bg-emerald-100 rounded-lg text-sm">
                          <span className="text-emerald-700">Extra Earned:</span>{' '}
                          <span className="font-semibold text-emerald-800">+${calc.total_bonus_earned.toFixed(2)}</span>
                        </div>
                      </>
                    )}
                    <div className="px-3 py-1.5 bg-slate-200 rounded-lg text-sm">
                      <span className="text-slate-700">Effective Rate:</span>{' '}
                      <span className="font-semibold text-slate-900">${calc.effective_rate.toFixed(2)}/hr</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </DataCard>
      )}

      {/* Empty State */}
      {calculations.length === 0 && !calculating && (
        <DataCard title="Bonus Calculations" noPadding>
          <EmptyState
            icon={Calculator}
            title="No bonus data calculated"
            description="Select a date range and click 'Calculate' to compute employee bonuses based on daily entry data."
            action={{
              label: 'Calculate Bonuses',
              onClick: handleCalculateBonuses,
              loading: calculating,
            }}
          />
        </DataCard>
      )}

      {/* Info Card */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-5">
        <div className="flex gap-3">
          <div className="p-2 rounded-lg bg-slate-200/50 h-fit">
            <Info className="w-4 h-4 text-slate-600" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 mb-2">How Bonuses Are Calculated</h3>
            <ul className="text-sm text-slate-600 space-y-1">
              <li className="flex items-start gap-2">
                <span className="text-emerald-500 mt-1">•</span>
                <span><strong>Revenue per hour (truck):</strong> Total revenue ÷ total hours worked</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-500 mt-1">•</span>
                <span><strong>Revenue per hour (per person):</strong> Revenue per hour (truck) ÷ number of crew members</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-500 mt-1">•</span>
                <span><strong>Bonus rate:</strong> {BONUS_RATE_PERCENT}% of revenue per hour per person</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-500 mt-1">•</span>
                <span><strong>If bonus rate &gt; hourly wage:</strong> Employee earns bonus rate instead of regular wage</span>
              </li>
            </ul>
            <div className="mt-3 pt-3 border-t border-slate-200">
              <p className="text-sm text-slate-600">
                <strong>Example:</strong> $1800 revenue in 8 hours = $225/hour for truck. 
                With 2 people, that's $112.50 per person. {BONUS_RATE_PERCENT}% of $112.50 = $24.75/hour. 
                If hourly wage is $22, they earn $24.75 instead (an extra $2.75/hour).
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

