'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { PageHeader } from '@/components/ops';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import Link from 'next/link';
import {
  ArrowLeft,
  Send,
  FileText,
  CheckCircle,
  XCircle,
  Clock,
  Edit,
  Trash2,
  FileCheck,
  Loader2,
  Phone,
  Mail,
  MapPin,
  AlertCircle,
  Copy,
  Receipt,
} from 'lucide-react';

type EstimateStatus = 'draft' | 'sent' | 'accepted' | 'declined' | 'expired' | 'converted';

interface Estimate {
  id: string;
  estimate_number: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  customer_address: string;
  status: EstimateStatus;
  estimate_date: string;
  valid_until: string;
  low_estimate: number;
  high_estimate: number;
  subtotal_low: number;
  subtotal_high: number;
  discount_amount: number;
  discount_type: string;
  discount_reason: string;
  total_low: number;
  total_high: number;
  scope_of_work: string;
  items_description: string;
  special_conditions: string;
  internal_notes: string;
  sent_at: string;
  accepted_at: string;
  created_at: string;
}

interface LineItem {
  id: string;
  line_type: string;
  title: string;
  description: string;
  price_low: number;
  price_high: number;
  is_optional: boolean;
  sort_order: number;
}

interface MandatoryNote {
  id: string;
  note_text: string;
}

const STATUS_CONFIG: Record<EstimateStatus, { label: string; color: string; icon: typeof Clock }> = {
  draft: { label: 'Draft', color: 'bg-slate-100 text-slate-700', icon: FileText },
  sent: { label: 'Sent', color: 'bg-amber-100 text-amber-700', icon: Send },
  accepted: { label: 'Accepted', color: 'bg-emerald-100 text-emerald-700', icon: CheckCircle },
  declined: { label: 'Declined', color: 'bg-red-100 text-red-700', icon: XCircle },
  expired: { label: 'Expired', color: 'bg-slate-100 text-slate-500', icon: AlertCircle },
  converted: { label: 'Invoiced', color: 'bg-blue-100 text-blue-700', icon: FileCheck },
};

export default function EstimateDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { profile } = useAuth();
  
  const [estimate, setEstimate] = useState<Estimate | null>(null);
  const [lineItems, setLineItems] = useState<LineItem[]>([]);
  const [mandatoryNotes, setMandatoryNotes] = useState<MandatoryNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showConvertDialog, setShowConvertDialog] = useState(false);

  useEffect(() => {
    if (params.id && profile?.organization_id) {
      loadEstimate();
    }
  }, [params.id, profile?.organization_id]);

  const loadEstimate = async () => {
    setLoading(true);
    try {
      const [estRes, itemsRes, notesRes] = await Promise.all([
        supabase
          .from('estimates')
          .select('*')
          .eq('id', params.id)
          .single(),
        supabase
          .from('estimate_line_items')
          .select('*')
          .eq('estimate_id', params.id)
          .order('sort_order'),
        supabase
          .from('estimate_mandatory_notes')
          .select('*')
          .eq('organization_id', profile?.organization_id)
          .eq('is_active', true)
          .order('sort_order'),
      ]);

      if (estRes.data) setEstimate(estRes.data);
      if (itemsRes.data) setLineItems(itemsRes.data);
      if (notesRes.data) setMandatoryNotes(notesRes.data);
    } catch (err) {
      console.error('Error loading estimate:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async () => {
    if (!estimate) return;
    setActionLoading(true);
    try {
      await supabase
        .from('estimates')
        .update({
          status: 'sent',
          sent_at: new Date().toISOString(),
        })
        .eq('id', estimate.id);
      
      loadEstimate();
    } catch (err) {
      console.error('Error sending estimate:', err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleStatusUpdate = async (status: EstimateStatus) => {
    if (!estimate) return;
    setActionLoading(true);
    try {
      const updates: Record<string, unknown> = { status };
      if (status === 'accepted') updates.accepted_at = new Date().toISOString();
      
      await supabase.from('estimates').update(updates).eq('id', estimate.id);
      loadEstimate();
    } catch (err) {
      console.error('Error updating status:', err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!estimate) return;
    setActionLoading(true);
    try {
      await supabase.from('estimates').delete().eq('id', estimate.id);
      router.push('/dashboard/estimates');
    } catch (err) {
      console.error('Error deleting estimate:', err);
      setActionLoading(false);
    }
  };

  const handleConvertToInvoice = async () => {
    if (!estimate) return;
    setActionLoading(true);
    try {
      // Generate invoice number
      const { data: numData } = await supabase.rpc('generate_invoice_number', {
        org_id: profile?.organization_id,
      });
      const invoiceNumber = numData || `INV-${Date.now()}`;

      // Calculate total from line items (using high estimate as actual)
      const subtotal = lineItems.reduce((sum, item) => sum + item.price_high, 0);
      const discount = estimate.discount_amount || 0;
      const total = Math.max(0, subtotal - discount);

      // Create invoice
      const { data: invoice, error: invError } = await supabase
        .from('invoices')
        .insert({
          organization_id: profile?.organization_id,
          invoice_number: invoiceNumber,
          estimate_id: estimate.id,
          job_id: null, // Can be linked later
          customer_name: estimate.customer_name,
          customer_email: estimate.customer_email,
          customer_phone: estimate.customer_phone,
          customer_address: estimate.customer_address,
          status: 'draft',
          invoice_date: new Date().toISOString().split('T')[0],
          due_date: new Date().toISOString().split('T')[0],
          terms: 'due_on_receipt',
          subtotal,
          discount_amount: discount,
          discount_type: estimate.discount_type,
          discount_reason: estimate.discount_reason,
          total,
          balance_due: total,
          created_by: profile?.id,
        })
        .select()
        .single();

      if (invError) throw invError;

      // Create invoice line items from estimate line items
      if (invoice) {
        const invoiceItems = lineItems
          .filter((item) => !item.is_optional || item.price_high > 0)
          .map((item, index) => ({
            invoice_id: invoice.id,
            title: item.title,
            description: item.description,
            quantity: 1,
            unit_price: item.price_high,
            total: item.price_high,
            sort_order: index + 1,
          }));

        await supabase.from('invoice_line_items').insert(invoiceItems);

        // Update estimate status
        await supabase
          .from('estimates')
          .update({ status: 'converted' })
          .eq('id', estimate.id);

        router.push(`/dashboard/invoices/${invoice.id}`);
      }
    } catch (err) {
      console.error('Error converting to invoice:', err);
      alert('Error converting to invoice. Please try again.');
    } finally {
      setActionLoading(false);
      setShowConvertDialog(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!estimate) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="w-12 h-12 text-slate-300 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-slate-900 mb-2">Estimate not found</h2>
        <Link href="/dashboard/estimates">
          <Button variant="outline">Back to Estimates</Button>
        </Link>
      </div>
    );
  }

  const statusConfig = STATUS_CONFIG[estimate.status];
  const StatusIcon = statusConfig.icon;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/dashboard/estimates">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-slate-900">{estimate.estimate_number}</h1>
              <Badge className={statusConfig.color}>
                <StatusIcon className="w-3 h-3 mr-1" />
                {statusConfig.label}
              </Badge>
            </div>
            <p className="text-sm text-slate-500">
              Created {new Date(estimate.created_at).toLocaleDateString()}
            </p>
          </div>
        </div>
        
        <div className="flex gap-2 flex-wrap">
          {estimate.status === 'draft' && (
            <Button
              variant="outline"
              onClick={handleSend}
              disabled={actionLoading}
            >
              <Send className="w-4 h-4 mr-2" />
              Send to Customer
            </Button>
          )}
          {estimate.status === 'sent' && (
            <>
              <Button
                variant="outline"
                onClick={() => handleStatusUpdate('accepted')}
                disabled={actionLoading}
                className="text-emerald-600 border-emerald-200 hover:bg-emerald-50"
              >
                <CheckCircle className="w-4 h-4 mr-2" />
                Mark Accepted
              </Button>
              <Button
                variant="outline"
                onClick={() => handleStatusUpdate('declined')}
                disabled={actionLoading}
                className="text-red-600 border-red-200 hover:bg-red-50"
              >
                <XCircle className="w-4 h-4 mr-2" />
                Mark Declined
              </Button>
            </>
          )}
          {(estimate.status === 'accepted' || estimate.status === 'sent') && (
            <Button
              className="bg-emerald-600 hover:bg-emerald-700"
              onClick={() => setShowConvertDialog(true)}
              disabled={actionLoading}
            >
              <Receipt className="w-4 h-4 mr-2" />
              Convert to Invoice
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

      {/* Customer Info */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h2 className="font-semibold text-slate-900 mb-4">Customer</h2>
        <div className="space-y-2">
          <p className="text-lg font-medium text-slate-900">{estimate.customer_name}</p>
          {estimate.customer_phone && (
            <p className="flex items-center gap-2 text-slate-600">
              <Phone className="w-4 h-4" />
              {estimate.customer_phone}
            </p>
          )}
          {estimate.customer_email && (
            <p className="flex items-center gap-2 text-slate-600">
              <Mail className="w-4 h-4" />
              {estimate.customer_email}
            </p>
          )}
          {estimate.customer_address && (
            <p className="flex items-center gap-2 text-slate-600">
              <MapPin className="w-4 h-4" />
              {estimate.customer_address}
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
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-slate-900">{item.title}</p>
                    {item.is_optional && (
                      <Badge variant="outline" className="text-xs">Optional</Badge>
                    )}
                  </div>
                  <p className="text-sm text-slate-500 whitespace-pre-line mt-1">
                    {item.description}
                  </p>
                </div>
                <p className="font-semibold text-slate-900 ml-4">
                  {item.price_low === item.price_high
                    ? `$${item.price_high.toFixed(0)}`
                    : `$${item.price_low.toFixed(0)} - $${item.price_high.toFixed(0)}`}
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
                <span className="text-slate-900">
                  ${estimate.subtotal_low.toFixed(0)} - ${estimate.subtotal_high.toFixed(0)}
                </span>
              </div>
              {estimate.discount_amount > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Discount</span>
                  <span className="text-emerald-600">-${estimate.discount_amount.toFixed(0)}</span>
                </div>
              )}
              <div className="flex justify-between font-semibold text-lg pt-2 border-t border-slate-200">
                <span>Total</span>
                <span>${estimate.total_low.toFixed(0)} - ${estimate.total_high.toFixed(0)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Scope of Work */}
      {estimate.scope_of_work && (
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="font-semibold text-slate-900 mb-4">Scope of Work</h2>
          <p className="text-slate-700 whitespace-pre-line">{estimate.scope_of_work}</p>
        </div>
      )}

      {/* Mandatory Notes */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h2 className="font-semibold text-slate-900 mb-4">Terms & Conditions</h2>
        <ul className="space-y-2">
          {mandatoryNotes.map((note) => (
            <li key={note.id} className="flex items-start gap-2 text-sm text-slate-600">
              <CheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
              {note.note_text}
            </li>
          ))}
        </ul>
      </div>

      {/* Delete Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Estimate</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this estimate? This action cannot be undone.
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

      {/* Convert to Invoice Dialog */}
      <Dialog open={showConvertDialog} onOpenChange={setShowConvertDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Convert to Invoice</DialogTitle>
            <DialogDescription>
              This will create a new invoice from this estimate using the high-end pricing. 
              The estimate will be marked as "Invoiced".
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="bg-slate-50 rounded-lg p-4">
              <div className="flex justify-between items-center">
                <span className="text-slate-600">Invoice Amount</span>
                <span className="text-xl font-bold text-slate-900">
                  ${(estimate.subtotal_high - (estimate.discount_amount || 0)).toFixed(2)}
                </span>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConvertDialog(false)}>
              Cancel
            </Button>
            <Button
              className="bg-emerald-600 hover:bg-emerald-700"
              onClick={handleConvertToInvoice}
              disabled={actionLoading}
            >
              {actionLoading ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Receipt className="w-4 h-4 mr-2" />
              )}
              Create Invoice
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

