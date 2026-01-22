'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  ArrowLeft,
  Phone, 
  User,
  Calendar,
  Clock,
  Mail,
  MessageSquare,
  MapPin,
  Edit2,
  Trash2,
  PhoneCall,
  Users,
  CheckCircle2,
  XCircle,
  PhoneOff,
  Ban,
  Loader2,
  ExternalLink,
  Plus,
  Send,
  History,
  Tag,
  FileText,
  DollarSign,
} from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import { toZonedTime } from 'date-fns-tz';
import { formatPhoneDisplay } from '@/lib/phone-utils';

// EST timezone
const TIMEZONE = 'America/New_York';

// Helper to format dates in EST
function formatInEST(date: Date | string, formatStr: string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const zonedDate = toZonedTime(d, TIMEZONE);
  return format(zonedDate, formatStr);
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
  created_at: string;
  created_by: string | null;
  updated_at: string | null;
}

interface Customer {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  region: string | null;
  postal_code: string | null;
  created_at: string;
}

interface TeamMember {
  id: string;
  full_name: string | null;
  email: string;
}

interface Job {
  id: string;
  scheduled_date: string | null;
  status: string;
  estimated_price: number | null;
  actual_price: number | null;
  description: string | null;
}

interface CallNote {
  id: string;
  note: string;
  created_at: string;
  created_by: string | null;
  user?: { full_name: string | null };
}

const LEAD_STATUSES = ['Qualified', 'Unqualified', 'Pre Appointment Call', 'Spam', 'Cancel', 'Other'];

const BOOKING_STATUSES = [
  { value: '', label: 'Not Set' },
  { value: 'Yes', label: 'Yes - Booked' },
  { value: 'No', label: 'No - Not Booked' },
  { value: 'Follow Up 1', label: 'Follow Up 1' },
  { value: 'Follow Up 2', label: 'Follow Up 2' },
  { value: 'Follow Up 3', label: 'Follow Up 3' },
  { value: 'Follow Up 4', label: 'Follow Up 4' },
];

const NO_BOOKING_REASONS = ['Price', 'Not available', 'Went to competitor', 'No Reason'];

const LEAD_STATUS_COLORS: Record<string, { bgColor: string; textColor: string }> = {
  'Qualified': { bgColor: 'bg-emerald-100', textColor: 'text-emerald-700' },
  'Unqualified': { bgColor: 'bg-orange-100', textColor: 'text-orange-700' },
  'Pre Appointment Call': { bgColor: 'bg-blue-100', textColor: 'text-blue-700' },
  'Spam': { bgColor: 'bg-red-100', textColor: 'text-red-700' },
  'Cancel': { bgColor: 'bg-yellow-100', textColor: 'text-yellow-700' },
  'Other': { bgColor: 'bg-gray-100', textColor: 'text-gray-600' },
};

const BOOKING_STATUS_COLORS: Record<string, { bgColor: string; textColor: string }> = {
  'Yes': { bgColor: 'bg-green-100', textColor: 'text-green-700' },
  'No': { bgColor: 'bg-red-100', textColor: 'text-red-700' },
  'Follow Up 1': { bgColor: 'bg-blue-100', textColor: 'text-blue-700' },
  'Follow Up 2': { bgColor: 'bg-blue-100', textColor: 'text-blue-700' },
  'Follow Up 3': { bgColor: 'bg-amber-100', textColor: 'text-amber-700' },
  'Follow Up 4': { bgColor: 'bg-orange-100', textColor: 'text-orange-700' },
};

export default function CallDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { profile } = useAuth();
  const callId = params.id as string;

  const [call, setCall] = useState<Call | null>(null);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [assignedUser, setAssignedUser] = useState<TeamMember | null>(null);
  const [createdByUser, setCreatedByUser] = useState<TeamMember | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [customerJobs, setCustomerJobs] = useState<Job[]>([]);
  const [relatedCalls, setRelatedCalls] = useState<Call[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newNote, setNewNote] = useState('');

  useEffect(() => {
    if (callId && profile?.organization_id) {
      loadCallData();
      loadTeamMembers();
    }
  }, [callId, profile?.organization_id]);

  const loadCallData = async () => {
    if (!profile?.organization_id) return;
    setLoading(true);

    try {
      // Load call
      const { data: callData, error: callError } = await supabase
        .from('calls')
        .select('*')
        .eq('id', callId)
        .eq('organization_id', profile.organization_id)
        .single();

      if (callError) throw callError;
      setCall(callData);

      // Load assigned user
      if (callData.assigned_to) {
        const { data: assignedData } = await supabase
          .from('users')
          .select('id, full_name, email')
          .eq('id', callData.assigned_to)
          .single();
        setAssignedUser(assignedData);
      }

      // Load created by user
      if (callData.created_by) {
        const { data: createdData } = await supabase
          .from('users')
          .select('id, full_name, email')
          .eq('id', callData.created_by)
          .single();
        setCreatedByUser(createdData);
      }

      // Load customer if linked
      if (callData.customer_id) {
        const { data: customerData } = await supabase
          .from('customers')
          .select('*')
          .eq('id', callData.customer_id)
          .single();
        
        if (customerData) {
          setCustomer(customerData);

          // Load customer's jobs
          const { data: jobsData } = await supabase
            .from('jobs')
            .select('id, scheduled_date, status, estimated_price, actual_price, description')
            .eq('customer_id', customerData.id)
            .order('scheduled_date', { ascending: false })
            .limit(10);
          setCustomerJobs(jobsData || []);

          // Load related calls for this customer
          const { data: relatedData } = await supabase
            .from('calls')
            .select('*')
            .eq('customer_id', customerData.id)
            .eq('organization_id', profile.organization_id)
            .neq('id', callId)
            .eq('is_deleted', false)
            .order('call_timestamp', { ascending: false })
            .limit(5);
          setRelatedCalls(relatedData || []);
        }
      } else if (callData.phone) {
        // Try to find related calls by phone number
        const { data: relatedData } = await supabase
          .from('calls')
          .select('*')
          .eq('phone', callData.phone)
          .eq('organization_id', profile.organization_id)
          .neq('id', callId)
          .eq('is_deleted', false)
          .order('call_timestamp', { ascending: false })
          .limit(5);
        setRelatedCalls(relatedData || []);
      }
    } catch (error) {
      console.error('Error loading call:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadTeamMembers = async () => {
    if (!profile?.organization_id) return;
    const { data } = await supabase
      .from('users')
      .select('id, full_name, email')
      .eq('organization_id', profile.organization_id)
      .eq('is_active', true);
    if (data) setTeamMembers(data);
  };

  const handleLeadStatusChange = async (newLeadStatus: string) => {
    if (!call) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from('calls')
        .update({ lead_status: newLeadStatus, updated_by: profile?.id })
        .eq('id', call.id);
      
      if (error) throw error;
      setCall({ ...call, lead_status: newLeadStatus });
    } catch (error) {
      console.error('Error updating lead status:', error);
      alert('Failed to update lead status');
    } finally {
      setSaving(false);
    }
  };

  const handleBookingStatusChange = async (newBookingStatus: string, noReason?: string) => {
    if (!call) return;
    setSaving(true);
    try {
      const updateData: Record<string, unknown> = { 
        booking_status: newBookingStatus || null, 
        updated_by: profile?.id 
      };
      
      if (newBookingStatus === 'No' && noReason) {
        updateData.no_booking_reason = noReason;
      } else if (newBookingStatus !== 'No') {
        updateData.no_booking_reason = null;
      }
      
      const { error } = await supabase
        .from('calls')
        .update(updateData)
        .eq('id', call.id);
      
      if (error) throw error;
      setCall({ 
        ...call, 
        booking_status: newBookingStatus || null,
        no_booking_reason: newBookingStatus === 'No' ? (noReason || call.no_booking_reason) : null
      });
    } catch (error) {
      console.error('Error updating booking status:', error);
      alert('Failed to update booking status');
    } finally {
      setSaving(false);
    }
  };

  const handleNoReasonChange = async (newReason: string) => {
    if (!call) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from('calls')
        .update({ no_booking_reason: newReason || null, updated_by: profile?.id })
        .eq('id', call.id);
      
      if (error) throw error;
      setCall({ ...call, no_booking_reason: newReason || null });
    } catch (error) {
      console.error('Error updating reason:', error);
      alert('Failed to update reason');
    } finally {
      setSaving(false);
    }
  };

  const handleAssigneeChange = async (newAssignee: string) => {
    if (!call) return;
    setSaving(true);
    try {
      const assignTo = newAssignee === '__unassigned__' ? null : newAssignee;
      const { error } = await supabase
        .from('calls')
        .update({ assigned_to: assignTo, updated_by: profile?.id })
        .eq('id', call.id);
      
      if (error) throw error;
      setCall({ ...call, assigned_to: assignTo });
      
      if (assignTo) {
        const user = teamMembers.find(m => m.id === assignTo);
        setAssignedUser(user || null);
      } else {
        setAssignedUser(null);
      }
    } catch (error) {
      console.error('Error updating assignee:', error);
      alert('Failed to update assignee');
    } finally {
      setSaving(false);
    }
  };

  const handleAddNote = async () => {
    if (!call || !newNote.trim()) return;
    setSaving(true);
    try {
      const updatedNotes = call.notes 
        ? `${call.notes}\n\n---\n[${formatInEST(new Date(), 'MMM d, yyyy h:mm a')} EST] ${newNote.trim()}`
        : `[${formatInEST(new Date(), 'MMM d, yyyy h:mm a')} EST] ${newNote.trim()}`;
      
      const { error } = await supabase
        .from('calls')
        .update({ notes: updatedNotes, updated_by: profile?.id })
        .eq('id', call.id);
      
      if (error) throw error;
      setCall({ ...call, notes: updatedNotes });
      setNewNote('');
    } catch (error) {
      console.error('Error adding note:', error);
      alert('Failed to add note');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!call || !confirm('Are you sure you want to delete this call record?')) return;
    
    try {
      const { error } = await supabase
        .from('calls')
        .update({ is_deleted: true, updated_by: profile?.id })
        .eq('id', call.id);
      
      if (error) throw error;
      router.push('/dashboard/calls');
    } catch (error) {
      console.error('Error deleting call:', error);
      alert('Failed to delete call');
    }
  };

  const getLeadStatusBadge = (leadStatus: string | null) => {
    const status = leadStatus || 'Qualified';
    const config = LEAD_STATUS_COLORS[status] || { bgColor: 'bg-gray-100', textColor: 'text-gray-600' };
    return (
      <Badge className={`${config.bgColor} ${config.textColor} border-0`}>
        {status}
      </Badge>
    );
  };

  const getBookingStatusBadge = (bookingStatus: string | null, noReason: string | null) => {
    if (!bookingStatus) {
      return <Badge variant="outline" className="text-gray-400">Not Set</Badge>;
    }
    const config = BOOKING_STATUS_COLORS[bookingStatus] || { bgColor: 'bg-gray-100', textColor: 'text-gray-600' };
    return (
      <div className="flex flex-col gap-0.5 items-start">
        <Badge className={`${config.bgColor} ${config.textColor} border-0`}>
          {bookingStatus === 'Yes' ? 'Booked' : bookingStatus}
        </Badge>
        {bookingStatus === 'No' && noReason && (
          <span className="text-xs text-gray-500">{noReason}</span>
        )}
      </div>
    );
  };

  const getCallTypeIcon = (type: string | null) => {
    switch (type) {
      case 'Phone Call': return <PhoneCall className="h-5 w-5 text-blue-500" />;
      case 'Text': return <MessageSquare className="h-5 w-5 text-green-500" />;
      case 'Email': return <Mail className="h-5 w-5 text-purple-500" />;
      case 'Booking Request': return <Calendar className="h-5 w-5 text-orange-500" />;
      case 'Referral': return <Users className="h-5 w-5 text-pink-500" />;
      default: return <Phone className="h-5 w-5 text-gray-400" />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-green-600" />
      </div>
    );
  }

  if (!call) {
    return (
      <div className="text-center py-24">
        <Phone className="h-12 w-12 text-gray-300 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-gray-900">Call not found</h2>
        <p className="text-gray-500 mt-2">This call record doesn't exist or has been deleted.</p>
        <Button asChild className="mt-4">
          <Link href="/dashboard/calls">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Call Log
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/dashboard/calls">
              <ArrowLeft className="h-5 w-5" />
            </Link>
          </Button>
          <div>
            <div className="flex items-center gap-3">
              {getCallTypeIcon(call.call_type)}
              <h1 className="text-2xl font-bold text-gray-900">
                {call.caller_name || 'Unknown Caller'}
              </h1>
              {getLeadStatusBadge(call.lead_status)}
              {getBookingStatusBadge(call.booking_status, call.no_booking_reason)}
            </div>
            <p className="text-gray-500 mt-1">
              {formatInEST(call.call_timestamp, 'EEEE, MMMM d, yyyy')} at {formatInEST(call.call_timestamp, 'h:mm a')} EST
              <span className="mx-2">•</span>
              {formatDistanceToNow(new Date(call.call_timestamp), { addSuffix: true })}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          {call.phone && (
            <Button asChild variant="outline">
              <a href={`tel:${call.phone}`}>
                <Phone className="h-4 w-4 mr-2" />
                Call Back
              </a>
            </Button>
          )}
          <Button variant="destructive" size="icon" onClick={handleDelete}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Contact Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <User className="h-5 w-5 text-gray-500" />
                Contact Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Phone</p>
                  {call.phone ? (
                    <a href={`tel:${call.phone}`} className="text-lg font-semibold text-blue-600 hover:underline">
                      {formatPhoneDisplay(call.phone)}
                    </a>
                  ) : (
                    <p className="text-gray-400">Not provided</p>
                  )}
                </div>
                <div>
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Call Type</p>
                  <p className="text-lg font-semibold text-gray-900">{call.call_type || 'Unknown'}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Outcome</p>
                  <p className="text-lg font-semibold text-gray-900">{call.outcome || '-'}</p>
                </div>
              </div>

              {/* Tags */}
              {call.tags && call.tags.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">Tags</p>
                  <div className="flex flex-wrap gap-2">
                    {call.tags.map(tag => (
                      <Badge key={tag} variant="secondary">
                        <Tag className="h-3 w-3 mr-1" />
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Notes */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <FileText className="h-5 w-5 text-gray-500" />
                Notes
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {call.notes ? (
                <div className="bg-gray-50 rounded-lg p-4 whitespace-pre-wrap text-gray-700">
                  {call.notes}
                </div>
              ) : (
                <p className="text-gray-400 italic">No notes yet</p>
              )}

              {/* Add Note */}
              <div className="space-y-2">
                <Textarea
                  placeholder="Add a note..."
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  rows={3}
                />
                <Button 
                  onClick={handleAddNote} 
                  disabled={saving || !newNote.trim()}
                  size="sm"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Note
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Customer Details (if linked) */}
          {customer && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <User className="h-5 w-5 text-gray-500" />
                  Linked Customer
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Name</p>
                    <p className="text-lg font-semibold text-gray-900">
                      {customer.first_name} {customer.last_name}
                    </p>
                  </div>
                  {customer.email && (
                    <div>
                      <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Email</p>
                      <a href={`mailto:${customer.email}`} className="text-blue-600 hover:underline">
                        {customer.email}
                      </a>
                    </div>
                  )}
                  {customer.phone && (
                    <div>
                      <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Phone</p>
                      <a href={`tel:${customer.phone}`} className="text-blue-600 hover:underline">
                        {formatPhoneDisplay(customer.phone)}
                      </a>
                    </div>
                  )}
                  {(customer.address || customer.city) && (
                    <div className="col-span-2">
                      <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Address</p>
                      <p className="text-gray-900 flex items-start gap-1">
                        <MapPin className="h-4 w-4 mt-0.5 text-gray-400" />
                        {[customer.address, customer.city, customer.region, customer.postal_code].filter(Boolean).join(', ')}
                      </p>
                    </div>
                  )}
                </div>

                {/* Customer Jobs */}
                {customerJobs.length > 0 && (
                  <div className="mt-6">
                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-3">Job History</p>
                    <div className="space-y-2">
                      {customerJobs.map(job => (
                        <div key={job.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <div>
                            <p className="font-medium text-gray-900">
                              {job.scheduled_date ? formatInEST(job.scheduled_date, 'MMM d, yyyy') : 'Unscheduled'}
                            </p>
                            {job.description && (
                              <p className="text-sm text-gray-500 truncate max-w-[300px]">{job.description}</p>
                            )}
                          </div>
                          <div className="text-right">
                            <Badge variant="outline" className="capitalize">{job.status}</Badge>
                            {(job.actual_price || job.estimated_price) && (
                              <p className="text-sm font-semibold text-green-600 mt-1">
                                ${(job.actual_price || job.estimated_price)?.toLocaleString()}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Related Calls */}
          {relatedCalls.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <History className="h-5 w-5 text-gray-500" />
                  Related Calls ({relatedCalls.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {relatedCalls.map(relatedCall => (
                    <Link
                      key={relatedCall.id}
                      href={`/dashboard/calls/${relatedCall.id}`}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        {getCallTypeIcon(relatedCall.call_type)}
                        <div>
                          <p className="font-medium text-gray-900">
                            {formatInEST(relatedCall.call_timestamp, 'MMM d, yyyy h:mm a')}
                          </p>
                          <p className="text-sm text-gray-500">{relatedCall.call_type}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {getLeadStatusBadge(relatedCall.lead_status)}
                        {getBookingStatusBadge(relatedCall.booking_status, relatedCall.no_booking_reason)}
                      </div>
                    </Link>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Status & Assignment */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Status & Assignment</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Lead Status */}
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">Lead Status</p>
                <Select value={call.lead_status || 'Qualified'} onValueChange={handleLeadStatusChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Qualified">
                      <span className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        Qualified
                      </span>
                    </SelectItem>
                    <SelectItem value="Unqualified">
                      <span className="flex items-center gap-2">
                        <XCircle className="h-4 w-4 text-orange-600" />
                        Unqualified
                      </span>
                    </SelectItem>
                    <SelectItem value="Pre Appointment Call">
                      <span className="flex items-center gap-2">
                        <User className="h-4 w-4 text-blue-600" />
                        Pre Appointment Call
                      </span>
                    </SelectItem>
                    <SelectItem value="Spam">
                      <span className="flex items-center gap-2">
                        <Ban className="h-4 w-4 text-red-600" />
                        Spam
                      </span>
                    </SelectItem>
                    <SelectItem value="Other">
                      <span className="flex items-center gap-2">
                        <Phone className="h-4 w-4 text-gray-500" />
                        Other
                      </span>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Booking Status */}
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">Booking Status</p>
                <Select 
                  value={call.booking_status || '__none__'} 
                  onValueChange={(v) => handleBookingStatusChange(v === '__none__' ? '' : v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">Not Set</SelectItem>
                    <SelectItem value="Yes">
                      <span className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-green-600" />
                        Yes - Booked
                      </span>
                    </SelectItem>
                    <SelectItem value="Follow Up 1">
                      <span className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-blue-600" />
                        Follow Up 1
                      </span>
                    </SelectItem>
                    <SelectItem value="Follow Up 2">
                      <span className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-blue-600" />
                        Follow Up 2
                      </span>
                    </SelectItem>
                    <SelectItem value="Follow Up 3">
                      <span className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-amber-600" />
                        Follow Up 3
                      </span>
                    </SelectItem>
                    <SelectItem value="Follow Up 4">
                      <span className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-orange-600" />
                        Follow Up 4
                      </span>
                    </SelectItem>
                    <SelectItem value="No">
                      <span className="flex items-center gap-2">
                        <XCircle className="h-4 w-4 text-red-600" />
                        No - Not Booked
                      </span>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* No Booking Reason - Only show when booking_status = No */}
              {call.booking_status === 'No' && (
                <div>
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">Reason Not Booked</p>
                  <Select 
                    value={call.no_booking_reason || '__none__'} 
                    onValueChange={(v) => handleNoReasonChange(v === '__none__' ? '' : v)}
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
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">Assigned To</p>
                <Select 
                  value={call.assigned_to || '__unassigned__'} 
                  onValueChange={handleAssigneeChange}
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

              {/* Follow-up */}
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">Follow-up</p>
                {call.followup_at ? (
                  <div className="flex items-center gap-2 text-gray-900">
                    <Clock className="h-4 w-4 text-gray-400" />
                    {formatInEST(call.followup_at, 'MMM d, yyyy h:mm a')} EST
                  </div>
                ) : (
                  <p className="text-gray-400">No follow-up scheduled</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Metadata */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Created</span>
                <span className="text-gray-900">
                  {formatInEST(call.created_at, 'MMM d, yyyy h:mm a')}
                </span>
              </div>
              {createdByUser && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Created By</span>
                  <span className="text-gray-900">{createdByUser.full_name || createdByUser.email}</span>
                </div>
              )}
              {call.updated_at && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Last Updated</span>
                  <span className="text-gray-900">
                    {formatInEST(call.updated_at, 'MMM d, yyyy h:mm a')}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-gray-500">Call ID</span>
                <span className="text-gray-400 font-mono text-xs">{call.id.slice(0, 8)}...</span>
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {call.phone && (
                <>
                  <Button asChild variant="outline" className="w-full justify-start">
                    <a href={`tel:${call.phone}`}>
                      <Phone className="h-4 w-4 mr-2" />
                      Call {formatPhoneDisplay(call.phone)}
                    </a>
                  </Button>
                  <Button asChild variant="outline" className="w-full justify-start">
                    <a href={`sms:${call.phone}`}>
                      <MessageSquare className="h-4 w-4 mr-2" />
                      Send Text
                    </a>
                  </Button>
                </>
              )}
              <Button 
                variant="outline" 
                className="w-full justify-start"
                onClick={() => router.push('/dashboard/calls')}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Call Log
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}





