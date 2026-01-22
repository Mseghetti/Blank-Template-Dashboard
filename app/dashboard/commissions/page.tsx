'use client';

import { useState, useEffect } from 'react';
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
  ChevronDown,
  Banknote,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import { 
  calculateCommissions, 
  getCrewMembers,
  CommissionCalculation,
  BASE_HOURLY_RATE,
  COMMISSION_RATE_PERCENT,
} from '@/lib/commission-calculations';

export default function CommissionsPage() {
  const { profile } = useAuth();
  const [calculations, setCalculations] = useState<CommissionCalculation[]>([]);
  const [calculating, setCalculating] = useState(false);
  const [crewMembers, setCrewMembers] = useState<string[]>([]);
  const [selectedCrewMember, setSelectedCrewMember] = useState<string>('all');
  const [startDate, setStartDate] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() - 7);
    return date.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => {
    return new Date().toISOString().split('T')[0];
  });

  // Hardcoded org ID for Two Dudes
  const TWODUDES_ORG_ID = '9785cd7d-595f-4cdf-9bd5-3fe188d0230b';
  const orgId = profile?.organization_id || TWODUDES_ORG_ID;

  // Load crew members when date range changes
  useEffect(() => {
    loadCrewMembers();
  }, [startDate, endDate, orgId]);

  const loadCrewMembers = async () => {
    try {
      const start = new Date(startDate);
      const end = new Date(endDate);
      const members = await getCrewMembers(orgId, start, end);
      setCrewMembers(members);
    } catch (error) {
      console.error('Error loading crew members:', error);
    }
  };

  const handleCalculateCommissions = async () => {
    setCalculating(true);
    try {
      const start = new Date(startDate);
      const end = new Date(endDate);

      const filterMember = selectedCrewMember === 'all' ? undefined : selectedCrewMember;
      const calcs = await calculateCommissions(orgId, start, end, 'weekly', filterMember);
      setCalculations(calcs);
      
      if (calcs.length === 0) {
        alert(`No commission data found for ${startDate} to ${endDate}.\n\nMake sure you have Daily Entries with:\n• Driver name filled in\n• Driver hours > 0\n• Total revenue > 0\n\nGo to Daily Entry page to add data first.`);
      }
    } catch (error: any) {
      console.error('Error calculating commissions:', error);
      alert(`Failed to calculate commissions:\n${error?.message || 'Unknown error'}`);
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

  const totalEarnings = calculations.reduce((sum, c) => sum + c.total_earnings, 0);
  const totalBasePay = calculations.reduce((sum, c) => sum + c.commission_amount, 0);
  const totalScrap = calculations.reduce((sum, c) => sum + c.scrap_bonus, 0);
  const totalTips = calculations.reduce((sum, c) => sum + c.tips_earned, 0);
  const totalHours = calculations.reduce((sum, c) => sum + c.total_hours, 0);
  const avgEffectiveRate = totalHours > 0 ? totalEarnings / totalHours : 0;
  const commissionEarners = calculations.filter(c => c.pay_type === 'commission').length;
  const hourlyEarners = calculations.filter(c => c.pay_type === 'hourly').length;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Crew Pay Calculator"
        subtitle="Calculate pay using the higher of hourly rate ($22/hr) or commission (22% of RPH)"
        badge={
          calculations.length > 0 && (
            <Badge className="bg-emerald-100 text-emerald-700 border-0">
              {calculations.length} crew calculated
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
            className="text-xs hover:bg-slate-100"
          >
            This Week
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={setLastWeek}
            className="text-xs hover:bg-slate-100"
          >
            Last 7 Days
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={setThisMonth}
            className="text-xs hover:bg-slate-100"
          >
            This Month
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={setLastMonth}
            className="text-xs hover:bg-slate-100"
          >
            Last Month
          </Button>
        </ActionBarGroup>

        <ActionBarDivider />

        <ActionBarGroup className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <Label htmlFor="start-date" className="text-xs text-slate-500 whitespace-nowrap">From</Label>
            <Input
              id="start-date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="h-8 text-sm w-36"
            />
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="end-date" className="text-xs text-slate-500 whitespace-nowrap">To</Label>
            <Input
              id="end-date"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="h-8 text-sm w-36"
            />
          </div>
        </ActionBarGroup>

        <ActionBarDivider />

        {/* Crew Member Filter */}
        <ActionBarGroup>
          <div className="flex items-center gap-2">
            <Label className="text-xs text-slate-500 whitespace-nowrap">Crew</Label>
            <select
              value={selectedCrewMember}
              onChange={(e) => setSelectedCrewMember(e.target.value)}
              className="h-8 px-3 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="all">All Crew</option>
              {crewMembers.map(member => (
                <option key={member} value={member}>{member}</option>
              ))}
            </select>
          </div>
        </ActionBarGroup>

        <ActionBarDivider />

        <Button 
          onClick={handleCalculateCommissions} 
          disabled={calculating}
          className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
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
      </ActionBar>

      {/* Summary Cards - Only show when we have data */}
      {calculations.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <SummaryCard
            title="Total Earnings"
            value={`$${totalEarnings.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
            subtitle={`Avg $${avgEffectiveRate.toFixed(2)}/hr`}
            icon={Wallet}
            variant="primary"
          />
          <SummaryCard
            title="Base Pay"
            value={`$${totalBasePay.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
            subtitle={`${commissionEarners} on commission, ${hourlyEarners} on hourly`}
            icon={DollarSign}
            variant="default"
          />
          <SummaryCard
            title="Scrap Bonuses"
            value={`$${totalScrap.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
            subtitle="20% of scrap ÷ crew"
            icon={TrendingUp}
            variant="warning"
          />
          <SummaryCard
            title="Tips"
            value={`$${totalTips.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
            subtitle="Split by crew"
            icon={Banknote}
            variant="info"
          />
          <SummaryCard
            title="Total Hours"
            value={totalHours.toFixed(1)}
            subtitle={`${calculations.length} crew members`}
            icon={Clock}
            variant="default"
          />
        </div>
      )}

      {/* Pay Breakdown */}
      <DataCard
        title="Pay Breakdown"
        subtitle={calculations.length > 0 ? `${startDate} to ${endDate}` : undefined}
        noPadding
      >
        {calculations.length === 0 ? (
          <EmptyState
            icon={Calculator}
            title="No pay data calculated"
            description="Select a date range and click 'Calculate' to compute crew pay based on daily entry data."
            action={{
              label: 'Calculate Pay',
              onClick: handleCalculateCommissions,
              loading: calculating,
            }}
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {calculations.map((calc, index) => (
              <div 
                key={index} 
                className="p-5 hover:bg-slate-50/50 transition-colors"
              >
                <div className="flex flex-col gap-4">
                  {/* Header row */}
                  <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                    {/* Crew member info */}
                    <div className="flex items-center gap-3 lg:w-56">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm ${
                        calc.role === 'driver' 
                          ? 'bg-emerald-100 text-emerald-700' 
                          : 'bg-blue-100 text-blue-700'
                      }`}>
                        {calc.crew_member_name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <h3 className="font-semibold text-slate-900">{calc.crew_member_name}</h3>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <Badge 
                            variant="secondary" 
                            className={`text-xs ${
                              calc.role === 'driver' 
                                ? 'bg-emerald-50 text-emerald-700' 
                                : 'bg-blue-50 text-blue-700'
                            }`}
                          >
                            {calc.role === 'driver' ? 'Driver' : 'Helper'}
                          </Badge>
                          <Badge 
                            variant="secondary" 
                            className={`text-xs ${
                              calc.pay_type === 'commission' 
                                ? 'bg-violet-50 text-violet-700' 
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {calc.pay_type === 'commission' ? (
                              <span className="flex items-center gap-1">
                                <ArrowUpRight className="w-3 h-3" />
                                Commission
                              </span>
                            ) : (
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                Hourly
                              </span>
                            )}
                          </Badge>
                        </div>
                      </div>
                    </div>

                    {/* Stats grid */}
                    <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                      <div>
                        <p className="text-xs text-slate-500 uppercase tracking-wide">Hours</p>
                        <p className="font-semibold text-slate-900">{calc.total_hours.toFixed(1)} hrs</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500 uppercase tracking-wide">Jobs</p>
                        <p className="font-semibold text-slate-900">{Math.round(calc.total_jobs)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500 uppercase tracking-wide">Revenue Share</p>
                        <p className="font-semibold text-slate-900">
                          ${calc.base_amount.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500 uppercase tracking-wide">Effective Rate</p>
                        <p className="font-semibold text-emerald-600">
                          ${calc.effective_hourly_rate.toFixed(2)}/hr
                        </p>
                      </div>
                    </div>

                    {/* Total earnings - highlighted */}
                    <div className="lg:w-36 lg:text-right">
                      <p className="text-xs text-slate-500 uppercase tracking-wide">Total Earnings</p>
                      <p className="text-xl font-bold text-emerald-600">
                        ${calc.total_earnings.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </p>
                    </div>
                  </div>

                  {/* Earnings breakdown row */}
                  <div className="flex flex-wrap gap-3 pl-13 lg:pl-[232px]">
                    <div className="px-3 py-1.5 bg-slate-50 rounded-lg text-sm">
                      <span className="text-slate-500">Base Pay:</span>{' '}
                      <span className="font-semibold text-slate-900">
                        ${calc.commission_amount.toFixed(2)}
                      </span>
                      <span className="text-xs text-slate-400 ml-1">
                        ({calc.pay_type === 'commission' 
                          ? `22% of $${(calc.base_amount / calc.total_hours).toFixed(0)} RPH`
                          : `$${BASE_HOURLY_RATE}/hr`
                        })
                      </span>
                    </div>
                    {calc.scrap_bonus > 0 && (
                      <div className="px-3 py-1.5 bg-amber-50 rounded-lg text-sm">
                        <span className="text-amber-600">Scrap:</span>{' '}
                        <span className="font-semibold text-amber-700">+${calc.scrap_bonus.toFixed(2)}</span>
                      </div>
                    )}
                    {calc.tips_earned > 0 && (
                      <div className="px-3 py-1.5 bg-violet-50 rounded-lg text-sm">
                        <span className="text-violet-600">Tips:</span>{' '}
                        <span className="font-semibold text-violet-700">+${calc.tips_earned.toFixed(2)}</span>
                      </div>
                    )}
                    
                    {/* Show comparison if they got commission */}
                    {calc.pay_type === 'commission' && (
                      <div className="px-3 py-1.5 bg-emerald-50 rounded-lg text-sm text-emerald-700">
                        <ArrowUpRight className="w-3 h-3 inline mr-1" />
                        +${(calc.commission_pay - calc.base_hourly_pay).toFixed(2)} vs hourly
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </DataCard>

      {/* Info Card */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-5">
        <div className="flex gap-3">
          <div className="p-2 rounded-lg bg-slate-200/50 h-fit">
            <Info className="w-4 h-4 text-slate-600" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 mb-2">How Pay is Calculated</h3>
            <ul className="text-sm text-slate-600 space-y-1">
              <li className="flex items-start gap-2">
                <span className="text-emerald-500 mt-1">•</span>
                <span><strong>Base Pay:</strong> Higher of ${BASE_HOURLY_RATE}/hr OR {COMMISSION_RATE_PERCENT}% of Revenue Per Hour</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-500 mt-1">•</span>
                <span><strong>Scrap Bonus:</strong> 20% of scrap revenue ÷ crew count</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-500 mt-1">•</span>
                <span><strong>Tips:</strong> Total tips ÷ crew count</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-500 mt-1">•</span>
                <span><strong>Drivers:</strong> Get 100% revenue credit</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-500 mt-1">•</span>
                <span><strong>Helpers:</strong> Get 40% of revenue credit</span>
              </li>
            </ul>
            <div className="mt-3 pt-3 border-t border-slate-200">
              <p className="text-sm text-slate-600">
                <strong>Example:</strong> If RPH is $100, commission rate is $22/hr (22% × $100). 
                Since $22/hr = ${BASE_HOURLY_RATE}/hr base, they'd be paid at the <strong>commission rate</strong>.
                If RPH drops to $80, commission would be $17.60/hr — so they'd get the <strong>base $22/hr</strong> instead.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
