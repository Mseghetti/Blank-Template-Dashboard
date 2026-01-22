'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Phone, 
  Search, 
  Calendar, 
  CheckCircle2, 
  XCircle, 
  Clock,
  TrendingUp,
  Users,
  PhoneCall,
  MessageSquare,
  Mail,
  Filter
} from 'lucide-react';

interface Booking {
  id: string;
  inquiry_date: string;
  customer_name: string | null;
  phone: string | null;
  contact_method: string | null;
  answered_by: string | null;
  booked: string;
  reason_not_booked: string | null;
  followup_1_date: string | null;
  followup_1_outcome: string | null;
  followup_2_date: string | null;
  followup_2_outcome: string | null;
}

interface BookingStats {
  total: number;
  booked: number;
  notBooked: number;
  pending: number;
  bookingRate: number;
}

export default function BookingsPage() {
  const { profile } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterStaff, setFilterStaff] = useState<string>('all');
  const [dateRange, setDateRange] = useState({
    start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    loadBookings();
  }, [profile?.organization_id, dateRange]);

  const loadBookings = async () => {
    if (!profile?.organization_id) return;
    setLoading(true);

    try {
      const { data, error } = await supabase
        .from('bookings')
        .select('*')
        .eq('organization_id', profile.organization_id)
        .gte('inquiry_date', dateRange.start)
        .lte('inquiry_date', dateRange.end)
        .order('inquiry_date', { ascending: false });

      if (error) throw error;
      setBookings(data || []);
    } catch (error) {
      console.error('Error loading bookings:', error);
    } finally {
      setLoading(false);
    }
  };

  // Calculate stats
  const stats: BookingStats = bookings.reduce(
    (acc, b) => {
      acc.total++;
      if (b.booked === 'Yes') acc.booked++;
      else if (b.booked === 'No') acc.notBooked++;
      else acc.pending++;
      return acc;
    },
    { total: 0, booked: 0, notBooked: 0, pending: 0, bookingRate: 0 }
  );
  stats.bookingRate = stats.total > 0 ? (stats.booked / stats.total) * 100 : 0;

  // Get unique staff members
  const staffMembers = Array.from(new Set(bookings.map(b => b.answered_by).filter(Boolean)));

  // Filter bookings
  const filteredBookings = bookings.filter(b => {
    const matchesSearch = !searchTerm || 
      b.customer_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.phone?.includes(searchTerm);
    const matchesStatus = filterStatus === 'all' || b.booked === filterStatus;
    const matchesStaff = filterStaff === 'all' || b.answered_by === filterStaff;
    return matchesSearch && matchesStatus && matchesStaff;
  });

  // Group by date for display
  const groupedByDate = filteredBookings.reduce((acc, booking) => {
    const date = booking.inquiry_date;
    if (!acc[date]) acc[date] = [];
    acc[date].push(booking);
    return acc;
  }, {} as Record<string, Booking[]>);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Yes':
        return <Badge className="bg-green-100 text-green-700">Booked</Badge>;
      case 'No':
        return <Badge variant="destructive">Not Booked</Badge>;
      case 'Pending':
        return <Badge variant="secondary">Pending</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getContactIcon = (method: string | null) => {
    switch (method) {
      case 'Phone Call':
        return <PhoneCall className="h-4 w-4 text-blue-500" />;
      case 'Text':
        return <MessageSquare className="h-4 w-4 text-green-500" />;
      case 'Booking Request':
        return <Mail className="h-4 w-4 text-purple-500" />;
      case 'Referral':
        return <Users className="h-4 w-4 text-orange-500" />;
      default:
        return <Phone className="h-4 w-4 text-gray-400" />;
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Bookings & Leads</h1>
          <p className="text-gray-600 mt-1">Track incoming calls and booking conversions</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Phone className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Total Inquiries</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <CheckCircle2 className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Booked</p>
                <p className="text-2xl font-bold text-green-600">{stats.booked}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <Clock className="h-5 w-5 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Pending</p>
                <p className="text-2xl font-bold text-yellow-600">{stats.pending}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <TrendingUp className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Booking Rate</p>
                <p className="text-2xl font-bold text-green-600">{stats.bookingRate.toFixed(1)}%</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search by name or phone..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Date Range */}
            <div className="flex gap-2 items-center">
              <Calendar className="h-4 w-4 text-gray-400" />
              <Input
                type="date"
                value={dateRange.start}
                onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
                className="w-36"
              />
              <span className="text-gray-400">to</span>
              <Input
                type="date"
                value={dateRange.end}
                onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
                className="w-36"
              />
            </div>

            {/* Status Filter */}
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-2 border rounded-md text-sm"
            >
              <option value="all">All Status</option>
              <option value="Yes">Booked</option>
              <option value="No">Not Booked</option>
              <option value="Pending">Pending</option>
            </select>

            {/* Staff Filter */}
            <select
              value={filterStaff}
              onChange={(e) => setFilterStaff(e.target.value)}
              className="px-3 py-2 border rounded-md text-sm"
            >
              <option value="all">All Staff</option>
              {staffMembers.map(staff => (
                <option key={staff} value={staff!}>{staff}</option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Bookings List */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600" />
        </div>
      ) : filteredBookings.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Phone className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900">No bookings found</h3>
            <p className="text-gray-500 mt-1">
              {bookings.length === 0 
                ? 'Import your bookings data to get started'
                : 'Try adjusting your filters'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {Object.entries(groupedByDate).map(([date, dayBookings]) => (
            <div key={date}>
              <h3 className="text-sm font-semibold text-gray-500 mb-3 sticky top-0 bg-gray-50 py-2 px-1">
                {formatDate(date)} • {dayBookings.length} {dayBookings.length === 1 ? 'inquiry' : 'inquiries'}
              </h3>
              <div className="space-y-2">
                {dayBookings.map((booking) => (
                  <Card key={booking.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="py-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3">
                          <div className="mt-1">
                            {getContactIcon(booking.contact_method)}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-medium">
                                {booking.customer_name || 'Unknown'}
                              </span>
                              {getStatusBadge(booking.booked)}
                            </div>
                            <div className="flex items-center gap-4 mt-1 text-sm text-gray-500">
                              {booking.phone && (
                                <a 
                                  href={`tel:${booking.phone}`}
                                  className="hover:text-green-600"
                                >
                                  {booking.phone}
                                </a>
                              )}
                              {booking.contact_method && (
                                <span>{booking.contact_method}</span>
                              )}
                              {booking.answered_by && (
                                <span className="text-gray-400">
                                  Handled by {booking.answered_by}
                                </span>
                              )}
                            </div>
                            {booking.reason_not_booked && (
                              <p className="text-sm text-red-600 mt-1">
                                Reason: {booking.reason_not_booked}
                              </p>
                            )}
                            {(booking.followup_1_date || booking.followup_2_date) && (
                              <div className="mt-2 text-xs text-gray-500 space-y-1">
                                {booking.followup_1_date && (
                                  <p>
                                    Follow-up 1: {booking.followup_1_date}
                                    {booking.followup_1_outcome && ` - ${booking.followup_1_outcome}`}
                                  </p>
                                )}
                                {booking.followup_2_date && (
                                  <p>
                                    Follow-up 2: {booking.followup_2_date}
                                    {booking.followup_2_outcome && ` - ${booking.followup_2_outcome}`}
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

