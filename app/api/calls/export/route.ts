import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { formatPhoneDisplay } from '@/lib/phone-utils';

// Mark this route as dynamic since it uses headers
export const dynamic = 'force-dynamic';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

function getSupabaseClient(authHeader?: string | null) {
  if (authHeader?.startsWith('Bearer ')) {
    return createClient(supabaseUrl, supabaseServiceKey, {
      global: { headers: { Authorization: authHeader } }
    });
  }
  return createClient(supabaseUrl, supabaseServiceKey);
}

function escapeCSV(value: string | null | undefined): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * GET /api/calls/export - Export calls to CSV
 * Query params: start, end, assigned_to, status (same as list endpoint)
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = getSupabaseClient(request.headers.get('Authorization'));
    const { searchParams } = new URL(request.url);
    
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from('users')
      .select('organization_id, role')
      .eq('id', user.id)
      .single();

    if (!profile?.organization_id) {
      return NextResponse.json({ error: 'No organization found' }, { status: 403 });
    }

    // Build query
    let query = supabase
      .from('calls')
      .select(`
        *,
        customer:customers(first_name, last_name),
        assigned_user:users!calls_assigned_to_fkey(full_name)
      `)
      .eq('organization_id', profile.organization_id)
      .eq('is_deleted', false);

    // Apply filters
    const start = searchParams.get('start');
    const end = searchParams.get('end');
    const assignedTo = searchParams.get('assigned_to');
    const status = searchParams.get('status');

    if (start) query = query.gte('call_timestamp', start);
    if (end) query = query.lte('call_timestamp', end);
    if (assignedTo) query = query.eq('assigned_to', assignedTo);
    if (status) query = query.eq('status', status);

    query = query.order('call_timestamp', { ascending: false });

    const { data: calls, error } = await query;

    if (error) {
      console.error('Error fetching calls for export:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // CSV headers matching the import format
    const headers = [
      'date',
      'timestamp',
      'caller_name',
      'phone',
      'call_type',
      'source',
      'status',
      'outcome',
      'assigned_to',
      'notes',
      'followup_at',
      'tags',
      'customer_name',
      'customer_id'
    ];

    // Build CSV rows
    const rows = (calls || []).map(call => {
      const timestamp = new Date(call.call_timestamp);
      const customerName = call.customer 
        ? `${call.customer.first_name || ''} ${call.customer.last_name || ''}`.trim()
        : '';
      
      return [
        timestamp.toLocaleDateString('en-US'), // date
        call.call_timestamp, // full timestamp
        call.caller_name || '',
        formatPhoneDisplay(call.phone),
        call.call_type || '',
        call.source || '',
        call.status || '',
        call.outcome || '',
        call.assigned_user?.full_name || '',
        call.notes || '',
        call.followup_at || '',
        (call.tags || []).join('|'),
        customerName,
        call.customer_id || ''
      ].map(escapeCSV).join(',');
    });

    // Combine header and rows
    const csv = [headers.join(','), ...rows].join('\n');

    // Generate filename with date range
    const filename = `calls_export_${new Date().toISOString().split('T')[0]}.csv`;

    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });

  } catch (error) {
    console.error('Error in GET /api/calls/export:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
