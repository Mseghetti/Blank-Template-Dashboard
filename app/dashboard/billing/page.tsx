'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format } from 'date-fns';
import { DollarSign, CalendarIcon, AlertCircle } from 'lucide-react';

interface BillingJob {
  id: string;
  customer_id: string | null;
  customer_name: string;
  scheduled_date: string | null;
  actual_completion_time: string | null;
  actual_price: number | null;
  estimated_price: number | null;
  payment_status: 'pending' | 'partial' | 'paid' | 'overdue' | 'refunded';
  payment_method: string | null;
  payment_date: string | null;
}

type PaymentMethod = 'cash' | 'card' | 'check' | 'ach' | 'other';

export default function BillingPage() {
  const { profile } = useAuth();
  const [jobs, setJobs] = useState<BillingJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [startDate, setStartDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState<string>(() => {
    return new Date().toISOString().split('T')[0];
  });

  const [selectedJob, setSelectedJob] = useState<BillingJob | null>(null);
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);

  useEffect(() => {
    if (!profile?.organization_id) return;
    loadJobs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.organization_id, startDate, endDate]);

  const loadJobs = async () => {
    if (!profile?.organization_id) return;
    setLoading(true);
    setError(null);

    try {
      const { data, error: jobsError } = await supabase
        .from('jobs')
        .select(`
          id,
          organization_id,
          customer_id,
          scheduled_date,
          actual_completion_time,
          actual_price,
          estimated_price,
          payment_status,
          payment_method,
          payment_date,
          customers:customer_id (name)
        `)
        .eq('organization_id', profile.organization_id)
        .gte('scheduled_date', startDate)
        .lte('scheduled_date', endDate)
        .order('scheduled_date', { ascending: false });

      if (jobsError) throw jobsError;

      const transformed: BillingJob[] =
        (data || []).map((job: any) => ({
          id: job.id,
          customer_id: job.customer_id,
          customer_name: job.customers?.name || 'Unknown',
          scheduled_date: job.scheduled_date,
          actual_completion_time: job.actual_completion_time,
          actual_price: job.actual_price,
          estimated_price: job.estimated_price,
          payment_status: job.payment_status || 'pending',
          payment_method: job.payment_method,
          payment_date: job.payment_date,
        })) ?? [];

      setJobs(transformed);
    } catch (err: any) {
      console.error('Error loading billing jobs:', err);
      setError('Failed to load billing data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const openPaymentDialog = (job: BillingJob) => {
    setSelectedJob(job);
    setIsPaymentDialogOpen(true);
  };

  const handlePaymentSaved = async () => {
    setIsPaymentDialogOpen(false);
    setSelectedJob(null);
    await loadJobs();
  };

  const totalOutstanding = jobs
    .filter(j => j.payment_status === 'pending' || j.payment_status === 'overdue')
    .reduce((sum, j) => sum + (j.actual_price ?? j.estimated_price ?? 0), 0);

  const totalPaid = jobs
    .filter(j => j.payment_status === 'paid' || j.payment_status === 'partial')
    .reduce((sum, j) => sum + (j.actual_price ?? j.estimated_price ?? 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Billing & Payments</h1>
          <p className="text-gray-600 mt-2">
            Track invoices, payment status, and cash collected from completed jobs.
          </p>
        </div>
      </div>

      {/* Filters & Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
              <CalendarIcon className="h-4 w-4" />
              Date Range
            </CardTitle>
          </CardHeader>
          <CardContent className="flex gap-2 overflow-hidden">
            <div className="flex-1 min-w-0">
              <Label className="text-xs text-gray-500">From</Label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1 w-full"
              />
            </div>
            <div className="flex-1 min-w-0">
              <Label className="text-xs text-gray-500">To</Label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="mt-1 w-full"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2 flex items-center justify-between">
            <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
              <DollarSign className="h-4 w-4" />
              Outstanding
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              ${totalOutstanding.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <p className="text-xs text-gray-500 mt-1">Pending or overdue invoices in this period.</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2 flex items-center justify-between">
            <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
              <DollarSign className="h-4 w-4" />
              Collected
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              ${totalPaid.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <p className="text-xs text-gray-500 mt-1">Jobs marked paid or partial in this period.</p>
          </CardContent>
        </Card>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          <AlertCircle className="h-4 w-4" />
          <span>{error}</span>
        </div>
      )}

      {/* Jobs Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium text-gray-700">
            Jobs in Period ({jobs.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="py-10 text-center text-gray-500 text-sm">Loading billing data...</div>
          ) : jobs.length === 0 ? (
            <div className="py-10 text-center text-gray-400 text-sm">
              No jobs found for this date range.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b text-xs text-gray-500">
                    <th className="py-2 pr-4 text-left">Date</th>
                    <th className="py-2 pr-4 text-left">Customer</th>
                    <th className="py-2 pr-4 text-right">Amount</th>
                    <th className="py-2 pr-4 text-left">Status</th>
                    <th className="py-2 pr-4 text-left">Method</th>
                    <th className="py-2 pr-4 text-left">Paid On</th>
                    <th className="py-2 pr-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {jobs.map((job) => {
                    const amount = job.actual_price ?? job.estimated_price ?? 0;
                    const jobDate =
                      job.actual_completion_time ||
                      job.scheduled_date ||
                      null;

                    return (
                      <tr key={job.id} className="border-b last:border-b-0">
                        <td className="py-2 pr-4 text-xs text-gray-700">
                          {jobDate ? format(new Date(jobDate), 'MM/dd/yyyy') : '-'}
                        </td>
                        <td className="py-2 pr-4">
                          <div className="font-medium text-gray-900">{job.customer_name}</div>
                        </td>
                        <td className="py-2 pr-4 text-right font-medium text-gray-900">
                          ${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="py-2 pr-4">
                          <Badge
                            variant={
                              job.payment_status === 'paid'
                                ? 'default'
                                : job.payment_status === 'overdue'
                                ? 'destructive'
                                : 'outline'
                            }
                            className="text-xs capitalize"
                          >
                            {job.payment_status}
                          </Badge>
                        </td>
                        <td className="py-2 pr-4 text-xs text-gray-700 capitalize">
                          {job.payment_method ?? '-'}
                        </td>
                        <td className="py-2 pr-4 text-xs text-gray-700">
                          {job.payment_date ? format(new Date(job.payment_date), 'MM/dd/yyyy') : '-'}
                        </td>
                        <td className="py-2 pr-0 text-right">
                          <Button
                            size="sm"
                            variant={job.payment_status === 'paid' ? 'outline' : 'default'}
                            onClick={() => openPaymentDialog(job)}
                          >
                            {job.payment_status === 'paid' ? 'Edit Payment' : 'Mark Paid'}
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Record Payment Dialog */}
      {selectedJob && (
        <RecordPaymentDialog
          isOpen={isPaymentDialogOpen}
          onOpenChange={setIsPaymentDialogOpen}
          job={selectedJob}
          organizationId={profile?.organization_id || ''}
          onSaved={handlePaymentSaved}
        />
      )}
    </div>
  );
}

interface RecordPaymentDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  job: BillingJob;
  organizationId: string;
  onSaved: () => void;
}

function RecordPaymentDialog({
  isOpen,
  onOpenChange,
  job,
  organizationId,
  onSaved,
}: RecordPaymentDialogProps) {
  const defaultAmount = job.actual_price ?? job.estimated_price ?? 0;
  const [amount, setAmount] = useState<string>(defaultAmount.toString());
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [paymentDate, setPaymentDate] = useState<string>(() => {
    return job.payment_date || new Date().toISOString().split('T')[0];
  });
  const [transactionId, setTransactionId] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!organizationId) return;

    const parsedAmount = parseFloat(amount);
    if (Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      alert('Please enter a valid payment amount.');
      return;
    }

    setSaving(true);

    try {
      // 1) Update job payment fields
      const { error: jobError } = await supabase
        .from('jobs')
        .update({
          actual_price: parsedAmount,
          payment_status: 'paid',
          payment_method: method,
          payment_date: paymentDate,
        })
        .eq('id', job.id)
        .eq('organization_id', organizationId);

      if (jobError) throw jobError;

      // 2) Insert payment record
      const { error: paymentError } = await supabase.from('payments').insert({
        organization_id: organizationId,
        job_id: job.id,
        customer_id: job.customer_id,
        amount: parsedAmount,
        payment_method: method,
        payment_date: paymentDate,
        transaction_id: transactionId || null,
        notes: notes || null,
      });

      if (paymentError) throw paymentError;

      onSaved();
    } catch (err) {
      console.error('Error saving payment:', err);
      alert('Failed to save payment. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Record Payment</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <p className="text-sm text-gray-600">
              <span className="font-medium">Customer:</span> {job.customer_name}
            </p>
          </div>
          <div>
            <Label htmlFor="amount">Amount</Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="method">Payment Method</Label>
            <Select value={method} onValueChange={(v) => setMethod(v as PaymentMethod)}>
              <SelectTrigger className="mt-1">
                <SelectValue placeholder="Select method" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cash">Cash</SelectItem>
                <SelectItem value="card">Card</SelectItem>
                <SelectItem value="check">Check</SelectItem>
                <SelectItem value="ach">ACH</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="payment_date">Payment Date</Label>
            <Input
              id="payment_date"
              type="date"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="transaction_id">Transaction / Reference ID (optional)</Label>
            <Input
              id="transaction_id"
              value={transactionId}
              onChange={(e) => setTransactionId(e.target.value)}
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="notes">Notes (optional)</Label>
            <Input
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1"
              placeholder="Any extra info..."
            />
          </div>
          <div className="flex gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => onOpenChange(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button
              type="button"
              className="flex-1"
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Save Payment'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}




