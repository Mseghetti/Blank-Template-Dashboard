'use client';

import { useState, useCallback, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Upload, 
  FileSpreadsheet, 
  CheckCircle2, 
  AlertCircle, 
  Loader2,
  Trash2,
  Building2
} from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface ImportResult {
  success: number;
  failed: number;
  errors: string[];
}

interface ParsedRow {
  [key: string]: string;
}

interface Organization {
  id: string;
  name: string;
}

export default function ImportPage() {
  // Hardcoded org ID for Two Dudes Junk Removal (from Supabase)
  const TWODUDES_ORG_ID = '9785cd7d-595f-4cdf-9bd5-3fe188d0230b';
  
  const [organizations, setOrganizations] = useState<Organization[]>([
    { id: TWODUDES_ORG_ID, name: 'Two Dudes Junk Removal' }
  ]);
  const [selectedOrgId, setSelectedOrgId] = useState<string>(TWODUDES_ORG_ID);
  const [newOrgName, setNewOrgName] = useState('Two Dudes Junk Removal');
  const [creatingOrg, setCreatingOrg] = useState(false);
  
  const [cogsFile, setCogsFile] = useState<File | null>(null);
  const [bookingsFile, setBookingsFile] = useState<File | null>(null);
  const [cogsData, setCogsData] = useState<ParsedRow[]>([]);
  const [bookingsData, setBookingsData] = useState<ParsedRow[]>([]);
  const [importing, setImporting] = useState(false);
  const [cogsResult, setCogsResult] = useState<ImportResult | null>(null);
  const [bookingsResult, setBookingsResult] = useState<ImportResult | null>(null);

  // Load organizations on mount
  useEffect(() => {
    loadOrganizations();
  }, []);

  const loadOrganizations = async () => {
    const { data, error } = await supabase
      .from('organizations')
      .select('id, name')
      .order('name');
    
    if (!error && data) {
      setOrganizations(data);
      if (data.length > 0 && !selectedOrgId) {
        setSelectedOrgId(data[0].id);
      }
    }
  };

  const createOrganization = async () => {
    if (!newOrgName.trim()) return;
    setCreatingOrg(true);
    
    try {
      // Insert directly - RLS might block this, but we'll try
      const { data, error } = await supabase
        .from('organizations')
        .insert({ 
          name: newOrgName.trim(),
          slug: newOrgName.trim().toLowerCase().replace(/\s+/g, '-')
        })
        .select()
        .single();

      if (error) {
        // If RLS blocks, show manual instructions
        alert(`Could not create organization automatically.\n\nPlease run this SQL in Supabase Dashboard → SQL Editor:\n\nINSERT INTO organizations (name, slug) VALUES ('${newOrgName}', '${newOrgName.toLowerCase().replace(/\s+/g, '-')}');`);
      } else if (data) {
        setOrganizations(prev => [...prev, data]);
        setSelectedOrgId(data.id);
        setNewOrgName('');
      }
    } catch (err) {
      console.error('Error creating org:', err);
    } finally {
      setCreatingOrg(false);
    }
  };

  const parseCSV = (text: string): ParsedRow[] => {
    const lines = text.trim().split('\n');
    if (lines.length < 2) return [];
    
    const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/\s+/g, '_'));
    const rows: ParsedRow[] = [];
    
    for (let i = 1; i < lines.length; i++) {
      const values = parseCSVLine(lines[i]);
      if (values.length === headers.length) {
        const row: ParsedRow = {};
        headers.forEach((header, idx) => {
          row[header] = values[idx]?.trim() || '';
        });
        rows.push(row);
      }
    }
    
    return rows;
  };

  // Handle CSV lines with commas inside quoted fields
  const parseCSVLine = (line: string): string[] => {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        result.push(current);
        current = '';
      } else {
        current += char;
      }
    }
    result.push(current);
    return result;
  };

  const handleFileSelect = useCallback((
    e: React.ChangeEvent<HTMLInputElement>, 
    type: 'cogs' | 'bookings'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const parsed = parseCSV(text);
      
      if (type === 'cogs') {
        setCogsFile(file);
        setCogsData(parsed);
        setCogsResult(null);
      } else {
        setBookingsFile(file);
        setBookingsData(parsed);
        setBookingsResult(null);
      }
    };
    reader.readAsText(file);
  }, []);

  const importCOGS = async () => {
    if (!cogsData.length || !selectedOrgId) {
      alert('Please select an organization first');
      return;
    }
    
    setImporting(true);
    const result: ImportResult = { success: 0, failed: 0, errors: [] };
    
    for (const row of cogsData) {
      try {
        // Parse date (handle various formats)
        let entryDate = row.date;
        if (entryDate.includes('/')) {
          const parts = entryDate.split('/');
          if (parts.length === 3) {
            const [month, day, year] = parts;
            const fullYear = year.length === 2 ? `20${year}` : year;
            entryDate = `${fullYear}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
          }
        }

        const { error } = await supabase.from('daily_entries').upsert({
          organization_id: selectedOrgId,
          entry_date: entryDate,
          truck_num: parseInt(row.truck_num) || 1,
          sales_revenue: parseFloat(row.sales_revenue) || 0,
          scrap_revenue: parseFloat(row.scrap_revenue) || 0,
          total_revenue: parseFloat(row.total_revenue) || 0,
          tips: parseFloat(row.tips) || 0,
          total_jobs: parseInt(row.total_jobs) || 0,
          driver: row.driver || null,
          junk_tech: row.junk_tech || null,
          driver_hours: parseFloat(row.driver_hours) || 0,
          helper_hours: parseFloat(row.helper_hours) || 0,
          fuel_cost: parseFloat(row.fuel_cost) || 0,
          dump_runs: parseInt(row.dump_runs) || 0,
          disposal_fees: parseFloat(row.disposal_fees) || 0,
          cogs_pct: parseFloat(row.cogs_pct) || null,
          revenue_per_hour: parseFloat(row.revenue_per_hour) || null,
          notes: row.notes || null,
          is_submitted: true,
        }, {
          onConflict: 'organization_id,entry_date,truck_num'
        });

        if (error) {
          result.failed++;
          result.errors.push(`Row ${row.date}: ${error.message}`);
        } else {
          result.success++;
        }
      } catch (err) {
        result.failed++;
        result.errors.push(`Row ${row.date}: ${err instanceof Error ? err.message : 'Unknown error'}`);
      }
    }
    
    setCogsResult(result);
    setImporting(false);
  };

  const importBookings = async () => {
    if (!bookingsData.length || !selectedOrgId) {
      alert('Please select an organization first');
      return;
    }
    
    setImporting(true);
    const result: ImportResult = { success: 0, failed: 0, errors: [] };
    
    for (const row of bookingsData) {
      try {
        // Parse date
        let inquiryDate = row.date;
        if (inquiryDate.includes('/')) {
          const parts = inquiryDate.split('/');
          if (parts.length === 3) {
            let [month, day, year] = parts;
            // Handle typo like "9/8/0205" -> "9/8/2025"
            if (year === '0205') year = '2025';
            const fullYear = year.length === 2 ? `20${year}` : year;
            inquiryDate = `${fullYear}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
          }
        }

        // Parse follow-up dates
        const parseFollowupDate = (dateStr: string): string | null => {
          if (!dateStr) return null;
          if (dateStr.includes('/')) {
            const parts = dateStr.split('/');
            if (parts.length >= 2) {
              const [month, day, year = '2025'] = parts;
              const fullYear = year.length === 2 ? `20${year}` : year;
              return `${fullYear}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
            }
          }
          return dateStr;
        };

        const { error } = await supabase.from('bookings').insert({
          organization_id: selectedOrgId,
          inquiry_date: inquiryDate,
          customer_name: row.customer_name || null,
          phone: row.phone || null,
          contact_method: row.contact_method || null,
          answered_by: row.answered_by || null,
          booked: row.booked || 'Pending',
          reason_not_booked: row.reason_not_booked || null,
          followup_1_date: parseFollowupDate(row.followup_1_date),
          followup_1_outcome: row.followup_1_outcome || null,
          followup_2_date: parseFollowupDate(row.followup_2_date),
          followup_2_outcome: row.followup_2_outcome || null,
        });

        if (error) {
          result.failed++;
          result.errors.push(`${row.customer_name || row.date}: ${error.message}`);
        } else {
          result.success++;
        }
      } catch (err) {
        result.failed++;
        result.errors.push(`${row.customer_name || row.date}: ${err instanceof Error ? err.message : 'Unknown error'}`);
      }
    }
    
    setBookingsResult(result);
    setImporting(false);
  };

  const clearFile = (type: 'cogs' | 'bookings') => {
    if (type === 'cogs') {
      setCogsFile(null);
      setCogsData([]);
      setCogsResult(null);
    } else {
      setBookingsFile(null);
      setBookingsData([]);
      setBookingsResult(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Data Import</h1>
        <p className="text-gray-600 mt-1">
          Import your historical data from CSV files
        </p>
      </div>

      {/* Organization Selection */}
      <Card className="border-green-200 bg-green-50">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <Building2 className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <CardTitle>Step 1: Select Organization</CardTitle>
              <CardDescription>Choose which organization to import data into</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {organizations.length > 0 ? (
            <div>
              <Label htmlFor="org-select">Organization</Label>
              <select
                id="org-select"
                value={selectedOrgId}
                onChange={(e) => setSelectedOrgId(e.target.value)}
                className="w-full mt-1 px-3 py-2 border rounded-md"
              >
                {organizations.map(org => (
                  <option key={org.id} value={org.id}>{org.name}</option>
                ))}
              </select>
              <p className="text-xs text-gray-500 mt-1">
                Selected ID: <code className="bg-gray-200 px-1 rounded">{selectedOrgId}</code>
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="p-4 bg-yellow-100 rounded-lg">
                <p className="text-sm text-yellow-800">
                  <strong>No organizations found.</strong> You need to create one first.
                </p>
              </div>
              
              <div className="flex gap-2">
                <Input
                  placeholder="Organization name"
                  value={newOrgName}
                  onChange={(e) => setNewOrgName(e.target.value)}
                />
                <Button 
                  onClick={createOrganization}
                  disabled={creatingOrg || !newOrgName.trim()}
                  className="bg-green-600 hover:bg-green-700"
                >
                  {creatingOrg ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Create'}
                </Button>
              </div>
              
              <div className="p-3 bg-gray-100 rounded-lg">
                <p className="text-xs text-gray-600 mb-2">
                  If the button doesn't work, run this in <strong>Supabase Dashboard → SQL Editor</strong>:
                </p>
                <code className="text-xs bg-white p-2 rounded block overflow-x-auto">
                  INSERT INTO organizations (name, slug) VALUES ('Two Dudes Junk Removal', 'twodudes') RETURNING id;
                </code>
                <p className="text-xs text-gray-500 mt-2">
                  Then refresh this page.
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Import Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* COGS Import */}
        <Card className={!selectedOrgId ? 'opacity-50 pointer-events-none' : ''}>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <FileSpreadsheet className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <CardTitle>Daily COGS Data</CardTitle>
                <CardDescription>Import daily revenue and cost entries</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {!cogsFile ? (
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                <Upload className="h-8 w-8 text-gray-400 mb-2" />
                <span className="text-sm text-gray-600">Click to upload CSV</span>
                <input
                  type="file"
                  accept=".csv"
                  className="hidden"
                  onChange={(e) => handleFileSelect(e, 'cogs')}
                />
              </label>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <FileSpreadsheet className="h-5 w-5 text-green-600" />
                    <div>
                      <p className="font-medium text-sm">{cogsFile.name}</p>
                      <p className="text-xs text-gray-500">{cogsData.length} rows found</p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => clearFile('cogs')}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>

                {/* Preview */}
                {cogsData.length > 0 && (
                  <div className="text-sm">
                    <p className="font-medium mb-2">Preview (first 3 rows):</p>
                    <div className="overflow-x-auto">
                      <table className="min-w-full text-xs">
                        <thead>
                          <tr className="border-b">
                            <th className="px-2 py-1 text-left">Date</th>
                            <th className="px-2 py-1 text-left">Driver</th>
                            <th className="px-2 py-1 text-right">Revenue</th>
                            <th className="px-2 py-1 text-right">Jobs</th>
                          </tr>
                        </thead>
                        <tbody>
                          {cogsData.slice(0, 3).map((row, i) => (
                            <tr key={i} className="border-b">
                              <td className="px-2 py-1">{row.date}</td>
                              <td className="px-2 py-1">{row.driver}</td>
                              <td className="px-2 py-1 text-right">${row.total_revenue}</td>
                              <td className="px-2 py-1 text-right">{row.total_jobs}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Result */}
                {cogsResult && (
                  <div className={`p-3 rounded-lg ${cogsResult.failed > 0 ? 'bg-yellow-50' : 'bg-green-50'}`}>
                    <div className="flex items-center gap-2 mb-2">
                      {cogsResult.failed > 0 ? (
                        <AlertCircle className="h-4 w-4 text-yellow-600" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4 text-green-600" />
                      )}
                      <span className="font-medium text-sm">
                        {cogsResult.success} imported, {cogsResult.failed} failed
                      </span>
                    </div>
                    {cogsResult.errors.length > 0 && (
                      <div className="text-xs text-red-600 max-h-20 overflow-y-auto">
                        {cogsResult.errors.slice(0, 5).map((err, i) => (
                          <p key={i}>{err}</p>
                        ))}
                        {cogsResult.errors.length > 5 && (
                          <p>...and {cogsResult.errors.length - 5} more errors</p>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <Button
                  onClick={importCOGS}
                  disabled={importing || cogsData.length === 0 || !selectedOrgId}
                  className="w-full bg-green-600 hover:bg-green-700"
                >
                  {importing ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Importing...
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4 mr-2" />
                      Import {cogsData.length} Entries
                    </>
                  )}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Bookings Import */}
        <Card className={!selectedOrgId ? 'opacity-50 pointer-events-none' : ''}>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <FileSpreadsheet className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <CardTitle>Bookings / Leads Data</CardTitle>
                <CardDescription>Import call center lead tracking</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {!bookingsFile ? (
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                <Upload className="h-8 w-8 text-gray-400 mb-2" />
                <span className="text-sm text-gray-600">Click to upload CSV</span>
                <input
                  type="file"
                  accept=".csv"
                  className="hidden"
                  onChange={(e) => handleFileSelect(e, 'bookings')}
                />
              </label>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <FileSpreadsheet className="h-5 w-5 text-blue-600" />
                    <div>
                      <p className="font-medium text-sm">{bookingsFile.name}</p>
                      <p className="text-xs text-gray-500">{bookingsData.length} rows found</p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => clearFile('bookings')}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>

                {/* Preview */}
                {bookingsData.length > 0 && (
                  <div className="text-sm">
                    <p className="font-medium mb-2">Preview (first 3 rows):</p>
                    <div className="overflow-x-auto">
                      <table className="min-w-full text-xs">
                        <thead>
                          <tr className="border-b">
                            <th className="px-2 py-1 text-left">Date</th>
                            <th className="px-2 py-1 text-left">Customer</th>
                            <th className="px-2 py-1 text-left">Booked</th>
                            <th className="px-2 py-1 text-left">By</th>
                          </tr>
                        </thead>
                        <tbody>
                          {bookingsData.slice(0, 3).map((row, i) => (
                            <tr key={i} className="border-b">
                              <td className="px-2 py-1">{row.date}</td>
                              <td className="px-2 py-1">{row.customer_name}</td>
                              <td className="px-2 py-1">
                                <Badge variant={row.booked === 'Yes' ? 'default' : 'secondary'}>
                                  {row.booked}
                                </Badge>
                              </td>
                              <td className="px-2 py-1">{row.answered_by}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Result */}
                {bookingsResult && (
                  <div className={`p-3 rounded-lg ${bookingsResult.failed > 0 ? 'bg-yellow-50' : 'bg-green-50'}`}>
                    <div className="flex items-center gap-2 mb-2">
                      {bookingsResult.failed > 0 ? (
                        <AlertCircle className="h-4 w-4 text-yellow-600" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4 text-green-600" />
                      )}
                      <span className="font-medium text-sm">
                        {bookingsResult.success} imported, {bookingsResult.failed} failed
                      </span>
                    </div>
                    {bookingsResult.errors.length > 0 && (
                      <div className="text-xs text-red-600 max-h-20 overflow-y-auto">
                        {bookingsResult.errors.slice(0, 5).map((err, i) => (
                          <p key={i}>{err}</p>
                        ))}
                        {bookingsResult.errors.length > 5 && (
                          <p>...and {bookingsResult.errors.length - 5} more errors</p>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <Button
                  onClick={importBookings}
                  disabled={importing || bookingsData.length === 0 || !selectedOrgId}
                  className="w-full bg-blue-600 hover:bg-blue-700"
                >
                  {importing ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Importing...
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4 mr-2" />
                      Import {bookingsData.length} Leads
                    </>
                  )}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Instructions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">CSV Format Requirements</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-medium text-green-700 mb-2">Daily COGS CSV Columns:</h4>
              <code className="text-xs bg-gray-100 p-2 rounded block overflow-x-auto">
                date, truck_num, sales_revenue, scrap_revenue, total_revenue, tips, total_jobs, driver, junk_tech, driver_hours, helper_hours, fuel_cost, dump_runs, disposal_fees, cogs_pct, revenue_per_hour, notes
              </code>
            </div>
            <div>
              <h4 className="font-medium text-blue-700 mb-2">Bookings CSV Columns:</h4>
              <code className="text-xs bg-gray-100 p-2 rounded block overflow-x-auto">
                date, customer_name, phone, contact_method, answered_by, booked, reason_not_booked, followup_1_date, followup_1_outcome, followup_2_date, followup_2_outcome
              </code>
            </div>
          </div>
          
          <div className="flex items-start gap-2 p-3 bg-yellow-50 rounded-lg">
            <AlertCircle className="h-4 w-4 text-yellow-600 mt-0.5" />
            <div className="text-sm text-yellow-800">
              <strong>Note:</strong> Dates should be in M/D/YYYY or YYYY-MM-DD format. 
              Existing entries with the same date and truck number will be updated (upserted).
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
