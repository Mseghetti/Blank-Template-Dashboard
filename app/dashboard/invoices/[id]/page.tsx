'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import Link from 'next/link';
import {
  ArrowLeft,
  Send,
  Receipt,
  CheckCircle,
  Clock,
  Trash2,
  Loader2,
  Phone,
  Mail,
  MapPin,
  AlertCircle,
  DollarSign,
  Eye,
  AlertTriangle,
  Ban,
  CreditCard,
} from 'lucide-react';

type InvoiceStatus = 'draft' | 'sent' | 'viewed' | 'paid' | 'partially_paid' | 'overdue' | 'void';
type PaymentMethod = 'cash' | 'check' | 'card' | 'venmo' | 'zelle' | 'other';

interface Invoice {
  id: string;
  invoice_number: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  customer_address: string;
  status: InvoiceStatus;
  invoice_date: string;
  due_date: string;
  terms: string;
  subtotal: number;
  discount_amount: number;
  discount_type: string;
  discount_reason: string;
  total: number;
  amount_paid: number;
  balance_due: number;
  notes: string;
  internal_notes: string;
  sent_at: string;
  paid_at: string;
  created_at: string;
}

interface LineItem {
  id: string;
  title: string;
  description: string;
  quantity: number;
  unit_price: number;
  total: number;
}

interface Payment {
  id: string;
  amount: number;
  payment_method: PaymentMethod;
  payment_date: string;
  reference_number: string;
  notes: string;
  created_at: string;
}

const STATUS_CONFIG: Record<InvoiceStatus, { label: string; color: string; icon: typeof Clock }> = {
  draft: { label: 'Draft', color: 'bg-slate-100 text-slate-700', icon: Receipt },
  sent: { label: 'Sent', color: 'bg-amber-100 text-amber-700', icon: Send },
  viewed: { label: 'Viewed', color: 'bg-blue-100 text-blue-700', icon: Eye },
  paid: { label: 'Paid', color: 'bg-emerald-100 text-emerald-700', icon: CheckCircle },
  partially_paid: { label: 'Partial', color: 'bg-violet-100 text-violet-700', icon: DollarSign },
  overdue: { label: 'Overdue', color: 'bg-red-100 text-red-700', icon: AlertTriangle },
  void: { label: 'Void', color: 'bg-slate-100 text-slate-500', icon: Ban },
};

const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
  { value: 'cash', label: 'Cash' },
  { value: 'check', label: 'Check' },
  { value: 'card', label: 'Card' },
  { value: 'venmo', label: 'Venmo' },
  { value: 'zelle', label: 'Zelle' },
  { value: 'other', label: 'Other' },
];

export default function InvoiceDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { profile } = useAuth();
  
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [lineItems, setLineItems] = useState<LineItem[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  
  // Payment form
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [paymentReference, setPaymentReference] = useState('');
  const [paymentNotes, setPaymentNotes] = useState('');

  useEffect(() => {
    if (params.id && profile?.organization_id) {
      loadInvoice();
    }
  }, [params.id, profile?.organization_id]);

  const loadInvoice = async () => {
    setLoading(true);
    try {
      const [invRes, itemsRes, paymentsRes] = await Promise.all([
        supabase
          .from('invoices')
          .select('*')
          .eq('id', params.id)
          .single(),
        supabase
          .from('invoice_line_items')
          .select('*')
          .eq('invoice_id', params.id)
          .order('sort_order'),
        supabase
          .from('invoice_payments')
          .select('*')
          .eq('invoice_id', params.id)
          .order('payment_date', { ascending: false }),
      ]);

      if (invRes.data) setInvoice(invRes.data);
      if (itemsRes.data) setLineItems(itemsRes.data);
      if (paymentsRes.data) setPayments(paymentsRes.data);
    } catch (err) {
      console.error('Error loading invoice:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async () => {
    if (!invoice) return;
    setActionLoading(true);
    try {
      await supabase
        .from('invoices')
        .update({
          status: 'sent',
          sent_at: new Date().toISOString(),
        })
        .eq('id', invoice.id);
      
      loadInvoice();
    } catch (err) {
      console.error('Error sending invoice:', err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleVoid = async () => {
    if (!invoice) return;
    if (!confirm('Are you sure you want to void this invoice?')) return;
    
    setActionLoading(true);
    try {
      await supabase
        .from('invoices')
        .update({ status: 'void' })
        .eq('id', invoice.id);
      
      loadInvoice();
    } catch (err) {
      console.error('Error voiding invoice:', err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!invoice) return;
    setActionLoading(true);
    try {
      await supabase.from('invoices').delete().eq('id', invoice.id);
      router.push('/dashboard/invoices');
    } catch (err) {
      console.error('Error deleting invoice:', err);
      setActionLoading(false);
    }
  };

  const handleRecordPayment = async () => {
    if (!invoice || !paymentAmount) return;
    
    const amount = parseFloat(paymentAmount);
    if (isNaN(amount) || amount <= 0) {
      alert('Please enter a valid payment amount.');
      return;
    }

    setActionLoading(true);
    try {
      await supabase.from('invoice_payments').insert({
        invoice_id: invoice.id,
        amount,
        payment_method: paymentMethod,
        payment_date: paymentDate,
        reference_number: paymentReference || null,
        notes: paymentNotes || null,
        recorded_by: profile?.id,
      });

      // Reset form
      setPaymentAmount('');
      setPaymentMethod('cash');
      setPaymentDate(new Date().toISOString().split('T')[0]);
      setPaymentReference('');
      setPaymentNotes('');
      setShowPaymentDialog(false);
      
      loadInvoice();
    } catch (err) {
      console.error('Error recording payment:', err);
      alert('Error recording payment. Please try again.');
    } finally {
      setActionLoading(false);
    }
  };

  const openPaymentDialog = () => {
    if (invoice) {
      setPaymentAmount(invoice.balance_due.toFixed(2));
    }
    setShowPaymentDialog(true);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="w-12 h-12 text-slate-300 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-slate-900 mb-2">Invoice not found</h2>
        <Link href="/dashboard/invoices">
          <Button variant="outline">Back to Invoices</Button>
        </Link>
      </div>
    );
  }

  const statusConfig = STATUS_CONFIG[invoice.status];
  const StatusIcon = statusConfig.icon;
  const isOverdue = new Date(invoice.due_date) < new Date() && !['paid', 'void'].includes(invoice.status);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/dashboard/invoices">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-slate-900">{invoice.invoice_number}</h1>
              <Badge className={statusConfig.color}>
                <StatusIcon className="w-3 h-3 mr-1" />
                {statusConfig.label}
              </Badge>
              {isOverdue && invoice.status !== 'overdue' && (
                <Badge className="bg-red-100 text-red-700">
                  <AlertTriangle className="w-3 h-3 mr-1" />
                  Overdue
                </Badge>
              )}
            </div>
            <p className="text-sm text-slate-500">
              Due {new Date(invoice.due_date).toLocaleDateString()}
            </p>
          </div>
        </div>
        
        <div className="flex gap-2 flex-wrap">
          {invoice.status === 'draft' && (
            <Button
              variant="outline"
              onClick={handleSend}
              disabled={actionLoading}
            >
              <Send className="w-4 h-4 mr-2" />
              Send to Customer
            </Button>
          )}
          {!['paid', 'void'].includes(invoice.status) && (
            <Button
              className="bg-emerald-600 hover:bg-emerald-700"
              onClick={openPaymentDialog}
              disabled={actionLoading}
            >
              <CreditCard className="w-4 h-4 mr-2" />
              Record Payment
            </Button>
          )}
          {invoice.status !== 'void' && invoice.status !== 'paid' && (
            <Button
              variant="outline"
              onClick={handleVoid}
              disabled={actionLoading}
              className="text-slate-600"
            >
              <Ban className="w-4 h-4 mr-2" />
              Void
            </Button>
          )}
          <Button
            variant="outline"
            onClick={() => setShowDeleteDialog(true)}
            disabled={actionLoading}
            className="text-red-600 border-red-200 hover:bg-red-50"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Customer Info */}
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <h2 className="font-semibold text-slate-900 mb-4">Customer</h2>
            <div className="space-y-2">
              <p className="text-lg font-medium text-slate-900">{invoice.customer_name}</p>
              {invoice.customer_phone && (
                <p className="flex items-center gap-2 text-slate-600">
                  <Phone className="w-4 h-4" />
                  {invoice.customer_phone}
                </p>
              )}
              {invoice.customer_email && (
                <p className="flex items-center gap-2 text-slate-600">
                  <Mail className="w-4 h-4" />
                  {invoice.customer_email}
                </p>
              )}
              {invoice.customer_address && (
                <p className="flex items-center gap-2 text-slate-600">
                  <MapPin className="w-4 h-4" />
                  {invoice.customer_address}
                </p>
              )}
            </div>
          </div>

          {/* Line Items */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100">
              <h2 className="font-semibold text-slate-900">Line Items</h2>
            </div>
            <div className="divide-y divide-slate-100">
              {lineItems.map((item) => (
                <div key={item.id} className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="font-medium text-slate-900">{item.title}</p>
                      {item.description && (
                        <p className="text-sm text-slate-500 mt-1">{item.description}</p>
                      )}
                      <p className="text-sm text-slate-400 mt-1">
                        {item.quantity} × ${item.unit_price.toFixed(2)}
                      </p>
                    </div>
                    <p className="font-semibold text-slate-900 ml-4">
                      ${item.total.toFixed(2)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
            
            {/* Totals */}
            <div className="bg-slate-50 px-6 py-4 border-t border-slate-200">
              <div className="flex justify-end">
                <div className="w-64 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">Subtotal</span>
                    <span className="text-slate-900">${invoice.subtotal.toFixed(2)}</span>
                  </div>
                  {invoice.discount_amount > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600">Discount</span>
                      <span className="text-emerald-600">-${invoice.discount_amount.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-semibold text-lg pt-2 border-t border-slate-200">
                    <span>Total</span>
                    <span>${invoice.total.toFixed(2)}</span>
                  </div>
                  {invoice.amount_paid > 0 && (
                    <>
                      <div className="flex justify-between text-sm text-emerald-600">
                        <span>Paid</span>
                        <span>-${invoice.amount_paid.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between font-semibold text-lg pt-2 border-t border-slate-200">
                        <span>Balance Due</span>
                        <span className={invoice.balance_due > 0 ? 'text-amber-600' : 'text-emerald-600'}>
                          ${invoice.balance_due.toFixed(2)}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Notes */}
          {invoice.notes && (
            <div className="bg-white rounded-xl border border-slate-200 p-6">
              <h2 className="font-semibold text-slate-900 mb-4">Notes</h2>
              <p className="text-slate-700">{invoice.notes}</p>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Payment Summary */}
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <h2 className="font-semibold text-slate-900 mb-4">Payment Summary</h2>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-slate-600">Total</span>
                <span className="font-medium">${invoice.total.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Paid</span>
                <span className="font-medium text-emerald-600">${invoice.amount_paid.toFixed(2)}</span>
              </div>
              <div className="flex justify-between pt-3 border-t border-slate-200">
                <span className="font-semibold">Balance Due</span>
                <span className={`font-bold text-lg ${invoice.balance_due > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                  ${invoice.balance_due.toFixed(2)}
                </span>
              </div>
            </div>
            
            {!['paid', 'void'].includes(invoice.status) && (
              <Button
                className="w-full mt-4 bg-emerald-600 hover:bg-emerald-700"
                onClick={openPaymentDialog}
              >
                <CreditCard className="w-4 h-4 mr-2" />
                Record Payment
              </Button>
            )}
          </div>

          {/* Payment History */}
          {payments.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 p-6">
              <h2 className="font-semibold text-slate-900 mb-4">Payment History</h2>
              <div className="space-y-3">
                {payments.map((payment) => (
                  <div key={payment.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                    <div>
                      <p className="font-medium text-slate-900">${payment.amount.toFixed(2)}</p>
                      <p className="text-xs text-slate-500">
                        {new Date(payment.payment_date).toLocaleDateString()} • {payment.payment_method}
                      </p>
                    </div>
                    <CheckCircle className="w-5 h-5 text-emerald-500" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Invoice Details */}
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <h2 className="font-semibold text-slate-900 mb-4">Details</h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">Invoice Date</span>
                <span>{new Date(invoice.invoice_date).toLocaleDateString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Due Date</span>
                <span className={isOverdue ? 'text-red-600 font-medium' : ''}>
                  {new Date(invoice.due_date).toLocaleDateString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Terms</span>
                <span className="capitalize">{invoice.terms.replace('_', ' ')}</span>
              </div>
              {invoice.sent_at && (
                <div className="flex justify-between">
                  <span className="text-slate-600">Sent</span>
                  <span>{new Date(invoice.sent_at).toLocaleDateString()}</span>
                </div>
              )}
              {invoice.paid_at && (
                <div className="flex justify-between">
                  <span className="text-slate-600">Paid</span>
                  <span>{new Date(invoice.paid_at).toLocaleDateString()}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Delete Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Invoice</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this invoice? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteDialog(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={actionLoading}
            >
              {actionLoading ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Trash2 className="w-4 h-4 mr-2" />
              )}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Record Payment Dialog */}
      <Dialog open={showPaymentDialog} onOpenChange={setShowPaymentDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Payment</DialogTitle>
            <DialogDescription>
              Record a payment for invoice {invoice.invoice_number}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>Amount *</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">$</span>
                <Input
                  type="number"
                  step="0.01"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  className="pl-7"
                  placeholder="0.00"
                />
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Balance due: ${invoice.balance_due.toFixed(2)}
              </p>
            </div>
            <div>
              <Label>Payment Method *</Label>
              <Select value={paymentMethod} onValueChange={(v) => setPaymentMethod(v as PaymentMethod)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PAYMENT_METHODS.map((method) => (
                    <SelectItem key={method.value} value={method.value}>
                      {method.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Payment Date</Label>
              <Input
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
              />
            </div>
            <div>
              <Label>Reference Number</Label>
              <Input
                value={paymentReference}
                onChange={(e) => setPaymentReference(e.target.value)}
                placeholder="Check number, transaction ID, etc."
              />
            </div>
            <div>
              <Label>Notes</Label>
              <Input
                value={paymentNotes}
                onChange={(e) => setPaymentNotes(e.target.value)}
                placeholder="Optional notes"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPaymentDialog(false)}>
              Cancel
            </Button>
            <Button
              className="bg-emerald-600 hover:bg-emerald-700"
              onClick={handleRecordPayment}
              disabled={actionLoading || !paymentAmount}
            >
              {actionLoading ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <CheckCircle className="w-4 h-4 mr-2" />
              )}
              Record Payment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

