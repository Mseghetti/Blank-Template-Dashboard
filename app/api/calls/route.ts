import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { normalizePhone, phoneForSearch } from '@/lib/phone-utils';

// Create admin client for API routes
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

function getSupabaseClient(authHeader?: string | null) {
  // If we have an auth header, use it to create a client with user context
  if (authHeader?.startsWith('Bearer ')) {
    return createClient(supabaseUrl, supabaseServiceKey, {
      global: {
        headers: { Authorization: authHeader }
      }
    });
  }
  return createClient(supabaseUrl, supabaseServiceKey);
}

/**
 * GET /api/calls - List calls with filtering
 * Query params: start, end, assigned_to, status, phone, name, customer_id, tags, limit, offset
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = getSupabaseClient(request.headers.get('Authorization'));
    const { searchParams } = new URL(request.url);
    
    // Get user for org context
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user's organization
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
        customer:customers(id, first_name, last_name, phone, email),
        assigned_user:users!calls_assigned_to_fkey(id, full_name, email),
        created_by_user:users!calls_created_by_fkey(id, full_name)
      `, { count: 'exact' })
      .eq('organization_id', profile.organization_id)
      .eq('is_deleted', false);

    // Apply filters
    const start = searchParams.get('start');
    const end = searchParams.get('end');
    const assignedTo = searchParams.get('assigned_to');
    const status = searchParams.get('status');
    const phone = searchParams.get('phone');
    const name = searchParams.get('name');
    const customerId = searchParams.get('customer_id');
    const tags = searchParams.get('tags');
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');

    if (start) {
      query = query.gte('call_timestamp', start);
    }
    if (end) {
      query = query.lte('call_timestamp', end);
    }
    if (assignedTo) {
      query = query.eq('assigned_to', assignedTo);
    }
    if (status) {
      query = query.eq('status', status);
    }
    if (phone) {
      // Search by phone partial match
      const searchDigits = phoneForSearch(phone);
      if (searchDigits) {
        query = query.ilike('phone', `%${searchDigits.slice(-7)}%`);
      }
    }
    if (name) {
      query = query.ilike('caller_name', `%${name}%`);
    }
    if (customerId) {
      query = query.eq('customer_id', customerId);
    }
    if (tags) {
      const tagArray = tags.split(',').map(t => t.trim());
      query = query.overlaps('tags', tagArray);
    }

    // Apply pagination and ordering
    query = query
      .order('call_timestamp', { ascending: false })
      .range(offset, offset + limit - 1);

    const { data, error, count } = await query;

    if (error) {
      console.error('Error fetching calls:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      items: data || [],
      total: count || 0,
      limit,
      offset
    });

  } catch (error) {
    console.error('Error in GET /api/calls:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/calls - Create a new call record
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = getSupabaseClient(request.headers.get('Authorization'));
    
    // Get user
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user's organization and role
    const { data: profile } = await supabase
      .from('users')
      .select('organization_id, role')
      .eq('id', user.id)
      .single();

    if (!profile?.organization_id) {
      return NextResponse.json({ error: 'No organization found' }, { status: 403 });
    }

    const body = await request.json();
    
    // Normalize phone number
    const normalizedPhone = normalizePhone(body.phone);
    
    // Try to match to existing customer by phone if no customer_id provided
    let customerId = body.customer_id || null;
    if (!customerId && normalizedPhone) {
      const searchDigits = phoneForSearch(normalizedPhone);
      if (searchDigits) {
        const { data: matchedCustomer } = await supabase
          .from('customers')
          .select('id')
          .eq('organization_id', profile.organization_id)
          .ilike('phone', `%${searchDigits.slice(-10)}%`)
          .limit(1)
          .single();
        
        if (matchedCustomer) {
          customerId = matchedCustomer.id;
        }
      }
    }

    // Create the call record
    const callData = {
      organization_id: profile.organization_id,
      customer_id: customerId,
      caller_name: body.caller_name || null,
      phone: normalizedPhone,
      call_timestamp: body.timestamp || body.call_timestamp || new Date().toISOString(),
      call_type: body.call_type || 'Phone Call',
      source: body.source || 'Manual',
      assigned_to: body.assigned_to || null,
      // Legacy status field for backwards compatibility
      status: body.booking_status === 'Yes' ? 'Booked' : (body.lead_status || 'Pending'),
      // New status fields - no default, dispatcher sets explicitly
      lead_status: body.lead_status || null,
      booking_status: body.booking_status || null,
      no_booking_reason: body.no_booking_reason || null,
      outcome: body.outcome || null,
      notes: body.notes || null,
      followup_at: body.followup_at || null,
      tags: body.tags || [],
      created_by: user.id,
      updated_by: user.id,
    };

    const { data: newCall, error: createError } = await supabase
      .from('calls')
      .insert(callData)
      .select()
      .single();

    if (createError) {
      console.error('Error creating call:', createError);
      return NextResponse.json({ error: createError.message }, { status: 500 });
    }

    // Create audit entry
    await supabase.from('call_audit').insert({
      call_id: newCall.id,
      action: 'create',
      user_id: user.id,
      changes: { new: callData }
    });

    return NextResponse.json({
      id: newCall.id,
      created_at: newCall.created_at,
      customer_matched: !!customerId && !body.customer_id,
      message: 'Call logged successfully'
    }, { status: 201 });

  } catch (error) {
    console.error('Error in POST /api/calls:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
