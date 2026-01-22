'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Users, Phone, Mail, Search, Clock, DollarSign } from 'lucide-react';
import { format } from 'date-fns';

interface Customer {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  created_at: string;
}

interface Job {
  id: string;
  customer_id: string | null;
  scheduled_date: string | null;
  status: string;
  actual_price: number | null;
  estimated_price: number | null;
}

interface CustomerWithStats extends Customer {
  jobCount: number;
  totalRevenue: number;
  lastJobDate: string | null;
}

export default function CustomersPage() {
  const { profile } = useAuth();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);

  useEffect(() => {
    if (!profile?.organization_id) return;
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.organization_id]);

  const loadData = async () => {
    if (!profile?.organization_id) return;
    setLoading(true);
    setError(null);

    try {
      const [{ data: customersData, error: customersError }, { data: jobsData, error: jobsError }] =
        await Promise.all([
          supabase
            .from('customers')
            .select('id, name, email, phone, created_at')
            .eq('organization_id', profile.organization_id)
            .order('name'),
          supabase
            .from('jobs')
            .select('id, customer_id, scheduled_date, status, actual_price, estimated_price')
            .eq('organization_id', profile.organization_id),
        ]);

      if (customersError) throw customersError;
      if (jobsError) throw jobsError;

      setCustomers(customersData || []);
      setJobs(jobsData || []);
    } catch (err) {
      console.error('Error loading customers:', err);
      setError('Unable to load customers right now.');
    } finally {
      setLoading(false);
    }
  };

  const customersWithStats: CustomerWithStats[] = useMemo(() => {
    if (customers.length === 0) return [];

    const jobMap = new Map<
      string,
      { jobCount: number; totalRevenue: number; lastJobDate: string | null }
    >();

    jobs.forEach((job) => {
      if (!job.customer_id) return;
      if (!jobMap.has(job.customer_id)) {
        jobMap.set(job.customer_id, {
          jobCount: 0,
          totalRevenue: 0,
          lastJobDate: null,
        });
      }
      const entry = jobMap.get(job.customer_id)!;
      entry.jobCount += 1;
      const amount = job.actual_price ?? job.estimated_price ?? 0;
      entry.totalRevenue += amount;

      if (job.scheduled_date) {
        if (!entry.lastJobDate || job.scheduled_date > entry.lastJobDate) {
          entry.lastJobDate = job.scheduled_date;
        }
      }
    });

    return customers.map((c) => {
      const stats = jobMap.get(c.id) || {
        jobCount: 0,
        totalRevenue: 0,
        lastJobDate: null,
      };
      return {
        ...c,
        ...stats,
      };
    });
  }, [customers, jobs]);

  const filteredCustomers = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return customersWithStats;
    return customersWithStats.filter((c) => {
      return (
        c.name.toLowerCase().includes(term) ||
        (c.email && c.email.toLowerCase().includes(term)) ||
        (c.phone && c.phone.toLowerCase().includes(term))
      );
    });
  }, [customersWithStats, search]);

  const selectedCustomer =
    selectedCustomerId &&
    customersWithStats.find((c) => c.id === selectedCustomerId);

  const selectedCustomerJobs =
    selectedCustomerId &&
    jobs
      .filter((j) => j.customer_id === selectedCustomerId)
      .sort((a, b) => {
        const da = a.scheduled_date || '';
        const db = b.scheduled_date || '';
        return db.localeCompare(da);
      });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Customers</h1>
          <p className="mt-2 text-sm text-slate-600">
            Manage customer profiles and see full job history at a glance.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Search className="h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search by name, email, or phone"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-64"
          />
        </div>
      </div>

      {error && (
        <Card className="border-red-200 bg-red-50">
          <CardHeader>
            <CardTitle className="text-sm font-medium text-red-700">
              Error loading customers
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-red-700">{error}</p>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="list" className="space-y-4">
        <TabsList>
          <TabsTrigger value="list">Customer List</TabsTrigger>
          <TabsTrigger value="summary">Summary</TabsTrigger>
        </TabsList>

        {/* Customer list with quick stats */}
        <TabsContent value="list" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm font-medium text-slate-700">
                <Users className="h-4 w-4" />
                All Customers ({filteredCustomers.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-2">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="h-10 animate-pulse rounded-md bg-slate-100"
                    />
                  ))}
                </div>
              ) : filteredCustomers.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">
                  No customers found yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-xs">
                    <thead>
                      <tr className="border-b text-[11px] text-slate-500">
                        <th className="py-2 pr-4 text-left">Name</th>
                        <th className="py-2 pr-4 text-left">Contact</th>
                        <th className="py-2 pr-4 text-left">Jobs</th>
                        <th className="py-2 pr-4 text-left">Total Revenue</th>
                        <th className="py-2 pr-4 text-left">Last Job</th>
                        <th className="py-2 pr-2 text-right">Profile</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredCustomers.map((c) => (
                        <tr
                          key={c.id}
                          className="cursor-pointer border-b last:border-b-0 hover:bg-slate-50"
                          onClick={() => setSelectedCustomerId(c.id)}
                        >
                          <td className="py-2 pr-4 text-left text-slate-800">
                            {c.name}
                          </td>
                          <td className="py-2 pr-4 text-left text-slate-600">
                            <div className="flex flex-col gap-0.5">
                              {c.phone && (
                                <span className="inline-flex items-center gap-1">
                                  <Phone className="h-3 w-3 text-slate-400" />
                                  {c.phone}
                                </span>
                              )}
                              {c.email && (
                                <span className="inline-flex items-center gap-1">
                                  <Mail className="h-3 w-3 text-slate-400" />
                                  {c.email}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-2 pr-4 text-left text-slate-700">
                            <Badge variant="outline" className="text-[11px]">
                              {c.jobCount} job{c.jobCount === 1 ? '' : 's'}
                            </Badge>
                          </td>
                          <td className="py-2 pr-4 text-left text-slate-800">
                            ${c.totalRevenue.toLocaleString()}
                          </td>
                          <td className="py-2 pr-4 text-left text-slate-600">
                            {c.lastJobDate
                              ? format(new Date(c.lastJobDate), 'MM/dd/yyyy')
                              : '-'}
                          </td>
                          <td className="py-2 pr-2 text-right text-[11px] text-green-600">
                            View
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Customer detail + job history */}
          {selectedCustomer && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between text-sm font-medium text-slate-800">
                  <span>Customer Profile</span>
                  <span className="text-xs text-slate-500">
                    Created{' '}
                    {format(new Date(selectedCustomer.created_at), 'MM/dd/yyyy')}
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900">
                      {selectedCustomer.name}
                    </h2>
                    <div className="mt-2 space-y-1 text-xs text-slate-600">
                      {selectedCustomer.phone && (
                        <div className="inline-flex items-center gap-1">
                          <Phone className="h-3 w-3 text-slate-400" />
                          {selectedCustomer.phone}
                        </div>
                      )}
                      {selectedCustomer.email && (
                        <div className="inline-flex items-center gap-1">
                          <Mail className="h-3 w-3 text-slate-400" />
                          {selectedCustomer.email}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-4 text-xs text-slate-600">
                    <div>
                      <div className="flex items-center gap-1 text-[11px] uppercase tracking-wide text-slate-500">
                        <Users className="h-3 w-3" />
                        Jobs
                      </div>
                      <div className="mt-1 text-base font-semibold text-slate-900">
                        {selectedCustomer.jobCount}
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center gap-1 text-[11px] uppercase tracking-wide text-slate-500">
                        <DollarSign className="h-3 w-3" />
                        Revenue
                      </div>
                      <div className="mt-1 text-base font-semibold text-slate-900">
                        ${selectedCustomer.totalRevenue.toLocaleString()}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-2">
                  <h3 className="mb-2 text-sm font-medium text-slate-800">
                    Job History
                  </h3>
                  {selectedCustomerJobs && selectedCustomerJobs.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="min-w-full text-xs">
                        <thead>
                          <tr className="border-b text-[11px] text-slate-500">
                            <th className="py-2 pr-4 text-left">Date</th>
                            <th className="py-2 pr-4 text-left">Status</th>
                            <th className="py-2 pr-4 text-left">Amount</th>
                          </tr>
                        </thead>
                        <tbody>
                          {selectedCustomerJobs.map((job) => {
                            const amount =
                              job.actual_price ?? job.estimated_price ?? 0;
                            return (
                              <tr
                                key={job.id}
                                className="border-b last:border-b-0"
                              >
                                <td className="py-2 pr-4 text-left text-slate-700">
                                  {job.scheduled_date
                                    ? format(
                                        new Date(job.scheduled_date),
                                        'MM/dd/yyyy'
                                      )
                                    : '-'}
                                </td>
                                <td className="py-2 pr-4 text-left text-slate-700">
                                  <Badge
                                    variant="outline"
                                    className="text-[11px] capitalize"
                                  >
                                    {job.status}
                                  </Badge>
                                </td>
                                <td className="py-2 pr-4 text-left text-slate-800">
                                  ${amount.toLocaleString()}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="py-4 text-xs text-slate-500">
                      No jobs recorded for this customer yet.
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Simple summary tab */}
        <TabsContent value="summary" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-slate-700">
                Customer Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <div className="text-[11px] uppercase tracking-wide text-slate-500">
                  Total Customers
                </div>
                <div className="mt-1 text-2xl font-semibold text-slate-900">
                  {customersWithStats.length}
                </div>
              </div>
              <div>
                <div className="text-[11px] uppercase tracking-wide text-slate-500">
                  Total Jobs
                </div>
                <div className="mt-1 text-2xl font-semibold text-slate-900">
                  {jobs.length}
                </div>
              </div>
              <div>
                <div className="text-[11px] uppercase tracking-wide text-slate-500">
                  Total Revenue (All Customers)
                </div>
                <div className="mt-1 text-2xl font-semibold text-slate-900">
                  $
                  {customersWithStats
                    .reduce((sum, c) => sum + c.totalRevenue, 0)
                    .toLocaleString()}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

