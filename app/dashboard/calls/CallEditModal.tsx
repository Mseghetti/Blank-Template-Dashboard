'use client';

import { useState, useEffect } from 'react';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Edit2, 
  Loader2,
  Plus,
  X,
  History,
  User,
  Clock
} from 'lucide-react';
import { format } from 'date-fns';

interface TeamMember {
  id: string;
  full_name: string | null;
  email: string;
}

interface Call {
  id: string;
  caller_name: string | null;
  phone: string | null;
  call_timestamp: string;
  call_type: string | null;
  source: string | null;
  status: string | null;
  lead_status: string | null;
  booking_status: string | null;
  no_booking_reason: string | null;
  outcome: string | null;
  notes: string | null;
  followup_at: string | null;
  tags: string[] | null;
  customer_id: string | null;
  assigned_to: string | null;
}

interface AuditEntry {
  id: string;
  action: string;
  created_at: string;
  changes: Record<string, { old: unknown; new: unknown }>;
  user?: { full_name: string | null };
}

interface CallEditModalProps {
  call: Call;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  teamMembers: TeamMember[];
  onSuccess: () => void;
}

const CALL_TYPES = ['Phone Call', 'Booking Request', 'Text', 'Email', 'Referral'];

const LEAD_STATUSES = [
  'Qualified',
  'Unqualified',
  'Cancel',
  'Pre Appointment Call',
  'Spam',
  'Other',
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

export default function CallEditModal({
  call,
  open,
  onOpenChange,
  teamMembers,
  onSuccess,
}: CallEditModalProps) {
  const { profile } = useAuth();
  const [saving, setSaving] = useState(false);
  const [auditHistory, setAuditHistory] = useState<AuditEntry[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  
  const [formData, setFormData] = useState({
    phone: call.phone || '',
    caller_name: call.caller_name || '',
    call_date: call.call_timestamp ? call.call_timestamp.split('T')[0] : new Date().toISOString().split('T')[0],
    call_type: call.call_type || 'Phone Call',
    assigned_to: call.assigned_to || '',
    lead_status: call.lead_status || 'Qualified',
    booking_status: call.booking_status || '',
    no_booking_reason: call.no_booking_reason || '',
    outcome: call.outcome || '',
    notes: call.notes || '',
    followup_at: call.followup_at ? call.followup_at.slice(0, 16) : '',
    tags: call.tags || [],
  });
  const [tagInput, setTagInput] = useState('');

  // Reset form when call changes
  useEffect(() => {
    setFormData({
      phone: call.phone || '',
      caller_name: call.caller_name || '',
      call_date: call.call_timestamp ? call.call_timestamp.split('T')[0] : new Date().toISOString().split('T')[0],
      call_type: call.call_type || 'Phone Call',
      assigned_to: call.assigned_to || '',
      lead_status: call.lead_status || 'Qualified',
      booking_status: call.booking_status || '',
      no_booking_reason: call.no_booking_reason || '',
      outcome: call.outcome || '',
      notes: call.notes || '',
      followup_at: call.followup_at ? call.followup_at.slice(0, 16) : '',
      tags: call.tags || [],
    });
  }, [call]);

  // Load audit history
  useEffect(() => {
    if (open && call.id) {
      loadAuditHistory();
    }
  }, [open, call.id]);

  const loadAuditHistory = async () => {
    setLoadingHistory(true);
    try {
      const { data } = await supabase
        .from('call_audit')
        .select(`
          *,
          user:users(full_name)
        `)
        .eq('call_id', call.id)
        .order('created_at', { ascending: false });
      
      setAuditHistory(data || []);
    } catch (error) {
      console.error('Error loading audit history:', error);
    } finally {
      setLoadingHistory(false);
    }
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
      
      const response = await fetch(`/api/calls/${call.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`,
        },
        body: JSON.stringify({
          ...formData,
          source: call.source || 'Manual', // Preserve existing source, not shown in UI
          call_timestamp: formData.call_date ? `${formData.call_date}T${call.call_timestamp ? call.call_timestamp.split('T')[1] : new Date().toTimeString().slice(0, 5)}:00` : call.call_timestamp || new Date().toISOString(),
          assigned_to: formData.assigned_to || null,
          followup_at: formData.followup_at || null,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to update call');
      }

      onSuccess();
    } catch (error) {
      console.error('Error updating call:', error);
      alert(error instanceof Error ? error.message : 'Failed to update call');
    } finally {
      setSaving(false);
    }
  };

  const formatChangeValue = (value: unknown): string => {
    if (value === null || value === undefined) return '(empty)';
    if (Array.isArray(value)) return value.join(', ') || '(empty)';
    return String(value);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Edit2 className="h-5 w-5 text-blue-600" />
            Edit Call Record
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="edit" className="mt-4">
          <TabsList>
            <TabsTrigger value="edit">Edit Details</TabsTrigger>
            <TabsTrigger value="history">
              <History className="h-4 w-4 mr-1" />
              History
            </TabsTrigger>
          </TabsList>

          <TabsContent value="edit">
            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              {/* Phone */}
              <div className="space-y-2">
                <Label htmlFor="edit-phone">Phone Number</Label>
                <Input
                  id="edit-phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                />
              </div>

              {/* Caller Name */}
              <div className="space-y-2">
                <Label htmlFor="edit-caller_name">Caller Name</Label>
                <Input
                  id="edit-caller_name"
                  value={formData.caller_name}
                  onChange={(e) => setFormData(prev => ({ ...prev, caller_name: e.target.value }))}
                />
              </div>

              {/* Call Date */}
              <div className="space-y-2">
                <Label htmlFor="edit-call_date">Date</Label>
                <Input
                  id="edit-call_date"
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

              {/* Lead Status and Booking Status */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Lead Status</Label>
                  <Select
                    value={formData.lead_status}
                    onValueChange={(v) => setFormData(prev => ({ ...prev, lead_status: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {LEAD_STATUSES.map(status => (
                        <SelectItem key={status} value={status}>{status}</SelectItem>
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

              {/* Outcome */}
              <div className="space-y-2">
                <Label htmlFor="edit-outcome">Outcome</Label>
                <Input
                  id="edit-outcome"
                  placeholder="Brief outcome summary..."
                  value={formData.outcome}
                  onChange={(e) => setFormData(prev => ({ ...prev, outcome: e.target.value }))}
                />
              </div>

              {/* Notes */}
              <div className="space-y-2">
                <Label htmlFor="edit-notes">Notes</Label>
                <Textarea
                  id="edit-notes"
                  value={formData.notes}
                  onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                  rows={3}
                />
              </div>

              {/* Follow-up */}
              <div className="space-y-2">
                <Label>Follow-up Date/Time</Label>
                <Input
                  type="datetime-local"
                  value={formData.followup_at}
                  onChange={(e) => setFormData(prev => ({ ...prev, followup_at: e.target.value }))}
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
                  disabled={saving}
                  className="flex-1 bg-blue-600 hover:bg-blue-700"
                >
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    'Save Changes'
                  )}
                </Button>
              </div>
            </form>
          </TabsContent>

          <TabsContent value="history" className="mt-4">
            {loadingHistory ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
              </div>
            ) : auditHistory.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <History className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                <p>No history available</p>
              </div>
            ) : (
              <div className="space-y-4">
                {auditHistory.map(entry => (
                  <div key={entry.id} className="border rounded-lg p-3">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Badge variant={entry.action === 'create' ? 'default' : entry.action === 'delete' ? 'destructive' : 'secondary'}>
                          {entry.action}
                        </Badge>
                        {entry.user?.full_name && (
                          <span className="text-sm text-gray-600 flex items-center gap-1">
                            <User className="h-3 w-3" />
                            {entry.user.full_name}
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-gray-400 flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {format(new Date(entry.created_at), 'MMM d, yyyy h:mm a')}
                      </span>
                    </div>
                    {entry.changes && Object.keys(entry.changes).length > 0 && (
                      <div className="text-sm space-y-1">
                        {Object.entries(entry.changes).map(([field, change]) => (
                          <div key={field} className="text-gray-600">
                            <span className="font-medium">{field}:</span>{' '}
                            {typeof change === 'object' && change !== null && 'old' in change ? (
                              <>
                                <span className="text-red-500 line-through">
                                  {formatChangeValue(change.old)}
                                </span>
                                {' → '}
                                <span className="text-green-600">
                                  {formatChangeValue(change.new)}
                                </span>
                              </>
                            ) : (
                              <span className="text-green-600">{formatChangeValue(change)}</span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
