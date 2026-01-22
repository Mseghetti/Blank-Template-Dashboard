'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { PageHeader } from '@/components/ops';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Save,
  Send,
  Loader2,
} from 'lucide-react';
import Link from 'next/link';

interface LoadSizePrice {
  id: string;
  load_size: string;
  price_low: number;
  price_high: number;
}

interface LineItem {
  id: string;
  title: string;
  description: string;
  quantity: number;
  unit_price: number;
  total: number;
}

type PaymentTerms = 'due_on_receipt' | 'net_7' | 'net_15' | 'net_30';

const PAYMENT_TERMS: { value: PaymentTerms; label: string; days: number }[] = [
  { value: 'due_on_receipt', label: 'Due on Receipt', days: 0 },
  { value: 'net_7', label: 'Net 7', days: 7 },
  { value: 'net_15', label: 'Net 15', days: 15 },
  { value: 'net_30', label: 'Net 30', days: 30 },
];

export default function NewInvoicePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { profile } = useAuth();
  
  const [loadSizes, setLoadSizes] = useState<LoadSizePrice[]>([]);
  
  // Form state
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split('T')[0]);
  const [paymentTerms, setPaymentTerms] = useState<PaymentTerms>('due_on_receipt');
  const [dueDate, setDueDate] = useState(new Date().toISOString().split('T')[0]);
  
  const [lineItems, setLineItems] = useState<LineItem[]>([
    { id: '1', title: '', description: '', quantity: 1, unit_price: 0, total: 0 },
  ]);
  
  const [discountAmount, setDiscountAmount] = useState('');
  const [discountType, setDiscountType] = useState<'fixed' | 'percentage'>('fixed');
  const [discountReason, setDiscountReason] = useState('');
  
  const [notes, setNotes] = useState('');
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile?.organization_id) {
      loadReferenceData();
    }
  }, [profile?.organization_id]);

  // Update due date when invoice date or terms change
  useEffect(() => {
    const term = PAYMENT_TERMS.find((t) => t.value === paymentTerms);
    if (term) {
      const date = new Date(invoiceDate);
      date.setDate(date.getDate() + term.days);
      setDueDate(date.toISOString().split('T')[0]);
    }
  }, [invoiceDate, paymentTerms]);

  const loadReferenceData = async () => {
    setLoading(true);
    try {
      const { data: loadSizesData } = await supabase
        .from('load_size_prices')
        .select('*')
        .eq('organization_id', profile?.organization_id)
        .eq('is_active', true)
        .order('sort_order');

      if (loadSizesData) setLoadSizes(loadSizesData);

      // Check if coming from a job/call
      const jobId = searchParams.get('job');
      if (jobId) {
        const { data: job } = await supabase
          .from('calls')
          .select('*')
          .eq('id', jobId)
          .single();
        
        if (job) {
          setCustomerName(job.customer_name || '');
          setCustomerPhone(job.phone || '');
          setCustomerAddress(job.address || '');
        }
      }
    } catch (err) {
      console.error('Error loading reference data:', err);
    } finally {
      setLoading(false);
    }
  };

  const updateLineItem = (id: string, field: keyof LineItem, value: string | number) => {
    setLineItems((items) =>
      items.map((item) => {
        if (item.id !== id) return item;
        
        const updated = { ...item, [field]: value };
        if (field === 'quantity' || field === 'unit_price') {
          updated.total = updated.quantity * updated.unit_price;
        }
        return updated;
      })
    );
  };

  const addLineItem = () => {
    setLineItems((items) => [
      ...items,
      { id: Date.now().toString(), title: '', description: '', quantity: 1, unit_price: 0, total: 0 },
    ]);
  };

  const removeLineItem = (id: string) => {
    if (lineItems.length <= 1) return;
    setLineItems((items) => items.filter((item) => item.id !== id));
  };

  const selectFromPriceList = (lineItemId: string, loadSizeId: string) => {
    const loadSize = loadSizes.find((l) => l.id === loadSizeId);
    if (!loadSize) return;
    
    updateLineItem(lineItemId, 'title', loadSize.load_size);
    updateLineItem(lineItemId, 'unit_price', loadSize.price_high);
  };

  const calculateTotals = () => {
    const subtotal = lineItems.reduce((sum, item) => sum + item.total, 0);

    let discount = 0;
    if (discountAmount) {
      if (discountType === 'percentage') {
        discount = (subtotal * parseFloat(discountAmount)) / 100;
      } else {
        discount = parseFloat(discountAmount);
      }
    }

    const total = Math.max(0, subtotal - discount);

    return { subtotal, discount, total };
  };

  const handleSave = async (send: boolean = false) => {
    if (!customerName || lineItems.every((item) => !item.title)) {
      alert('Please enter customer name and at least one line item.');
      return;
    }

    setSaving(true);
    try {
      const totals = calculateTotals();

      // Generate invoice number
      const { data: numData } = await supabase.rpc('generate_invoice_number', {
        org_id: profile?.organization_id,
      });
      const invoiceNumber = numData || `INV-${Date.now()}`;

      // Create invoice
      const { data: invoice, error: invError } = await supabase
        .from('invoices')
        .insert({
          organization_id: profile?.organization_id,
          invoice_number: invoiceNumber,
          customer_name: customerName,
          customer_email: customerEmail,
          customer_phone: customerPhone,
          customer_address: customerAddress,
          status: send ? 'sent' : 'draft',
          invoice_date: invoiceDate,
          due_date: dueDate,
          terms: paymentTerms,
          subtotal: totals.subtotal,
          discount_amount: totals.discount || null,
          discount_type: discountAmount ? discountType : null,
          discount_reason: discountReason || null,
          total: totals.total,
          balance_due: totals.total,
          notes: notes || null,
          sent_at: send ? new Date().toISOString() : null,
          created_by: profile?.id,
          job_id: searchParams.get('job') || null,
        })
        .select()
        .single();

      if (invError) throw invError;

      // Create line items
      if (invoice) {
        const lineItemsToInsert = lineItems
          .filter((item) => item.title)
          .map((item, index) => ({
            invoice_id: invoice.id,
            title: item.title,
            description: item.description,
            quantity: item.quantity,
            unit_price: item.unit_price,
            total: item.total,
            sort_order: index + 1,
          }));

        await supabase.from('invoice_line_items').insert(lineItemsToInsert);
      }

      router.push(`/dashboard/invoices/${invoice?.id}`);
    } catch (err) {
      console.error('Error saving invoice:', err);
      alert('Error saving invoice. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const totals = calculateTotals();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-32">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/dashboard/invoices">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">New Invoice</h1>
            <p className="text-sm text-slate-500">Create a new customer invoice</p>
          </div>
        </div>
      </div>

      {/* Customer Info */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h2 className="font-semibold text-slate-900 mb-4">Customer Information</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label>Customer Name *</Label>
            <Input
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="John Smith"
            />
          </div>
          <div>
            <Label>Phone</Label>
            <Input
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="(555) 123-4567"
            />
          </div>
          <div>
            <Label>Email</Label>
            <Input
              type="email"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              placeholder="john@email.com"
            />
          </div>
          <div>
            <Label>Address</Label>
            <Input
              value={customerAddress}
              onChange={(e) => setCustomerAddress(e.target.value)}
              placeholder="123 Oak St, Boston, MA"
            />
          </div>
        </div>
      </div>

      {/* Invoice Details */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h2 className="font-semibold text-slate-900 mb-4">Invoice Details</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <Label>Invoice Date</Label>
            <Input
              type="date"
              value={invoiceDate}
              onChange={(e) => setInvoiceDate(e.target.value)}
            />
          </div>
          <div>
            <Label>Payment Terms</Label>
            <Select value={paymentTerms} onValueChange={(v) => setPaymentTerms(v as PaymentTerms)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAYMENT_TERMS.map((term) => (
                  <SelectItem key={term.value} value={term.value}>
                    {term.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Due Date</Label>
            <Input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Line Items */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h2 className="font-semibold text-slate-900 mb-4">Line Items</h2>
        
        <div className="space-y-4">
          {lineItems.map((item, index) => (
            <div key={item.id} className="p-4 bg-slate-50 rounded-lg">
              <div className="grid grid-cols-12 gap-4">
                <div className="col-span-12 md:col-span-5">
                  <Label>Title *</Label>
                  <div className="flex gap-2">
                    <Input
                      value={item.title}
                      onChange={(e) => updateLineItem(item.id, 'title', e.target.value)}
                      placeholder="Service description"
                      className="flex-1"
                    />
                    <Select onValueChange={(v) => selectFromPriceList(item.id, v)}>
                      <SelectTrigger className="w-40">
                        <SelectValue placeholder="From list" />
                      </SelectTrigger>
                      <SelectContent>
                        {loadSizes.map((size) => (
                          <SelectItem key={size.id} value={size.id}>
                            {size.load_size}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="col-span-4 md:col-span-2">
                  <Label>Qty</Label>
                  <Input
                    type="number"
                    min="1"
                    value={item.quantity}
                    onChange={(e) => updateLineItem(item.id, 'quantity', parseFloat(e.target.value) || 1)}
                  />
                </div>
                <div className="col-span-4 md:col-span-2">
                  <Label>Unit Price</Label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={item.unit_price}
                    onChange={(e) => updateLineItem(item.id, 'unit_price', parseFloat(e.target.value) || 0)}
                  />
                </div>
                <div className="col-span-3 md:col-span-2">
                  <Label>Total</Label>
                  <p className="h-10 flex items-center font-semibold text-slate-900">
                    ${item.total.toFixed(2)}
                  </p>
                </div>
                <div className="col-span-1 flex items-end">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeLineItem(item.id)}
                    disabled={lineItems.length <= 1}
                    className="text-red-500 hover:text-red-700"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
                <div className="col-span-12">
                  <Label>Description</Label>
                  <Input
                    value={item.description}
                    onChange={(e) => updateLineItem(item.id, 'description', e.target.value)}
                    placeholder="Optional description"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        <Button variant="outline" onClick={addLineItem} className="mt-4">
          <Plus className="w-4 h-4 mr-2" />
          Add Line Item
        </Button>
      </div>

      {/* Discount */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h2 className="font-semibold text-slate-900 mb-4">Discount</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <Label>Discount Amount</Label>
            <div className="flex gap-2">
              <Input
                type="number"
                value={discountAmount}
                onChange={(e) => setDiscountAmount(e.target.value)}
                placeholder="0"
              />
              <Select value={discountType} onValueChange={(v) => setDiscountType(v as 'fixed' | 'percentage')}>
                <SelectTrigger className="w-24">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="fixed">$</SelectItem>
                  <SelectItem value="percentage">%</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="md:col-span-2">
            <Label>Discount Reason {discountAmount && '*'}</Label>
            <Input
              value={discountReason}
              onChange={(e) => setDiscountReason(e.target.value)}
              placeholder="Reason for discount (required if discount applied)"
            />
          </div>
        </div>
      </div>

      {/* Notes */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h2 className="font-semibold text-slate-900 mb-4">Notes</h2>
        <Textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Notes visible to customer..."
          rows={3}
        />
      </div>

      {/* Summary & Actions */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 p-4 z-50">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div>
            <div className="space-y-1">
              <div className="flex items-center gap-4 text-sm">
                <span className="text-slate-500">Subtotal:</span>
                <span className="text-slate-900">${totals.subtotal.toFixed(2)}</span>
              </div>
              {totals.discount > 0 && (
                <div className="flex items-center gap-4 text-sm">
                  <span className="text-slate-500">Discount:</span>
                  <span className="text-emerald-600">-${totals.discount.toFixed(2)}</span>
                </div>
              )}
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-1">
              ${totals.total.toFixed(2)}
            </p>
          </div>
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => handleSave(false)}
              disabled={saving}
            >
              {saving ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Save className="w-4 h-4 mr-2" />
              )}
              Save Draft
            </Button>
            <Button
              className="bg-emerald-600 hover:bg-emerald-700"
              onClick={() => handleSave(true)}
              disabled={saving}
            >
              {saving ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Send className="w-4 h-4 mr-2" />
              )}
              Save & Send
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

