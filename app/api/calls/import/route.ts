import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { normalizePhone, phoneForSearch } from '@/lib/phone-utils';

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

interface ParsedRow {
  [key: string]: string;
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

function parseCSV(text: string): ParsedRow[] {
  const lines = text.trim().split('\n');
  if (lines.length < 2) return [];
  
  const headers = parseCSVLine(lines[0]).map(h => 
    h.trim().toLowerCase().replace(/\s+/g, '_')
  );
  const rows: ParsedRow[] = [];
  
  for (let i = 1; i < lines.length; i++) {
    const values = parseCSVLine(lines[i]);
    if (values.length >= 2) { // At least some data
      const row: ParsedRow = {};
      headers.forEach((header, idx) => {
        row[header] = values[idx]?.trim() || '';
      });
      rows.push(row);
    }
  }
  
  return rows;
}

function parseDate(dateStr: string): string | null {
  if (!dateStr) return null;
  
  // Handle various date formats
  if (dateStr.includes('/')) {
    const parts = dateStr.split('/');
    if (parts.length >= 3) {
      let [month, day, year] = parts;
      // Handle typos like "0205" -> "2025"
      if (year.length === 4 && year.startsWith('0')) {
        year = '2' + year.slice(1);
      }
      const fullYear = year.length === 2 ? `20${year}` : year;
      return `${fullYear}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    }
  }
  
  // Try ISO format
  if (dateStr.includes('-') || dateStr.includes('T')) {
    const parsed = new Date(dateStr);
    if (!isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }
  }
  
  return null;
}

function parseTags(tagsStr: string): string[] {
  if (!tagsStr) return [];
  // Handle comma-separated or pipe-separated tags
  return tagsStr.split(/[,|]/).map(t => t.trim()).filter(Boolean);
}

/**
 * POST /api/calls/import - Bulk import calls from CSV
 */
export async function POST(request: NextRequest) {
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

    // Check permission - only admin/owner can bulk import
    if (!['admin', 'owner'].includes(profile.role)) {
      return NextResponse.json({ error: 'Permission denied. Only admin/owner can import.' }, { status: 403 });
    }

    // Parse form data
    const formData = await request.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const text = await file.text();
    const rows = parseCSV(text);

    if (rows.length === 0) {
      return NextResponse.json({ error: 'No valid data rows found in CSV' }, { status: 400 });
    }

    // Load team members for name -> ID mapping
    const { data: teamMembers } = await supabase
      .from('users')
      .select('id, full_name, email')
      .eq('organization_id', profile.organization_id);

    const userNameMap = new Map<string, string>();
    teamMembers?.forEach(u => {
      if (u.full_name) {
        userNameMap.set(u.full_name.toLowerCase(), u.id);
      }
      if (u.email) {
        userNameMap.set(u.email.toLowerCase(), u.id);
      }
    });

    // Load customers for phone matching
    const { data: customers } = await supabase
      .from('customers')
      .select('id, phone')
      .eq('organization_id', profile.organization_id);

    const customerPhoneMap = new Map<string, string>();
    customers?.forEach(c => {
      if (c.phone) {
        const digits = phoneForSearch(c.phone);
        if (digits) {
          customerPhoneMap.set(digits, c.id);
        }
      }
    });

    const results = {
      imported: 0,
      skipped: 0,
      errors: [] as string[]
    };

    // Process each row
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2; // Account for header row and 0-index

      try {
        // Map CSV columns to call fields
        // Support various column naming conventions
        const normalizedPhone = normalizePhone(
          row.phone || row.phone_number || row.caller_phone || ''
        );
        
        const callerName = row.caller_name || row.name || row.customer_name || row.customer || '';
        
        // Parse timestamp
        const timestamp = parseDate(
          row.timestamp || row.call_timestamp || row.date || row.call_date || ''
        ) || new Date().toISOString();

        // Match assigned_to by name or email
        const assignedToName = (row.assigned_to || row.assigned || row.rep || row.answered_by || '').toLowerCase();
        const assignedTo = assignedToName ? userNameMap.get(assignedToName) : null;

        // Try to match customer by phone
        const phoneDigits = phoneForSearch(normalizedPhone);
        const customerId = row.customer_id || (phoneDigits ? customerPhoneMap.get(phoneDigits) : null);

        const callData = {
          organization_id: profile.organization_id,
          customer_id: customerId || null,
          caller_name: callerName || null,
          phone: normalizedPhone,
          call_timestamp: timestamp,
          call_type: row.call_type || row.type || row.contact_method || 'Phone Call',
          source: row.source || 'Import',
          assigned_to: assignedTo || null,
          status: row.status || row.outcome_status || 'Pending',
          outcome: row.outcome || row.result || null,
          notes: row.notes || row.comments || row.reason_not_booked || null,
          followup_at: parseDate(row.followup_at || row.followup_date || row.followup || ''),
          tags: parseTags(row.tags || ''),
          created_by: user.id,
          updated_by: user.id,
        };

        // Validate required fields
        if (!callData.phone && !callData.caller_name) {
          results.skipped++;
          results.errors.push(`Row ${rowNum}: Missing both phone and caller name`);
          continue;
        }

        const { error: insertError } = await supabase
          .from('calls')
          .insert(callData);

        if (insertError) {
          results.errors.push(`Row ${rowNum}: ${insertError.message}`);
          results.skipped++;
        } else {
          results.imported++;
        }

      } catch (rowError) {
        results.errors.push(`Row ${rowNum}: ${rowError instanceof Error ? rowError.message : 'Unknown error'}`);
        results.skipped++;
      }
    }

    // Create single audit entry for the import (ignore errors)
    if (results.imported > 0) {
      try {
        await supabase.from('call_audit').insert({
          call_id: '00000000-0000-0000-0000-000000000000', // Placeholder for bulk operation
          action: 'create',
          user_id: user.id,
          changes: {
            bulk_import: true,
            imported_count: results.imported,
            source_file: file.name
          }
        });
      } catch {
        // Ignore audit errors for bulk imports
      }
    }

    return NextResponse.json({
      imported: results.imported,
      skipped: results.skipped,
      total: rows.length,
      errors: results.errors.slice(0, 20), // Limit error messages
      message: `Successfully imported ${results.imported} of ${rows.length} calls`
    });

  } catch (error) {
    console.error('Error in POST /api/calls/import:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}

export const runtime = 'nodejs';
export const maxDuration = 60;
