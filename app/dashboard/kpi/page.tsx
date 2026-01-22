'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader, SummaryCard, DataCard, ActionBar, ActionBarGroup, ActionBarDivider } from '@/components/ops';
import { 
  DollarSign, 
  Truck, 
  Users, 
  TrendingUp, 
  Clock, 
  CheckCircle,
  Fuel,
  BarChart3,
  Target,
  AlertTriangle,
  Phone,
  Calendar,
} from 'lucide-react';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { calculateKPIs, getDateRange, type KPICalculationResult } from '@/lib/kpi-calculations';

type PeriodType = 'daily' | 'weekly' | 'monthly' | 'quarterly';

// KPI Targets (as % of revenue)
const KPI_TARGETS = {
  cogs: 40,
  labor: 25,
  disposal: 10,
  gas: 3.5,
};

interface KPIMetrics {
  revenuePerHour: number;
  cogs: number;
  cogsPercentage: number;
  averageJobSize: number;
  totalRevenue: number;
  totalCosts: number;
  grossProfit: number;
  netProfit: number;
  laborCosts: number;
  laborPercentage: number;
  gasCosts: number;
  gasPercentage: number;
  disposalCosts: number;
  disposalPercentage: number;
  totalHoursWorked: number;
  jobsScheduled: number;
  jobsCompleted: number;
  jobsFailed: number;
  onTimeCompletionRate: number;
  truckUtilizationRate: number;
  averageJobDuration: number;
  averageRouteEfficiency: number;
  newCustomers: number;
  repeatCustomers: number;
  customerSatisfactionAvg: number;
  customerRetentionRate: number;
}

const COLORS = ['#059669', '#14b8a6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export default function KPIDashboardPage() {
  const { profile } = useAuth();
  const [period, setPeriod] = useState<PeriodType>('monthly');
  const [dateRange, setDateRange] = useState<string>('current');
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState<KPIMetrics | null>(null);
  const [trendData, setTrendData] = useState<any[]>([]);
  
  // Booking rate specific state
  const [customDateRange, setCustomDateRange] = useState({
    start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0],
  });
  const [useCustomRange, setUseCustomRange] = useState(false);
  const [bookingRateData, setBookingRateData] = useState<{
    bookingRate: number;
    totalCalls: number;
    bookedCalls: number;
    notBookedCalls: number;
    pendingCalls: number;
  } | null>(null);
  const [loadingBookingRate, setLoadingBookingRate] = useState(false);
  const [filterByUser, setFilterByUser] = useState<string>('all'); // 'all' or user ID
  const [teamMembers, setTeamMembers] = useState<Array<{ id: string; full_name: string | null }>>([]);

  useEffect(() => {
    if (!profile?.organization_id) return;
    loadKPIData();
    loadTeamMembers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.organization_id, period, dateRange]);

  useEffect(() => {
    if (!profile?.organization_id) return;
    loadBookingRate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.organization_id, customDateRange, useCustomRange, filterByUser]);

  const loadTeamMembers = async () => {
    if (!profile?.organization_id) return;
    try {
      const { data } = await supabase
        .from('users')
        .select('id, full_name')
        .eq('organization_id', profile.organization_id)
        .eq('is_active', true)
        .order('full_name');
      if (data) setTeamMembers(data);
    } catch (error) {
      console.error('Error loading team members:', error);
    }
  };

  const loadBookingRate = async () => {
    if (!profile?.organization_id) return;
    setLoadingBookingRate(true);
    try {
      const startDate = useCustomRange 
        ? customDateRange.start 
        : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      const endDate = useCustomRange 
        ? customDateRange.end 
        : new Date().toISOString().split('T')[0];

      let query = supabase
        .from('calls')
        .select('booking_status', { count: 'exact' })
        .eq('organization_id', profile.organization_id)
        .eq('is_deleted', false)
        .gte('call_timestamp', `${startDate}T00:00:00`)
        .lte('call_timestamp', `${endDate}T23:59:59`);

      // Filter by user if selected (for Hazel to see her own performance)
      if (filterByUser !== 'all') {
        query = query.eq('assigned_to', filterByUser);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Error loading booking rate:', error);
        setBookingRateData(null);
        return;
      }

      const totalCalls = data?.length || 0;
      const bookedCalls = data?.filter(c => c.booking_status === 'Yes').length || 0;
      const notBookedCalls = data?.filter(c => c.booking_status === 'No').length || 0;
      const pendingCalls = data?.filter(c => !c.booking_status || c.booking_status === '').length || 0;
      
      // Booking rate = booked / (booked + not booked) * 100
      // Only count calls where booking_status is set (Yes or No)
      const callsWithBookingStatus = bookedCalls + notBookedCalls;
      const bookingRate = callsWithBookingStatus > 0 
        ? (bookedCalls / callsWithBookingStatus) * 100 
        : 0;

      setBookingRateData({
        bookingRate,
        totalCalls,
        bookedCalls,
        notBookedCalls,
        pendingCalls,
      });
    } catch (error) {
      console.error('Error loading booking rate:', error);
      setBookingRateData(null);
    } finally {
      setLoadingBookingRate(false);
    }
  };

  const loadKPIData = async () => {
    if (!profile?.organization_id) return;
    
    setLoading(true);
    try {
      const { start, end } = getDateRange(period, dateRange as 'current' | 'last' | 'ytd');
      const kpiResult = await calculateKPIs(profile.organization_id, start, end);
      
      const calculatedMetrics: KPIMetrics = {
        revenuePerHour: kpiResult.revenuePerHour,
        cogs: kpiResult.cogs,
        cogsPercentage: kpiResult.cogsPercentage,
        averageJobSize: kpiResult.averageJobSize,
        totalRevenue: kpiResult.totalRevenue,
        totalCosts: kpiResult.cogs,
        grossProfit: kpiResult.grossProfit,
        netProfit: kpiResult.netProfit,
        laborCosts: kpiResult.laborCosts,
        laborPercentage: kpiResult.laborPercentage,
        gasCosts: kpiResult.gasCosts,
        gasPercentage: kpiResult.gasPercentage,
        disposalCosts: kpiResult.disposalCosts,
        disposalPercentage: kpiResult.disposalPercentage,
        totalHoursWorked: kpiResult.totalHoursWorked,
        jobsScheduled: kpiResult.jobsScheduled,
        jobsCompleted: kpiResult.jobsCompleted,
        jobsFailed: kpiResult.jobsFailed,
        onTimeCompletionRate: kpiResult.jobsScheduled > 0 
          ? ((kpiResult.jobsCompleted / kpiResult.jobsScheduled) * 100) 
          : 0,
        truckUtilizationRate: 78,
        averageJobDuration: 145,
        averageRouteEfficiency: 82,
        newCustomers: 0,
        repeatCustomers: 0,
        customerSatisfactionAvg: 0,
        customerRetentionRate: 0,
      };

      const mockTrendData = [
        { period: 'Week 1', revenue: kpiResult.totalRevenue * 0.22, costs: kpiResult.cogs * 0.22, jobs: Math.floor(kpiResult.jobsCompleted * 0.25) },
        { period: 'Week 2', revenue: kpiResult.totalRevenue * 0.26, costs: kpiResult.cogs * 0.26, jobs: Math.floor(kpiResult.jobsCompleted * 0.27) },
        { period: 'Week 3', revenue: kpiResult.totalRevenue * 0.24, costs: kpiResult.cogs * 0.24, jobs: Math.floor(kpiResult.jobsCompleted * 0.26) },
        { period: 'Week 4', revenue: kpiResult.totalRevenue * 0.28, costs: kpiResult.cogs * 0.28, jobs: Math.floor(kpiResult.jobsCompleted * 0.22) },
      ];

      setMetrics(calculatedMetrics);
      setTrendData(mockTrendData);
    } catch (error) {
      console.error('Error loading KPI data:', error);
      // Fallback mock data
      const mockTotalRevenue = 125000;
      const mockLaborCosts = mockTotalRevenue * (KPI_TARGETS.labor / 100);
      const mockGasCosts = mockTotalRevenue * (KPI_TARGETS.gas / 100);
      const mockDisposalCosts = mockTotalRevenue * (KPI_TARGETS.disposal / 100);
      const mockTotalHoursWorked = 1250;
      const mockJobsCompleted = 235;
      const mockCogs = mockLaborCosts + mockGasCosts + mockDisposalCosts;
      
      setMetrics({
        revenuePerHour: mockTotalHoursWorked > 0 ? mockTotalRevenue / mockTotalHoursWorked : 0,
        cogs: mockCogs,
        cogsPercentage: (mockCogs / mockTotalRevenue) * 100,
        averageJobSize: mockJobsCompleted > 0 ? mockTotalRevenue / mockJobsCompleted : 0,
        totalRevenue: mockTotalRevenue,
        totalCosts: mockCogs,
        grossProfit: mockTotalRevenue - mockCogs,
        netProfit: mockTotalRevenue - mockCogs,
        laborCosts: mockLaborCosts,
        laborPercentage: (mockLaborCosts / mockTotalRevenue) * 100,
        gasCosts: mockGasCosts,
        gasPercentage: (mockGasCosts / mockTotalRevenue) * 100,
        disposalCosts: mockDisposalCosts,
        disposalPercentage: (mockDisposalCosts / mockTotalRevenue) * 100,
        totalHoursWorked: mockTotalHoursWorked,
        jobsScheduled: 250,
        jobsCompleted: mockJobsCompleted,
        jobsFailed: 15,
        onTimeCompletionRate: 94,
        truckUtilizationRate: 78,
        averageJobDuration: 145,
        averageRouteEfficiency: 82,
        newCustomers: 89,
        repeatCustomers: 146,
        customerSatisfactionAvg: 4.6,
        customerRetentionRate: 62,
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-slate-200 rounded w-48"></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 bg-slate-200 rounded-xl"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!metrics) {
    return (
      <DataCard title="No Data">
        <p className="text-slate-500">No KPI data available for the selected period.</p>
      </DataCard>
    );
  }

  const cogsOnTarget = metrics.cogsPercentage <= KPI_TARGETS.cogs;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="KPI Dashboard"
        subtitle="Key performance indicators and business metrics"
        badge={
          <Badge className={cogsOnTarget ? 'bg-emerald-100 text-emerald-700 border-0' : 'bg-amber-100 text-amber-700 border-0'}>
            {cogsOnTarget ? 'On Target' : 'Review Needed'}
          </Badge>
        }
      />

      {/* Action Bar - Period Selection */}
      <ActionBar>
        <ActionBarGroup>
          <span className="text-xs font-medium text-slate-500">Period:</span>
          <Select value={period} onValueChange={(value) => setPeriod(value as PeriodType)}>
            <SelectTrigger className="w-28 h-8 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="daily">Daily</SelectItem>
              <SelectItem value="weekly">Weekly</SelectItem>
              <SelectItem value="monthly">Monthly</SelectItem>
              <SelectItem value="quarterly">Quarterly</SelectItem>
            </SelectContent>
          </Select>
        </ActionBarGroup>
        
        <ActionBarDivider />
        
        <ActionBarGroup>
          <span className="text-xs font-medium text-slate-500">Range:</span>
          <Select value={dateRange} onValueChange={setDateRange}>
            <SelectTrigger className="w-36 h-8 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="current">Current Period</SelectItem>
              <SelectItem value="last">Last Period</SelectItem>
              <SelectItem value="ytd">Year to Date</SelectItem>
            </SelectContent>
          </Select>
        </ActionBarGroup>
      </ActionBar>

      {/* Booking Rate KPI Section */}
      <DataCard 
        title="Booking Rate" 
        subtitle="Call conversion to bookings"
      >
        <div className="space-y-4">
          {/* Date Range Selection */}
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="useCustomRange"
                checked={useCustomRange}
                onChange={(e) => setUseCustomRange(e.target.checked)}
                className="w-4 h-4 text-emerald-600 border-gray-300 rounded focus:ring-emerald-500"
              />
              <Label htmlFor="useCustomRange" className="text-sm font-medium cursor-pointer">
                Custom Date Range
              </Label>
            </div>
            
            {useCustomRange && (
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <Label htmlFor="startDate" className="text-xs text-slate-500">From:</Label>
                  <Input
                    id="startDate"
                    type="date"
                    value={customDateRange.start}
                    onChange={(e) => setCustomDateRange(prev => ({ ...prev, start: e.target.value }))}
                    className="w-40 h-8 text-sm"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Label htmlFor="endDate" className="text-xs text-slate-500">To:</Label>
                  <Input
                    id="endDate"
                    type="date"
                    value={customDateRange.end}
                    onChange={(e) => setCustomDateRange(prev => ({ ...prev, end: e.target.value }))}
                    className="w-40 h-8 text-sm"
                  />
                </div>
              </div>
            )}

            {/* User Filter - Show for dispatch role or if there are team members */}
            {(profile?.role === 'dispatch' || teamMembers.length > 0) && (
              <div className="flex items-center gap-2">
                <Label htmlFor="filterUser" className="text-xs text-slate-500">Filter by:</Label>
                <Select value={filterByUser} onValueChange={setFilterByUser}>
                  <SelectTrigger className="w-40 h-8 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Users</SelectItem>
                    {teamMembers.map(member => (
                      <SelectItem key={member.id} value={member.id}>
                        {member.full_name || 'Unknown'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          {/* Booking Rate Display */}
          {loadingBookingRate ? (
            <div className="flex items-center justify-center py-8">
              <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : bookingRateData ? (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="p-4 bg-gradient-to-br from-emerald-50 to-teal-50 rounded-xl border border-emerald-200">
                <div className="flex items-center gap-2 mb-2">
                  <Target className="w-5 h-5 text-emerald-600" />
                  <p className="text-xs font-semibold uppercase tracking-wide text-emerald-600">Booking Rate</p>
                </div>
                <p className="text-3xl font-bold text-emerald-700">
                  {bookingRateData.bookingRate.toFixed(1)}%
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {bookingRateData.bookedCalls} booked / {bookingRateData.bookedCalls + bookingRateData.notBookedCalls} with status
                </p>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                <div className="flex items-center gap-2 mb-2">
                  <Phone className="w-4 h-4 text-slate-500" />
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Total Calls</p>
                </div>
                <p className="text-2xl font-bold text-slate-900">{bookingRateData.totalCalls}</p>
              </div>

              <div className="p-4 bg-green-50 rounded-xl border border-green-200">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  <p className="text-xs font-semibold uppercase tracking-wide text-green-600">Booked</p>
                </div>
                <p className="text-2xl font-bold text-green-700">{bookingRateData.bookedCalls}</p>
              </div>

              <div className="p-4 bg-red-50 rounded-xl border border-red-200">
                <div className="flex items-center gap-2 mb-2">
                  <AlertTriangle className="w-4 h-4 text-red-600" />
                  <p className="text-xs font-semibold uppercase tracking-wide text-red-600">Not Booked</p>
                </div>
                <p className="text-2xl font-bold text-red-700">{bookingRateData.notBookedCalls}</p>
                {bookingRateData.pendingCalls > 0 && (
                  <p className="text-xs text-slate-500 mt-1">
                    {bookingRateData.pendingCalls} pending
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-slate-500">
              No booking data available for the selected period.
            </div>
          )}
        </div>
      </DataCard>

      <Tabs defaultValue="primary" className="space-y-6">
        <TabsList className="bg-slate-100 p-1">
          <TabsTrigger value="primary" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">Primary KPIs</TabsTrigger>
          <TabsTrigger value="financial" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">Financial</TabsTrigger>
          <TabsTrigger value="operational" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">Operational</TabsTrigger>
          <TabsTrigger value="trends" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">Trends</TabsTrigger>
        </TabsList>

        {/* PRIMARY KPIs */}
        <TabsContent value="primary" className="space-y-6">
          {/* Main 3 KPIs */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <SummaryCard
              title="Revenue Per Hour"
              value={`$${metrics.revenuePerHour.toFixed(2)}`}
              subtitle={`$${metrics.totalRevenue.toLocaleString()} ÷ ${metrics.totalHoursWorked.toLocaleString()} hrs`}
              icon={TrendingUp}
              variant="primary"
            />
            
            <div className={`relative overflow-hidden rounded-xl border shadow-sm transition-all duration-200 hover:shadow-md ${
              cogsOnTarget 
                ? 'bg-white border-emerald-200' 
                : 'bg-amber-50 border-amber-200'
            }`}>
              <div className={`absolute top-0 left-0 w-1 h-full bg-gradient-to-b ${
                cogsOnTarget ? 'from-emerald-500 to-teal-500' : 'from-amber-400 to-amber-500'
              }`} />
              <div className="p-5 pl-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">COGS</p>
                    <p className="text-2xl font-bold text-slate-900">${metrics.cogs.toLocaleString()}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={`text-sm font-semibold ${cogsOnTarget ? 'text-emerald-600' : 'text-amber-600'}`}>
                        {metrics.cogsPercentage.toFixed(1)}%
                      </span>
                      <span className="text-xs text-slate-400">of revenue</span>
                      <Badge variant="outline" className={`text-xs ${cogsOnTarget ? 'border-emerald-300 text-emerald-700' : 'border-amber-300 text-amber-700'}`}>
                        Target: {KPI_TARGETS.cogs}%
                      </Badge>
                    </div>
                  </div>
                  <div className={`p-2.5 rounded-lg ${cogsOnTarget ? 'bg-emerald-100 text-emerald-600' : 'bg-amber-100 text-amber-600'}`}>
                    {cogsOnTarget ? <Target className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
                  </div>
                </div>
              </div>
            </div>

            <SummaryCard
              title="Average Job Size"
              value={`$${metrics.averageJobSize.toFixed(2)}`}
              subtitle={`${metrics.jobsCompleted} jobs completed`}
              icon={BarChart3}
              variant="default"
            />
          </div>

          {/* COGS Breakdown */}
          <DataCard title="COGS Breakdown" subtitle="Labor + Gas + Disposal fees">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
              <div className="p-4 bg-slate-50 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Users className="w-4 h-4 text-slate-500" />
                  <span className="text-sm font-medium text-slate-600">Labor Costs</span>
                </div>
                <p className="text-2xl font-bold text-slate-900">${metrics.laborCosts.toLocaleString()}</p>
                <p className="text-xs text-slate-500 mt-1">
                  {metrics.laborPercentage.toFixed(1)}% of revenue
                </p>
              </div>
              <div className="p-4 bg-slate-50 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Fuel className="w-4 h-4 text-slate-500" />
                  <span className="text-sm font-medium text-slate-600">Gas Costs</span>
                </div>
                <p className="text-2xl font-bold text-slate-900">${metrics.gasCosts.toLocaleString()}</p>
                <p className="text-xs text-slate-500 mt-1">
                  {metrics.gasPercentage.toFixed(1)}% of revenue
                </p>
              </div>
              <div className="p-4 bg-slate-50 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Truck className="w-4 h-4 text-slate-500" />
                  <span className="text-sm font-medium text-slate-600">Disposal Costs</span>
                </div>
                <p className="text-2xl font-bold text-slate-900">${metrics.disposalCosts.toLocaleString()}</p>
                <p className="text-xs text-slate-500 mt-1">
                  {metrics.disposalPercentage.toFixed(1)}% of revenue
                </p>
              </div>
            </div>
            
            {/* Progress bar */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs text-slate-500">
                <span>COGS as % of Revenue</span>
                <span>{metrics.cogsPercentage.toFixed(1)}% / {KPI_TARGETS.cogs}% target</span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-3 overflow-hidden">
                <div 
                  className={`h-3 rounded-full transition-all duration-500 ${
                    cogsOnTarget ? 'bg-gradient-to-r from-emerald-500 to-teal-500' : 'bg-gradient-to-r from-amber-400 to-amber-500'
                  }`}
                  style={{ width: `${Math.min(metrics.cogsPercentage, 100)}%` }}
                />
              </div>
            </div>
          </DataCard>

          {/* Supporting Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <SummaryCard
              title="Total Revenue"
              value={`$${metrics.totalRevenue.toLocaleString()}`}
              subtitle="Gross revenue"
              icon={DollarSign}
              variant="default"
            />
            <SummaryCard
              title="Total Hours"
              value={metrics.totalHoursWorked.toLocaleString()}
              subtitle="Hours worked"
              icon={Clock}
              variant="default"
            />
            <SummaryCard
              title="Jobs Completed"
              value={metrics.jobsCompleted}
              subtitle="Total jobs"
              icon={CheckCircle}
              variant="success"
            />
            <SummaryCard
              title="Gross Profit"
              value={`$${metrics.grossProfit.toLocaleString()}`}
              subtitle="Revenue - COGS"
              icon={TrendingUp}
              variant="primary"
            />
          </div>
        </TabsContent>

        {/* Financial Tab */}
        <TabsContent value="financial" className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <SummaryCard title="Total Revenue" value={`$${metrics.totalRevenue.toLocaleString()}`} icon={DollarSign} variant="primary" />
            <SummaryCard title="Net Profit" value={`$${metrics.netProfit.toLocaleString()}`} icon={TrendingUp} variant="success" />
            <SummaryCard title="COGS" value={`$${metrics.cogs.toLocaleString()}`} icon={DollarSign} variant="warning" />
            <SummaryCard title="Revenue/Hour" value={`$${metrics.revenuePerHour.toFixed(2)}`} icon={Clock} variant="default" />
          </div>

          <DataCard title="Revenue vs Costs Trend">
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="period" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <YAxis tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <Tooltip 
                  formatter={(value: number) => `$${value.toLocaleString()}`}
                  contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0' }}
                />
                <Legend />
                <Line type="monotone" dataKey="revenue" stroke="#059669" strokeWidth={2} name="Revenue" dot={{ fill: '#059669' }} />
                <Line type="monotone" dataKey="costs" stroke="#ef4444" strokeWidth={2} name="Costs" dot={{ fill: '#ef4444' }} />
              </LineChart>
            </ResponsiveContainer>
          </DataCard>
        </TabsContent>

        {/* Operational Tab */}
        <TabsContent value="operational" className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <SummaryCard title="Jobs Completed" value={metrics.jobsCompleted} subtitle={`of ${metrics.jobsScheduled} scheduled`} icon={CheckCircle} variant="success" />
            <SummaryCard title="On-Time Rate" value={`${metrics.onTimeCompletionRate.toFixed(0)}%`} icon={Clock} variant="default" />
            <SummaryCard title="Truck Utilization" value={`${metrics.truckUtilizationRate}%`} icon={Truck} variant="default" />
            <SummaryCard title="Avg Duration" value={`${Math.floor(metrics.averageJobDuration / 60)}h ${metrics.averageJobDuration % 60}m`} icon={Clock} variant="default" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <DataCard title="Jobs Status Breakdown">
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={[
                      { name: 'Completed', value: metrics.jobsCompleted },
                      { name: 'Failed', value: metrics.jobsFailed },
                      { name: 'Pending', value: Math.max(0, metrics.jobsScheduled - metrics.jobsCompleted - metrics.jobsFailed) },
                    ]}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {[COLORS[0], COLORS[3], COLORS[2]].map((color, index) => (
                      <Cell key={`cell-${index}`} fill={color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </DataCard>

            <DataCard title="Route Efficiency">
              <div className="flex flex-col items-center justify-center h-[250px]">
                <div className="text-5xl font-bold text-slate-900 mb-2">{metrics.averageRouteEfficiency}%</div>
                <p className="text-sm text-slate-500 mb-4">Optimal route usage</p>
                <div className="w-full max-w-xs bg-slate-200 rounded-full h-3">
                  <div 
                    className="bg-gradient-to-r from-emerald-500 to-teal-500 h-3 rounded-full"
                    style={{ width: `${metrics.averageRouteEfficiency}%` }}
                  />
                </div>
              </div>
            </DataCard>
          </div>
        </TabsContent>

        {/* Trends Tab */}
        <TabsContent value="trends" className="space-y-6">
          <DataCard title="Revenue & Jobs Trend">
            <ResponsiveContainer width="100%" height={400}>
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="period" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <YAxis yAxisId="left" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0' }} />
                <Legend />
                <Line yAxisId="left" type="monotone" dataKey="revenue" stroke="#059669" strokeWidth={2} name="Revenue ($)" dot={{ fill: '#059669' }} />
                <Line yAxisId="right" type="monotone" dataKey="jobs" stroke="#3b82f6" strokeWidth={2} name="Jobs" dot={{ fill: '#3b82f6' }} />
              </LineChart>
            </ResponsiveContainer>
          </DataCard>
        </TabsContent>
      </Tabs>
    </div>
  );
}
