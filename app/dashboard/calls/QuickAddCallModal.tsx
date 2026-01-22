'use client';

import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
import { Badge } from '@/components/ui/badge';
import { 
  Phone, 
  User, 
  Calendar,
  Loader2,
  Plus,
  X
} from 'lucide-react';
import { addDays, format } from 'date-fns';

interface TeamMember {
  id: string;
  full_name: string | null;
  email: string;
}

interface QuickAddCallModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  teamMembers: TeamMember[];
  onSuccess: () => void;
}

const CALL_TYPES = [
  'Phone Call',
  'Booking Request',
  'Text',
  'Email',
  'Referral',
];

const LEAD_STATUSES = [
  { value: '', label: 'Not Set' },
  { value: 'Qualified', label: 'Qualified' },
  { value: 'Unqualified', label: 'Unqualified' },
  { value: 'Pre Appointment Call', label: 'Pre Appointment Call' },
  { value: 'Spam', label: 'Spam' },
  { value: 'Cancel', label: 'Cancel' },
  { value: 'Other', label: 'Other' },
];

const BOOKING_STATUSES = [
  { value: '', label: 'Not Set' },
  { value: 'Yes', label: 'Yes - Booked' },
  { value: 'No', label: 'No - Not Booked' },
  { value: 'Follow Up 1', label: 'Follow Up 1' },
  { value: 'Follow Up 2', label: 'Follow Up 2' },
  { value: 'Follow Up 3', label: 'Follow Up 3' },
  { value: 'Follow Up 4', label: 'Follow Up 4' },
];

const NO_BOOKING_REASONS = [
  'Price',
  'Not available',
  'Went to competitor',
  'No Reason',
];

const QUICK_FOLLOWUP_OPTIONS = [
  { label: 'Today', days: 0 },
  { label: 'Tomorrow', days: 1 },
  { label: '3 Days', days: 3 },
  { label: 'Next Week', days: 7 },
];

export default function QuickAddCallModal({
  open,
  onOpenChange,
  teamMembers,
  onSuccess,
}: QuickAddCallModalProps) {
  const { profile } = useAuth();
  const phoneInputRef = useRef<HTMLInputElement>(null);
  
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    phone: '',
    caller_name: '',
    call_date: new Date().toISOString().split('T')[0], // Default to today
    call_type: 'Phone Call',
    assigned_to: '',
    lead_status: '', // No default - dispatcher sets this explicitly
    booking_status: '',
    no_booking_reason: '',
    outcome: '',
    notes: '',
    followup_at: '',
    tags: [] as string[],
  });
  const [tagInput, setTagInput] = useState('');
  const [matchedCustomer, setMatchedCustomer] = useState<{
    id: string;
    name: string;
  } | null>(null);

  // Focus phone input when modal opens
  useEffect(() => {
    if (open) {
      setTimeout(() => phoneInputRef.current?.focus(), 100);
    } else {
      // Reset form when closing
      setFormData({
        phone: '',
        caller_name: '',
        call_date: new Date().toISOString().split('T')[0], // Reset to today
        call_type: 'Phone Call',
        assigned_to: profile?.id || '',
        lead_status: '', // No default - dispatcher sets this explicitly
        booking_status: '',
        no_booking_reason: '',
        outcome: '',
        notes: '',
        followup_at: '',
        tags: [],
      });
      setMatchedCustomer(null);
      setTagInput('');
    }
  }, [open, profile?.id]);

  // Try to match customer when phone changes
  useEffect(() => {
    const searchCustomer = async () => {
      if (!profile?.organization_id || formData.phone.length < 7) {
        setMatchedCustomer(null);
        return;
      }

      const digits = formData.phone.replace(/\D/g, '').slice(-10);
      if (digits.length < 7) return;

      const { data } = await supabase
        .from('customers')
        .select('id, first_name, last_name')
        .eq('organization_id', profile.organization_id)
        .ilike('phone', `%${digits.slice(-7)}%`)
        .limit(1)
        .single();

      if (data) {
        setMatchedCustomer({
          id: data.id,
          name: `${data.first_name || ''} ${data.last_name || ''}`.trim() || 'Unknown',
        });
        // Auto-fill name if empty
        if (!formData.caller_name && data.first_name) {
          setFormData(prev => ({
            ...prev,
            caller_name: `${data.first_name || ''} ${data.last_name || ''}`.trim(),
          }));
        }
      } else {
        setMatchedCustomer(null);
      }
    };

    const debounce = setTimeout(searchCustomer, 300);
    return () => clearTimeout(debounce);
  }, [formData.phone, formData.caller_name, profile?.organization_id]);

  const handleQuickFollowup = (days: number) => {
    const date = addDays(new Date(), days);
    // Set to 9 AM by default
    date.setHours(9, 0, 0, 0);
    setFormData(prev => ({
      ...prev,
      followup_at: date.toISOString().slice(0, 16), // datetime-local format
    }));
  };

  const handleAddTag = () => {
    if (tagInput.trim() && !formData.tags.includes(tagInput.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, tagInput.trim()],
      }));
      setTagInput('');
    }
  };

  const handleRemoveTag = (tag: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(t => t !== tag),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile?.organization_id) return;

    setSaving(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await fetch('/api/calls', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`,
        },
        body: JSON.stringify({
          ...formData,
          source: 'Manual', // Default source, not shown in UI
          timestamp: formData.call_date ? `${formData.call_date}T${new Date().toTimeString().slice(0, 5)}:00` : new Date().toISOString(),
          assigned_to: formData.assigned_to || null,
          followup_at: formData.followup_at || null,
          customer_id: matchedCustomer?.id || null,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to create call');
      }

      onSuccess();
    } catch (error) {
      console.error('Error creating call:', error);
      alert(error instanceof Error ? error.message : 'Failed to create call');
    } finally {
      setSaving(false);
    }
  };

  // Handle keyboard shortcuts
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      handleSubmit(e as unknown as React.FormEvent);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent 
        className="max-w-lg max-h-[85vh] flex flex-col top-[5vh] translate-y-0 sm:top-[5vh] sm:translate-y-0" 
        onKeyDown={handleKeyDown}
      >
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <Phone className="h-5 w-5 text-green-600" />
            Log New Call
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 overflow-y-auto flex-1 pr-1 -mr-1">
          {/* Phone */}
          <div className="space-y-2">
            <Label htmlFor="phone">Phone Number</Label>
            <Input
              ref={phoneInputRef}
              id="phone"
              type="tel"
              placeholder="(410) 555-1234"
              value={formData.phone}
              onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
              className="text-lg"
            />
            {matchedCustomer && (
              <div className="flex items-center gap-2 text-sm text-green-600">
                <User className="h-4 w-4" />
                Matched: {matchedCustomer.name}
              </div>
            )}
          </div>

          {/* Caller Name */}
          <div className="space-y-2">
            <Label htmlFor="caller_name">Caller Name</Label>
            <Input
              id="caller_name"
              placeholder="John Smith"
              value={formData.caller_name}
              onChange={(e) => setFormData(prev => ({ ...prev, caller_name: e.target.value }))}
            />
          </div>

          {/* Call Date */}
          <div className="space-y-2">
            <Label htmlFor="call_date">Date</Label>
            <Input
              id="call_date"
              type="date"
              value={formData.call_date}
              onChange={(e) => setFormData(prev => ({ ...prev, call_date: e.target.value }))}
            />
          </div>

          {/* Call Type */}
          <div className="space-y-2">
            <Label>Call Type</Label>
            <Select
              value={formData.call_type}
              onValueChange={(v) => setFormData(prev => ({ ...prev, call_type: v }))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CALL_TYPES.map(type => (
                  <SelectItem key={type} value={type}>{type}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Assigned To */}
          <div className="space-y-2">
            <Label>Assigned To</Label>
            <Select
              value={formData.assigned_to || '__unassigned__'}
              onValueChange={(v) => setFormData(prev => ({ ...prev, assigned_to: v === '__unassigned__' ? '' : v }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select team member" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__unassigned__">Unassigned</SelectItem>
                {teamMembers.map(member => (
                  <SelectItem key={member.id} value={member.id}>
                    {member.full_name || member.email}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Lead Status and Booking Status - Side by Side */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Lead Status</Label>
              <Select
                value={formData.lead_status || '__none__'}
                onValueChange={(v) => setFormData(prev => ({ ...prev, lead_status: v === '__none__' ? '' : v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select lead status..." />
                </SelectTrigger>
                <SelectContent>
                  {LEAD_STATUSES.map(status => (
                    <SelectItem 
                      key={status.value || '__none__'} 
                      value={status.value || '__none__'}
                    >
                      {status.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Booking Status</Label>
              <Select
                value={formData.booking_status || '__none__'}
                onValueChange={(v) => setFormData(prev => ({ 
                  ...prev, 
                  booking_status: v === '__none__' ? '' : v,
                  // Clear reason if not "No"
                  no_booking_reason: v === 'No' ? prev.no_booking_reason : '',
                }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select..." />
                </SelectTrigger>
                <SelectContent>
                  {BOOKING_STATUSES.map(status => (
                    <SelectItem 
                      key={status.value || '__none__'} 
                      value={status.value || '__none__'}
                    >
                      {status.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* No Booking Reason - Only show when Booking Status = No */}
          {formData.booking_status === 'No' && (
            <div className="space-y-2">
              <Label>Reason Not Booked</Label>
              <Select
                value={formData.no_booking_reason || '__none__'}
                onValueChange={(v) => setFormData(prev => ({ 
                  ...prev, 
                  no_booking_reason: v === '__none__' ? '' : v 
                }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select reason..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Select reason...</SelectItem>
                  {NO_BOOKING_REASONS.map(reason => (
                    <SelectItem key={reason} value={reason}>{reason}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              placeholder="Add notes about the call..."
              value={formData.notes}
              onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              rows={2}
            />
          </div>

          {/* Follow-up */}
          <div className="space-y-2">
            <Label>Follow-up</Label>
            <div className="flex gap-2 flex-wrap">
              {QUICK_FOLLOWUP_OPTIONS.map(opt => (
                <Button
                  key={opt.label}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleQuickFollowup(opt.days)}
                  className={formData.followup_at && format(new Date(formData.followup_at), 'yyyy-MM-dd') === format(addDays(new Date(), opt.days), 'yyyy-MM-dd') ? 'bg-green-50 border-green-300' : ''}
                >
                  {opt.label}
                </Button>
              ))}
            </div>
            <Input
              type="datetime-local"
              value={formData.followup_at}
              onChange={(e) => setFormData(prev => ({ ...prev, followup_at: e.target.value }))}
              className="mt-2"
            />
          </div>

          {/* Tags */}
          <div className="space-y-2">
            <Label>Tags</Label>
            <div className="flex gap-2">
              <Input
                placeholder="Add tag..."
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddTag();
                  }
                }}
              />
              <Button type="button" variant="outline" onClick={handleAddTag}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            {formData.tags.length > 0 && (
              <div className="flex gap-1 flex-wrap mt-2">
                {formData.tags.map(tag => (
                  <Badge key={tag} variant="secondary" className="gap-1">
                    {tag}
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag)}
                      className="hover:text-red-600"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {/* Submit Buttons */}
          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={saving || (!formData.phone && !formData.caller_name)}
              className="flex-1 bg-green-600 hover:bg-green-700"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  Save
                  <kbd className="ml-2 text-xs bg-green-700/50 px-1.5 py-0.5 rounded">⌘↵</kbd>
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
