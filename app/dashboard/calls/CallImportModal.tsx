'use client';

import { useState, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Upload,
  FileSpreadsheet,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Download
} from 'lucide-react';

interface CallImportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

interface ParsedRow {
  [key: string]: string;
}

interface ImportResult {
  imported: number;
  skipped: number;
  total: number;
  errors: string[];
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
    if (values.length >= 2) {
      const row: ParsedRow = {};
      headers.forEach((header, idx) => {
        row[header] = values[idx]?.trim() || '';
      });
      rows.push(row);
    }
  }
  
  return rows;
}

export default function CallImportModal({
  open,
  onOpenChange,
  onSuccess,
}: CallImportModalProps) {
  const { profile } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<ParsedRow[]>([]);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const parsed = parseCSV(text);
      setFile(selectedFile);
      setParsedData(parsed);
      setResult(null);
    };
    reader.readAsText(selectedFile);
  }, []);

  const handleImport = async () => {
    if (!file || !profile?.organization_id) return;
    
    setImporting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await fetch('/api/calls/import', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session?.access_token}`,
        },
        body: formData,
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Import failed');
      }

      setResult(data);
      
      if (data.imported > 0) {
        onSuccess();
      }
    } catch (error) {
      console.error('Import error:', error);
      setResult({
        imported: 0,
        skipped: parsedData.length,
        total: parsedData.length,
        errors: [error instanceof Error ? error.message : 'Import failed'],
      });
    } finally {
      setImporting(false);
    }
  };

  const clearFile = () => {
    setFile(null);
    setParsedData([]);
    setResult(null);
  };

  const downloadTemplate = () => {
    const headers = 'date,caller_name,phone,call_type,source,status,assigned_to,notes,followup_at,tags';
    const example = '12/1/2025,John Smith,(410) 555-1234,Phone Call,Website,Pending,Jane Doe,Interested in quote,12/3/2025,priority|commercial';
    const csv = `${headers}\n${example}`;
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'calls_import_template.csv';
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    a.remove();
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      if (!isOpen) {
        clearFile();
      }
      onOpenChange(isOpen);
    }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5 text-blue-600" />
            Import Calls from CSV
          </DialogTitle>
          <DialogDescription>
            Upload a CSV file to bulk import call records
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-4">
          {!file ? (
            <>
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                <Upload className="h-8 w-8 text-gray-400 mb-2" />
                <span className="text-sm text-gray-600">Click to upload CSV</span>
                <span className="text-xs text-gray-400 mt-1">or drag and drop</span>
                <input
                  type="file"
                  accept=".csv"
                  className="hidden"
                  onChange={handleFileSelect}
                />
              </label>

              <Button
                variant="outline"
                onClick={downloadTemplate}
                className="w-full"
              >
                <Download className="h-4 w-4 mr-2" />
                Download CSV Template
              </Button>
            </>
          ) : (
            <>
              {/* File Info */}
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <FileSpreadsheet className="h-5 w-5 text-blue-600" />
                  <div>
                    <p className="font-medium text-sm">{file.name}</p>
                    <p className="text-xs text-gray-500">{parsedData.length} rows found</p>
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={clearFile}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>

              {/* Preview */}
              {parsedData.length > 0 && !result && (
                <div>
                  <p className="font-medium text-sm mb-2">Preview (first 3 rows):</p>
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-xs border">
                      <thead>
                        <tr className="bg-gray-50">
                          <th className="px-2 py-1 text-left border-b">Name</th>
                          <th className="px-2 py-1 text-left border-b">Phone</th>
                          <th className="px-2 py-1 text-left border-b">Type</th>
                          <th className="px-2 py-1 text-left border-b">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {parsedData.slice(0, 3).map((row, i) => (
                          <tr key={i}>
                            <td className="px-2 py-1 border-b">{row.caller_name || row.name || row.customer_name || '-'}</td>
                            <td className="px-2 py-1 border-b">{row.phone || '-'}</td>
                            <td className="px-2 py-1 border-b">{row.call_type || row.type || '-'}</td>
                            <td className="px-2 py-1 border-b">{row.status || 'Pending'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Result */}
              {result && (
                <div className={`p-4 rounded-lg ${result.imported > 0 ? 'bg-green-50' : 'bg-yellow-50'}`}>
                  <div className="flex items-center gap-2 mb-2">
                    {result.imported > 0 ? (
                      <CheckCircle2 className="h-5 w-5 text-green-600" />
                    ) : (
                      <AlertCircle className="h-5 w-5 text-yellow-600" />
                    )}
                    <span className="font-medium">
                      {result.imported} of {result.total} imported
                    </span>
                  </div>
                  {result.skipped > 0 && (
                    <p className="text-sm text-gray-600">
                      {result.skipped} rows skipped
                    </p>
                  )}
                  {result.errors.length > 0 && (
                    <div className="mt-2 text-xs text-red-600 max-h-24 overflow-y-auto">
                      {result.errors.slice(0, 5).map((err, i) => (
                        <p key={i}>{err}</p>
                      ))}
                      {result.errors.length > 5 && (
                        <p>...and {result.errors.length - 5} more errors</p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  className="flex-1"
                >
                  {result ? 'Close' : 'Cancel'}
                </Button>
                {!result && (
                  <Button
                    onClick={handleImport}
                    disabled={importing || parsedData.length === 0}
                    className="flex-1 bg-blue-600 hover:bg-blue-700"
                  >
                    {importing ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Importing...
                      </>
                    ) : (
                      <>
                        <Upload className="h-4 w-4 mr-2" />
                        Import {parsedData.length} Calls
                      </>
                    )}
                  </Button>
                )}
              </div>
            </>
          )}

          {/* Column Mapping Info */}
          <div className="text-xs text-gray-500 space-y-1">
            <p className="font-medium">Supported CSV columns:</p>
            <p>date, caller_name, phone, call_type, source, status, assigned_to, notes, followup_at, tags</p>
            <p className="text-gray-400">Tags should be separated by | (pipe)</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
