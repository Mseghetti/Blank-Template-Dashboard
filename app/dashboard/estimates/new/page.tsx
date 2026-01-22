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
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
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
  Sparkles,
  Save,
  Send,
  Loader2,
  CheckCircle,
  Square,
  CheckSquare,
} from 'lucide-react';
import Link from 'next/link';

interface LoadSizePrice {
  id: string;
  load_size: string;
  price_low: number;
  price_high: number;
  description: string;
}

interface LaborModifier {
  id: string;
  name: string;
  price: number;
  description: string;
}

interface MandatoryNote {
  id: string;
  note_text: string;
}

interface LineItem {
  id: string;
  line_type: 'base_load' | 'additional_load' | 'labor' | 'custom';
  title: string;
  description: string;
  price_low: number;
  price_high: number;
  is_optional: boolean;
  sort_order: number;
}

const BASE_LOAD_DESCRIPTION = `• 2 person licensed & insured crew
• Sorting, lifting, loading
• Responsible disposal
• All dump fees
• Walk-through and cleanup`;

const ADDITIONAL_LOAD_DESCRIPTION = `• Only charged if the job exceeds the base estimate
• Will confirm onsite before adding any additional charges
• No surprise billing`;

export default function NewEstimatePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { profile } = useAuth();
  
  // Reference data
  const [loadSizes, setLoadSizes] = useState<LoadSizePrice[]>([]);
  const [laborModifiers, setLaborModifiers] = useState<LaborModifier[]>([]);
  const [mandatoryNotes, setMandatoryNotes] = useState<MandatoryNote[]>([]);
  
  // Form state
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  
  const [selectedLoadSize, setSelectedLoadSize] = useState<string>('');
  const [selectedLabor, setSelectedLabor] = useState<string[]>([]);
  const [includeContingency, setIncludeContingency] = useState(true);
  
  const [lineItems, setLineItems] = useState<LineItem[]>([]);
  
  const [itemsDescription, setItemsDescription] = useState('');
  const [specialConditions, setSpecialConditions] = useState('');
  const [scopeOfWork, setScopeOfWork] = useState('');
  
  const [discountAmount, setDiscountAmount] = useState('');
  const [discountType, setDiscountType] = useState<'fixed' | 'percentage'>('fixed');
  const [discountReason, setDiscountReason] = useState('');
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [generatingScope, setGeneratingScope] = useState(false);

  // Load reference data
  useEffect(() => {
    if (profile?.organization_id) {
      loadReferenceData();
    }
  }, [profile?.organization_id]);

  // Update line items when load size or labor changes
  useEffect(() => {
    updateLineItems();
  }, [selectedLoadSize, selectedLabor, includeContingency, loadSizes, laborModifiers]);

  const loadReferenceData = async () => {
    setLoading(true);
    try {
      // First, seed defaults if needed
      await supabase.rpc('seed_estimate_defaults', { org_id: profile?.organization_id });
      
      // Load data
      const [loadSizesRes, laborRes, notesRes] = await Promise.all([
        supabase
          .from('load_size_prices')
          .select('*')
          .eq('organization_id', profile?.organization_id)
          .eq('is_active', true)
          .order('sort_order'),
        supabase
          .from('labor_modifiers')
          .select('*')
          .eq('organization_id', profile?.organization_id)
          .eq('is_active', true)
          .order('sort_order'),
        supabase
          .from('estimate_mandatory_notes')
          .select('*')
          .eq('organization_id', profile?.organization_id)
          .eq('is_active', true)
          .order('sort_order'),
      ]);

      if (loadSizesRes.data) setLoadSizes(loadSizesRes.data);
      if (laborRes.data) setLaborModifiers(laborRes.data);
      if (notesRes.data) setMandatoryNotes(notesRes.data);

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
          setItemsDescription(job.notes || '');
        }
      }
    } catch (err) {
      console.error('Error loading reference data:', err);
    } finally {
      setLoading(false);
    }
  };

  const updateLineItems = () => {
    const items: LineItem[] = [];
    
    // Base load item
    if (selectedLoadSize) {
      const loadSize = loadSizes.find((l) => l.id === selectedLoadSize);
      if (loadSize) {
        const laborNames = selectedLabor
          .map((id) => laborModifiers.find((l) => l.id === id)?.name)
          .filter(Boolean);
        
        const laborTotal = selectedLabor.reduce((sum, id) => {
          const mod = laborModifiers.find((l) => l.id === id);
          return sum + (mod?.price || 0);
        }, 0);

        const title = laborNames.length > 0
          ? `${loadSize.load_size} + ${laborNames.join(', ')}`
          : loadSize.load_size;

        items.push({
          id: 'base-load',
          line_type: 'base_load',
          title,
          description: BASE_LOAD_DESCRIPTION,
          price_low: loadSize.price_low + laborTotal,
          price_high: loadSize.price_high + laborTotal,
          is_optional: false,
          sort_order: 1,
        });

        // Additional load / contingency item
        if (includeContingency) {
          const contingencyAmount = loadSize.price_high - loadSize.price_low;
          items.push({
            id: 'additional-load',
            line_type: 'additional_load',
            title: 'Additional Volume or Labor (If Needed)',
            description: ADDITIONAL_LOAD_DESCRIPTION,
            price_low: 0,
            price_high: contingencyAmount,
            is_optional: true,
            sort_order: 2,
          });
        }
      }
    }

    setLineItems(items);
  };

  const toggleLabor = (id: string) => {
    setSelectedLabor((prev) =>
      prev.includes(id) ? prev.filter((l) => l !== id) : [...prev, id]
    );
  };

  const generateScopeOfWork = async () => {
    if (!customerName || !itemsDescription) {
      alert('Please enter customer name and items description first.');
      return;
    }

    setGeneratingScope(true);
    
    const loadSize = loadSizes.find((l) => l.id === selectedLoadSize);
    
    // For now, generate a template scope (AI integration can be added later)
    const scope = `Remove and dispose of approximately ${loadSize?.load_size || 'estimated volume'} of items from ${customerAddress || 'customer location'}. Items include: ${itemsDescription}. ${specialConditions ? `Special conditions: ${specialConditions}.` : ''} Crew will sort, load, and responsibly dispose of all materials including donation of usable items where possible.`;
    
    setScopeOfWork(scope);
    setGeneratingScope(false);
  };

  const calculateTotals = () => {
    const subtotalLow = lineItems
      .filter((item) => !item.is_optional)
      .reduce((sum, item) => sum + item.price_low, 0);
    const subtotalHigh = lineItems.reduce((sum, item) => sum + item.price_high, 0);

    let discount = 0;
    if (discountAmount) {
      if (discountType === 'percentage') {
        discount = (subtotalHigh * parseFloat(discountAmount)) / 100;
      } else {
        discount = parseFloat(discountAmount);
      }
    }

    return {
      subtotalLow,
      subtotalHigh,
      discount,
      totalLow: Math.max(0, subtotalLow - discount),
      totalHigh: Math.max(0, subtotalHigh - discount),
    };
  };

  const handleSave = async (send: boolean = false) => {
    if (!customerName || !selectedLoadSize) {
      alert('Please enter customer name and select a load size.');
      return;
    }

    setSaving(true);
    try {
      const totals = calculateTotals();

      // Generate estimate number
      const { data: numData } = await supabase.rpc('generate_estimate_number', {
        org_id: profile?.organization_id,
      });
      const estimateNumber = numData || `EST-${Date.now()}`;

      // Create estimate
      const { data: estimate, error: estError } = await supabase
        .from('estimates')
        .insert({
          organization_id: profile?.organization_id,
          estimate_number: estimateNumber,
          customer_name: customerName,
          customer_email: customerEmail,
          customer_phone: customerPhone,
          customer_address: customerAddress,
          status: send ? 'sent' : 'draft',
          estimate_date: new Date().toISOString().split('T')[0],
          valid_until: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          low_estimate: totals.totalLow,
          high_estimate: totals.totalHigh,
          subtotal_low: totals.subtotalLow,
          subtotal_high: totals.subtotalHigh,
          discount_amount: totals.discount || null,
          discount_type: discountAmount ? discountType : null,
          discount_reason: discountReason || null,
          total_low: totals.totalLow,
          total_high: totals.totalHigh,
          scope_of_work: scopeOfWork,
          items_description: itemsDescription,
          special_conditions: specialConditions,
          sent_at: send ? new Date().toISOString() : null,
          created_by: profile?.id,
          job_id: searchParams.get('job') || null,
        })
        .select()
        .single();

      if (estError) throw estError;

      // Create line items
      if (estimate) {
        const lineItemsToInsert = lineItems.map((item, index) => ({
          estimate_id: estimate.id,
          line_type: item.line_type,
          title: item.title,
          description: item.description,
          price_low: item.price_low,
          price_high: item.price_high,
          is_optional: item.is_optional,
          sort_order: index + 1,
        }));

        await supabase.from('estimate_line_items').insert(lineItemsToInsert);
      }

      router.push(`/dashboard/estimates/${estimate?.id}`);
    } catch (err) {
      console.error('Error saving estimate:', err);
      alert('Error saving estimate. Please try again.');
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
          <Link href="/dashboard/estimates">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">New Estimate</h1>
            <p className="text-sm text-slate-500">Create a new customer estimate</p>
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

      {/* Line Items */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h2 className="font-semibold text-slate-900 mb-4">Line Items</h2>

        {/* Base Load Selection */}
        <div className="mb-6">
          <Label className="text-base font-medium">Base Load Estimate *</Label>
          <p className="text-sm text-slate-500 mb-3">Select the estimated load size</p>
          
          <Select value={selectedLoadSize} onValueChange={setSelectedLoadSize}>
            <SelectTrigger className="w-full md:w-96">
              <SelectValue placeholder="Select load size..." />
            </SelectTrigger>
            <SelectContent>
              {loadSizes.map((size) => (
                <SelectItem key={size.id} value={size.id}>
                  <div className="flex justify-between items-center w-full">
                    <span>{size.load_size}</span>
                    <span className="text-slate-500 ml-4">
                      ${size.price_low} - ${size.price_high}
                    </span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          {selectedLoadSize && (
            <p className="text-sm text-slate-500 mt-2">
              {loadSizes.find((l) => l.id === selectedLoadSize)?.description}
            </p>
          )}
        </div>

        {/* Labor Modifiers */}
        <div className="mb-6">
          <Label className="text-base font-medium">Additional Labor</Label>
          <p className="text-sm text-slate-500 mb-3">Select any applicable labor modifiers</p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {laborModifiers.map((modifier) => (
              <button
                key={modifier.id}
                onClick={() => toggleLabor(modifier.id)}
                className={`flex items-center gap-3 p-3 rounded-lg border text-left transition-colors ${
                  selectedLabor.includes(modifier.id)
                    ? 'border-emerald-500 bg-emerald-50'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                {selectedLabor.includes(modifier.id) ? (
                  <CheckSquare className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                ) : (
                  <Square className="w-5 h-5 text-slate-300 flex-shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-slate-900 text-sm">{modifier.name}</p>
                  <p className="text-xs text-slate-500 truncate">{modifier.description}</p>
                </div>
                <span className="text-sm font-medium text-emerald-600">+${modifier.price}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Contingency Toggle */}
        <div className="mb-6 p-4 bg-slate-50 rounded-lg">
          <label className="flex items-start gap-3 cursor-pointer">
            <Checkbox
              checked={includeContingency}
              onCheckedChange={(checked) => setIncludeContingency(checked as boolean)}
              className="mt-0.5"
            />
            <div>
              <p className="font-medium text-slate-900">Include contingency line item</p>
              <p className="text-sm text-slate-500">
                Adds "Additional Volume or Labor (If Needed)" for jobs that may exceed estimate
              </p>
            </div>
          </label>
        </div>

        {/* Line Items Preview */}
        {lineItems.length > 0 && (
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <div className="bg-slate-50 px-4 py-2 border-b border-slate-200">
              <p className="text-sm font-medium text-slate-700">Line Items Preview</p>
            </div>
            <div className="divide-y divide-slate-100">
              {lineItems.map((item) => (
                <div key={item.id} className="p-4">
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
                        ? `$${item.price_high}`
                        : `$${item.price_low} - $${item.price_high}`}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Scope of Work */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h2 className="font-semibold text-slate-900 mb-4">Scope of Work</h2>
        
        <div className="space-y-4">
          <div>
            <Label>Items to Remove *</Label>
            <Textarea
              value={itemsDescription}
              onChange={(e) => setItemsDescription(e.target.value)}
              placeholder="List all items to be removed: sofa, mattress, boxes, etc."
              rows={3}
            />
          </div>
          
          <div>
            <Label>Special Conditions</Label>
            <Textarea
              value={specialConditions}
              onChange={(e) => setSpecialConditions(e.target.value)}
              placeholder="Stairs, narrow access, heavy items, etc."
              rows={2}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <Label>Generated Scope of Work</Label>
              <Button
                variant="outline"
                size="sm"
                onClick={generateScopeOfWork}
                disabled={generatingScope}
              >
                {generatingScope ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4 mr-2" />
                )}
                Generate with AI
              </Button>
            </div>
            <Textarea
              value={scopeOfWork}
              onChange={(e) => setScopeOfWork(e.target.value)}
              placeholder="Scope of work will be generated here..."
              rows={4}
            />
          </div>
        </div>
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

      {/* Mandatory Notes */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h2 className="font-semibold text-slate-900 mb-4">Notes (Included on All Estimates)</h2>
        
        <ul className="space-y-2">
          {mandatoryNotes.map((note) => (
            <li key={note.id} className="flex items-start gap-2 text-sm text-slate-600">
              <CheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
              {note.note_text}
            </li>
          ))}
        </ul>
      </div>

      {/* Summary & Actions */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 p-4 z-50">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div>
            <p className="text-sm text-slate-500">Estimate Range</p>
            <p className="text-2xl font-bold text-slate-900">
              ${totals.totalLow.toFixed(0)} - ${totals.totalHigh.toFixed(0)}
            </p>
            {totals.discount > 0 && (
              <p className="text-sm text-emerald-600">-${totals.discount.toFixed(0)} discount</p>
            )}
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

