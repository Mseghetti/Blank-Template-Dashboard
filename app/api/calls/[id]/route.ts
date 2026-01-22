import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { normalizePhone } from '@/lib/phone-utils';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

function getSupabaseClient(authHeader?: string | null) {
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
 * GET /api/calls/[id] - Get a single call by ID
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = getSupabaseClient(request.headers.get('Authorization'));
    
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from('users')
      .select('organization_id')
      .eq('id', user.id)
      .single();

    if (!profile?.organization_id) {
      return NextResponse.json({ error: 'No organization found' }, { status: 403 });
    }

    const { data: call, error } = await supabase
      .from('calls')
      .select(`
        *,
        customer:customers(id, first_name, last_name, phone, email),
        assigned_user:users!calls_assigned_to_fkey(id, full_name, email),
        created_by_user:users!calls_created_by_fkey(id, full_name),
        updated_by_user:users!calls_updated_by_fkey(id, full_name)
      `)
      .eq('id', params.id)
      .eq('organization_id', profile.organization_id)
      .single();

    if (error || !call) {
      return NextResponse.json({ error: 'Call not found' }, { status: 404 });
    }

    // Also fetch audit history
    const { data: auditHistory } = await supabase
      .from('call_audit')
      .select(`
        *,
        user:users(id, full_name)
      `)
      .eq('call_id', params.id)
      .order('created_at', { ascending: false });

    return NextResponse.json({
      ...call,
      audit_history: auditHistory || []
    });

  } catch (error) {
    console.error('Error in GET /api/calls/[id]:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/calls/[id] - Update a call record
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = getSupabaseClient(request.headers.get('Authorization'));
    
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

    // Get current call
    const { data: existingCall } = await supabase
      .from('calls')
      .select('*')
      .eq('id', params.id)
      .eq('organization_id', profile.organization_id)
      .single();

    if (!existingCall) {
      return NextResponse.json({ error: 'Call not found' }, { status: 404 });
    }

    const body = await request.json();

    // Build update object with only provided fields
    const updateData: Record<string, unknown> = {
      updated_by: user.id
    };

    // Track changes for audit
    const changes: Record<string, { old: unknown; new: unknown }> = {};

    const allowedFields = [
      'caller_name', 'phone', 'call_timestamp', 'call_type', 'source',
      'assigned_to', 'status', 'lead_status', 'booking_status', 'no_booking_reason',
      'outcome', 'notes', 'followup_at', 'tags', 'customer_id', 'is_deleted'
    ];

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        let newValue = body[field];
        
        // Normalize phone if being updated
        if (field === 'phone') {
          newValue = normalizePhone(newValue);
        }
        
        // Track change if different
        if (existingCall[field] !== newValue) {
          changes[field] = {
            old: existingCall[field],
            new: newValue
          };
          updateData[field] = newValue;
        }
      }
    }

    // Only update if there are changes
    if (Object.keys(changes).length === 0) {
      return NextResponse.json({ message: 'No changes to apply' });
    }

    const { data: updatedCall, error: updateError } = await supabase
      .from('calls')
      .update(updateData)
      .eq('id', params.id)
      .select()
      .single();

    if (updateError) {
      console.error('Error updating call:', updateError);
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    // Create audit entry
    await supabase.from('call_audit').insert({
      call_id: params.id,
      action: body.is_deleted ? 'delete' : 'update',
      user_id: user.id,
      changes
    });

    return NextResponse.json({
      ...updatedCall,
      message: 'Call updated successfully'
    });

  } catch (error) {
    console.error('Error in PATCH /api/calls/[id]:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/calls/[id] - Soft delete a call (marks is_deleted = true)
 * Only admin/manager can delete
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = getSupabaseClient(request.headers.get('Authorization'));
    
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

    // Check permission
    if (!['admin', 'owner', 'manager'].includes(profile.role)) {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 });
    }

    // Soft delete
    const { error: deleteError } = await supabase
      .from('calls')
      .update({ 
        is_deleted: true,
        updated_by: user.id
      })
      .eq('id', params.id)
      .eq('organization_id', profile.organization_id);

    if (deleteError) {
      console.error('Error deleting call:', deleteError);
      return NextResponse.json({ error: deleteError.message }, { status: 500 });
    }

    // Create audit entry
    await supabase.from('call_audit').insert({
      call_id: params.id,
      action: 'delete',
      user_id: user.id,
      changes: { deleted: true }
    });

    return NextResponse.json({ message: 'Call deleted successfully' });

  } catch (error) {
    console.error('Error in DELETE /api/calls/[id]:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
