'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader, DataCard } from '@/components/ops';
import {
  User,
  Building2,
  DollarSign,
  Target,
  Users,
  Bell,
  Shield,
  Save,
  Loader2,
  Mail,
  Phone,
  MapPin,
  Globe,
  Clock,
  Percent,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  UserPlus,
  Settings as SettingsIcon,
  Upload,
  FileSpreadsheet,
  Trash2,
} from 'lucide-react';

interface OrganizationSettings {
  id: string;
  name: string;
  slug: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  zip_code: string | null;
  website: string | null;
  lead_tech_rate: number;
  junk_tech_rate: number;
  target_cogs_excellent: number;
  target_cogs_good: number;
  target_rph_excellent: number;
  target_rph_good: number;
  target_close_rate: number;
  commission_rate: number;
  commission_type: string;
  default_shift_start: string;
  default_shift_end: string;
  timezone: string;
}

interface UserProfile {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  role: string;
  is_active: boolean;
  notification_email: boolean;
  notification_sms: boolean;
}

interface TeamMember {
  id: string;
  email: string;
  full_name: string | null;
  role: string;
  is_active: boolean;
  created_at: string;
}

export default function SettingsPage() {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('profile');
  
  // Data states
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [orgSettings, setOrgSettings] = useState<OrganizationSettings | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  
  // Form states
  const [profileForm, setProfileForm] = useState({
    full_name: '',
    phone: '',
    notification_email: true,
    notification_sms: false,
  });
  
  const [orgForm, setOrgForm] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
    city: '',
    state: '',
    zip_code: '',
    website: '',
  });
  
  const [ratesForm, setRatesForm] = useState({
    lead_tech_rate: 22,
    junk_tech_rate: 18,
    commission_rate: 22,
    default_shift_start: '07:30',
    default_shift_end: '15:30',
  });
  
  const [targetsForm, setTargetsForm] = useState({
    target_cogs_excellent: 35,
    target_cogs_good: 40,
    target_rph_excellent: 115,
    target_rph_good: 100,
    target_close_rate: 70,
  });

  // Import state
  const [cogsFile, setCogsFile] = useState<File | null>(null);
  const [cogsData, setCogsData] = useState<any[]>([]);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{ success: number; failed: number; errors: string[] } | null>(null);

  // Check role permissions
  const isAdminOrOwner = profile?.role === 'admin' || profile?.role === 'owner';
  const isManagerOrAbove = isAdminOrOwner || profile?.role === 'manager';

  useEffect(() => {
    if (profile?.organization_id) {
      loadData();
    }
  }, [profile?.organization_id]);

  const loadData = async () => {
    if (!profile?.organization_id) return;
    setLoading(true);

    try {
      // Load user profile
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('*')
        .eq('id', profile.id)
        .single();

      if (!userError && userData) {
        setUserProfile(userData);
        setProfileForm({
          full_name: userData.full_name || '',
          phone: userData.phone || '',
          notification_email: userData.notification_email ?? true,
          notification_sms: userData.notification_sms ?? false,
        });
      }

      // Load organization settings (for managers and above)
      if (isManagerOrAbove) {
        const { data: orgData, error: orgError } = await supabase
          .from('organizations')
          .select('*')
          .eq('id', profile.organization_id)
          .single();

        if (!orgError && orgData) {
          setOrgSettings(orgData);
          setOrgForm({
            name: orgData.name || '',
            phone: orgData.phone || '',
            email: orgData.email || '',
            address: orgData.address || '',
            city: orgData.city || '',
            state: orgData.state || '',
            zip_code: orgData.zip_code || '',
            website: orgData.website || '',
          });
          setRatesForm({
            lead_tech_rate: orgData.lead_tech_rate || 22,
            junk_tech_rate: orgData.junk_tech_rate || 18,
            commission_rate: orgData.commission_rate || 22,
            default_shift_start: orgData.default_shift_start || '07:30',
            default_shift_end: orgData.default_shift_end || '15:30',
          });
          setTargetsForm({
            target_cogs_excellent: orgData.target_cogs_excellent || 35,
            target_cogs_good: orgData.target_cogs_good || 40,
            target_rph_excellent: orgData.target_rph_excellent || 115,
            target_rph_good: orgData.target_rph_good || 100,
            target_close_rate: orgData.target_close_rate || 70,
          });
        }

        // Load team members
        const { data: teamData, error: teamError } = await supabase
          .from('users')
          .select('id, email, full_name, role, is_active, created_at')
          .eq('organization_id', profile.organization_id)
          .order('created_at', { ascending: true });

        if (!teamError && teamData) {
          setTeamMembers(teamData);
        }
      }
    } catch (error) {
      console.error('Error loading settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveProfile = async () => {
    if (!profile?.id) return;
    setSaving(true);

    try {
      const { error } = await supabase
        .from('users')
        .update({
          full_name: profileForm.full_name || null,
          phone: profileForm.phone || null,
          notification_email: profileForm.notification_email,
          notification_sms: profileForm.notification_sms,
        })
        .eq('id', profile.id);

      if (error) throw error;
      alert('Profile updated successfully!');
    } catch (error) {
      console.error('Error saving profile:', error);
      alert('Failed to save profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const saveOrgInfo = async () => {
    if (!profile?.organization_id || !isAdminOrOwner) return;
    setSaving(true);

    try {
      const { error } = await supabase
        .from('organizations')
        .update({
          name: orgForm.name,
          phone: orgForm.phone || null,
          email: orgForm.email || null,
          address: orgForm.address || null,
          city: orgForm.city || null,
          state: orgForm.state || null,
          zip_code: orgForm.zip_code || null,
          website: orgForm.website || null,
        })
        .eq('id', profile.organization_id);

      if (error) throw error;
      alert('Organization info updated successfully!');
    } catch (error) {
      console.error('Error saving organization:', error);
      alert('Failed to save organization info. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const saveRates = async () => {
    if (!profile?.organization_id || !isAdminOrOwner) return;
    setSaving(true);

    try {
      const { error } = await supabase
        .from('organizations')
        .update({
          lead_tech_rate: ratesForm.lead_tech_rate,
          junk_tech_rate: ratesForm.junk_tech_rate,
          commission_rate: ratesForm.commission_rate,
          default_shift_start: ratesForm.default_shift_start,
          default_shift_end: ratesForm.default_shift_end,
        })
        .eq('id', profile.organization_id);

      if (error) throw error;
      alert('Rates updated successfully!');
    } catch (error) {
      console.error('Error saving rates:', error);
      alert('Failed to save rates. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const saveTargets = async () => {
    if (!profile?.organization_id || !isAdminOrOwner) return;
    setSaving(true);

    try {
      const { error } = await supabase
        .from('organizations')
        .update({
          target_cogs_excellent: targetsForm.target_cogs_excellent,
          target_cogs_good: targetsForm.target_cogs_good,
          target_rph_excellent: targetsForm.target_rph_excellent,
          target_rph_good: targetsForm.target_rph_good,
          target_close_rate: targetsForm.target_close_rate,
        })
        .eq('id', profile.organization_id);

      if (error) throw error;
      alert('Targets updated successfully!');
    } catch (error) {
      console.error('Error saving targets:', error);
      alert('Failed to save targets. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const updateUserRole = async (userId: string, newRole: string) => {
    if (!isAdminOrOwner) return;

    try {
      const { error } = await supabase
        .from('users')
        .update({ role: newRole })
        .eq('id', userId);

      if (error) throw error;
      
      // Reload team members
      loadData();
      alert('User role updated successfully!');
    } catch (error) {
      console.error('Error updating user role:', error);
      alert('Failed to update user role. Please try again.');
    }
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'owner':
        return 'bg-purple-100 text-purple-700 border-purple-200';
      case 'admin':
        return 'bg-red-100 text-red-700 border-red-200';
      case 'manager':
        return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'Truck Crew':
        return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  // CSV parsing helpers
  const parseCSV = (text: string) => {
    const lines = text.trim().split('\n');
    if (lines.length < 2) return [];
    const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/\s+/g, '_'));
    const rows: any[] = [];
    for (let i = 1; i < lines.length; i++) {
      const values = parseCSVLine(lines[i]);
      if (values.length === headers.length) {
        const row: any = {};
        headers.forEach((header, idx) => {
          row[header] = values[idx]?.trim() || '';
        });
        rows.push(row);
      }
    }
    return rows;
  };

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

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const parsed = parseCSV(text);
      setCogsFile(file);
      setCogsData(parsed);
      setImportResult(null);
    };
    reader.readAsText(file);
  };

  const importCOGS = async () => {
    if (!cogsData.length || !profile?.organization_id) return;
    setImporting(true);
    const result = { success: 0, failed: 0, errors: [] as string[] };

    for (const row of cogsData) {
      try {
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
          organization_id: profile.organization_id,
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
          is_submitted: true,
        }, { onConflict: 'organization_id,entry_date,truck_num' });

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
    setImportResult(result);
    setImporting(false);
  };

  const clearFile = () => {
    setCogsFile(null);
    setCogsData([]);
    setImportResult(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-slate-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        subtitle="Manage your profile and organization settings"
        badge={
          <Badge className={getRoleBadgeColor(profile?.role || '')}>
            {profile?.role?.charAt(0).toUpperCase() + (profile?.role?.slice(1) || '')}
          </Badge>
        }
      />

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="bg-slate-100 p-1">
          <TabsTrigger value="profile" className="gap-2">
            <User className="w-4 h-4" />
            My Profile
          </TabsTrigger>
          {isManagerOrAbove && (
            <TabsTrigger value="team" className="gap-2">
              <Users className="w-4 h-4" />
              Team
            </TabsTrigger>
          )}
          {isAdminOrOwner && (
            <>
              <TabsTrigger value="organization" className="gap-2">
                <Building2 className="w-4 h-4" />
                Organization
              </TabsTrigger>
              <TabsTrigger value="rates" className="gap-2">
                <DollarSign className="w-4 h-4" />
                Rates
              </TabsTrigger>
              <TabsTrigger value="targets" className="gap-2">
                <Target className="w-4 h-4" />
                Targets
              </TabsTrigger>
              <TabsTrigger value="import" className="gap-2">
                <Upload className="w-4 h-4" />
                Import
              </TabsTrigger>
            </>
          )}
        </TabsList>

        {/* Profile Tab - Everyone */}
        <TabsContent value="profile" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Personal Information */}
            <DataCard title="Personal Information" subtitle="Update your profile details">
              <div className="space-y-4">
                <div>
                  <Label className="text-xs text-slate-500">Full Name</Label>
                  <Input
                    className="mt-1.5"
                    value={profileForm.full_name}
                    onChange={(e) => setProfileForm(prev => ({ ...prev, full_name: e.target.value }))}
                    placeholder="Your full name"
                  />
                </div>
                <div>
                  <Label className="text-xs text-slate-500">Email</Label>
                  <Input
                    className="mt-1.5 bg-slate-50"
                    value={userProfile?.email || ''}
                    disabled
                    placeholder="Email address"
                  />
                  <p className="text-xs text-slate-400 mt-1">Contact an admin to change your email</p>
                </div>
                <div>
                  <Label className="text-xs text-slate-500">Phone Number</Label>
                  <Input
                    className="mt-1.5"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm(prev => ({ ...prev, phone: e.target.value }))}
                    placeholder="(555) 123-4567"
                  />
                </div>
                <Button onClick={saveProfile} disabled={saving} className="w-full bg-emerald-600 hover:bg-emerald-700">
                  {saving ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Saving...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <Save className="w-4 h-4" />
                      Save Profile
                    </span>
                  )}
                </Button>
              </div>
            </DataCard>

            {/* Notification Preferences */}
            <DataCard title="Notifications" subtitle="Manage how you receive updates">
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4 text-slate-500" />
                      <Label className="text-sm font-medium">Email Notifications</Label>
                    </div>
                    <p className="text-xs text-slate-500">Receive updates via email</p>
                  </div>
                  <Switch
                    checked={profileForm.notification_email}
                    onCheckedChange={(checked) => setProfileForm(prev => ({ ...prev, notification_email: checked }))}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-slate-500" />
                      <Label className="text-sm font-medium">SMS Notifications</Label>
                    </div>
                    <p className="text-xs text-slate-500">Receive updates via text message</p>
                  </div>
                  <Switch
                    checked={profileForm.notification_sms}
                    onCheckedChange={(checked) => setProfileForm(prev => ({ ...prev, notification_sms: checked }))}
                  />
                </div>
                <div className="pt-4 border-t">
                  <div className="flex items-center gap-2 mb-2">
                    <Shield className="w-4 h-4 text-slate-500" />
                    <Label className="text-sm font-medium">Your Role</Label>
                  </div>
                  <Badge className={`${getRoleBadgeColor(profile?.role || '')} text-sm px-3 py-1`}>
                    {profile?.role?.charAt(0).toUpperCase() + (profile?.role?.slice(1) || '')}
                  </Badge>
                  <p className="text-xs text-slate-500 mt-2">
                    {profile?.role === 'owner' || profile?.role === 'admin' 
                      ? 'Full access to all features and settings'
                      : profile?.role === 'manager'
                        ? 'Can manage team and view reports'
                        : 'Limited access to daily operations'}
                  </p>
                </div>
              </div>
            </DataCard>
          </div>
        </TabsContent>

        {/* Team Tab - Managers and above */}
        {isManagerOrAbove && (
          <TabsContent value="team" className="space-y-6">
            <DataCard 
              title="Team Members" 
              subtitle={`${teamMembers.length} member${teamMembers.length !== 1 ? 's' : ''} in your organization`}
            >
              <div className="divide-y divide-slate-100">
                {teamMembers.map((member) => (
                  <div key={member.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center">
                          <User className="w-5 h-5 text-slate-500" />
                        </div>
                        <div>
                          <p className="font-medium text-slate-900">
                            {member.full_name || member.email}
                          </p>
                          <p className="text-sm text-slate-500">{member.email}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {!member.is_active && (
                          <Badge variant="outline" className="text-red-600 border-red-200">
                            Inactive
                          </Badge>
                        )}
                        {isAdminOrOwner && member.id !== profile?.id ? (
                          <select
                            value={member.role}
                            onChange={(e) => updateUserRole(member.id, e.target.value)}
                            className="text-sm border border-slate-200 rounded-md px-2 py-1 bg-white"
                          >
                            <option value="crew">Crew</option>
                            <option value="manager">Manager</option>
                            <option value="admin">Admin</option>
                            <option value="owner">Owner</option>
                          </select>
                        ) : (
                          <Badge className={getRoleBadgeColor(member.role)}>
                            {member.role.charAt(0).toUpperCase() + member.role.slice(1)}
                            {member.id === profile?.id && ' (You)'}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              
              {isAdminOrOwner && (
                <div className="mt-6 pt-6 border-t border-slate-100">
                  <p className="text-sm text-slate-500 mb-3">
                    To add new team members, have them register with the same organization name.
                  </p>
                </div>
              )}
            </DataCard>

            {/* Role Permissions Info */}
            <DataCard title="Role Permissions" subtitle="What each role can access">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 bg-purple-50 rounded-lg border border-purple-100">
                  <Badge className="bg-purple-100 text-purple-700 mb-2">Owner</Badge>
                  <ul className="text-xs text-slate-600 space-y-1">
                    <li>• Full system access</li>
                    <li>• Manage all settings</li>
                    <li>• User management</li>
                    <li>• Billing access</li>
                  </ul>
                </div>
                <div className="p-4 bg-red-50 rounded-lg border border-red-100">
                  <Badge className="bg-red-100 text-red-700 mb-2">Admin</Badge>
                  <ul className="text-xs text-slate-600 space-y-1">
                    <li>• Full system access</li>
                    <li>• Manage settings</li>
                    <li>• User management</li>
                    <li>• View all reports</li>
                  </ul>
                </div>
                <div className="p-4 bg-blue-50 rounded-lg border border-blue-100">
                  <Badge className="bg-blue-100 text-blue-700 mb-2">Manager</Badge>
                  <ul className="text-xs text-slate-600 space-y-1">
                    <li>• View team members</li>
                    <li>• KPIs & reports</li>
                    <li>• Bookings access</li>
                    <li>• Cannot edit settings</li>
                  </ul>
                </div>
                <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-100">
                  <Badge className="bg-emerald-100 text-emerald-700 mb-2">Crew</Badge>
                  <ul className="text-xs text-slate-600 space-y-1">
                    <li>• Dashboard access</li>
                    <li>• Daily entry</li>
                    <li>• Call log access</li>
                    <li>• Profile settings</li>
                  </ul>
                </div>
              </div>
            </DataCard>
          </TabsContent>
        )}

        {/* Organization Tab - Admins/Owners only */}
        {isAdminOrOwner && (
          <TabsContent value="organization" className="space-y-6">
            <DataCard title="Company Information" subtitle="Your organization's public details">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <Label className="text-xs text-slate-500">Company Name</Label>
                  <Input
                    className="mt-1.5"
                    value={orgForm.name}
                    onChange={(e) => setOrgForm(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Two Dudes Junk Removal"
                  />
                </div>
                <div>
                  <Label className="text-xs text-slate-500">Phone</Label>
                  <Input
                    className="mt-1.5"
                    value={orgForm.phone}
                    onChange={(e) => setOrgForm(prev => ({ ...prev, phone: e.target.value }))}
                    placeholder="(555) 123-4567"
                  />
                </div>
                <div>
                  <Label className="text-xs text-slate-500">Email</Label>
                  <Input
                    className="mt-1.5"
                    value={orgForm.email}
                    onChange={(e) => setOrgForm(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="info@twodudesjunk.com"
                  />
                </div>
                <div className="md:col-span-2">
                  <Label className="text-xs text-slate-500">Street Address</Label>
                  <Input
                    className="mt-1.5"
                    value={orgForm.address}
                    onChange={(e) => setOrgForm(prev => ({ ...prev, address: e.target.value }))}
                    placeholder="123 Main Street"
                  />
                </div>
                <div>
                  <Label className="text-xs text-slate-500">City</Label>
                  <Input
                    className="mt-1.5"
                    value={orgForm.city}
                    onChange={(e) => setOrgForm(prev => ({ ...prev, city: e.target.value }))}
                    placeholder="Charlotte"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs text-slate-500">State</Label>
                    <Input
                      className="mt-1.5"
                      value={orgForm.state}
                      onChange={(e) => setOrgForm(prev => ({ ...prev, state: e.target.value }))}
                      placeholder="NC"
                    />
                  </div>
                  <div>
                    <Label className="text-xs text-slate-500">ZIP Code</Label>
                    <Input
                      className="mt-1.5"
                      value={orgForm.zip_code}
                      onChange={(e) => setOrgForm(prev => ({ ...prev, zip_code: e.target.value }))}
                      placeholder="28202"
                    />
                  </div>
                </div>
                <div className="md:col-span-2">
                  <Label className="text-xs text-slate-500">Website</Label>
                  <Input
                    className="mt-1.5"
                    value={orgForm.website}
                    onChange={(e) => setOrgForm(prev => ({ ...prev, website: e.target.value }))}
                    placeholder="https://twodudesjunk.com"
                  />
                </div>
              </div>
              <Button onClick={saveOrgInfo} disabled={saving} className="w-full mt-6 bg-emerald-600 hover:bg-emerald-700">
                {saving ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Saving...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <Save className="w-4 h-4" />
                    Save Organization Info
                  </span>
                )}
              </Button>
            </DataCard>
          </TabsContent>
        )}

        {/* Rates Tab - Admins/Owners only */}
        {isAdminOrOwner && (
          <TabsContent value="rates" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Labor Rates */}
              <DataCard title="Labor Rates" subtitle="Hourly rates for COGS calculations">
                <div className="space-y-4">
                  <div>
                    <Label className="text-xs text-slate-500">Lead Tech Rate ($/hour)</Label>
                    <div className="relative mt-1.5">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
                      <Input
                        type="number"
                        step="0.01"
                        className="pl-7"
                        value={ratesForm.lead_tech_rate || ''}
                        onChange={(e) => setRatesForm(prev => ({ ...prev, lead_tech_rate: parseFloat(e.target.value) || 0 }))}
                        placeholder="22.00"
                      />
                    </div>
                    <p className="text-xs text-slate-400 mt-1">Used for driver/lead tech labor cost</p>
                  </div>
                  <div>
                    <Label className="text-xs text-slate-500">Junk Tech Rate ($/hour)</Label>
                    <div className="relative mt-1.5">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
                      <Input
                        type="number"
                        step="0.01"
                        className="pl-7"
                        value={ratesForm.junk_tech_rate || ''}
                        onChange={(e) => setRatesForm(prev => ({ ...prev, junk_tech_rate: parseFloat(e.target.value) || 0 }))}
                        placeholder="18.00"
                      />
                    </div>
                    <p className="text-xs text-slate-400 mt-1">Used for helper labor cost</p>
                  </div>
                  <div>
                    <Label className="text-xs text-slate-500">Commission Rate (%)</Label>
                    <div className="relative mt-1.5">
                      <Input
                        type="number"
                        step="0.1"
                        className="pr-8"
                        value={ratesForm.commission_rate || ''}
                        onChange={(e) => setRatesForm(prev => ({ ...prev, commission_rate: parseFloat(e.target.value) || 0 }))}
                        placeholder="22"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">%</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">22% of RPH = hourly wage earned</p>
                  </div>
                </div>
              </DataCard>

              {/* Default Shift Times */}
              <DataCard title="Default Shift Times" subtitle="Pre-filled on daily entry">
                <div className="space-y-4">
                  <div>
                    <Label className="text-xs text-slate-500">Default Shift Start</Label>
                    <Input
                      type="time"
                      className="mt-1.5"
                      value={ratesForm.default_shift_start}
                      onChange={(e) => setRatesForm(prev => ({ ...prev, default_shift_start: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label className="text-xs text-slate-500">Default Shift End</Label>
                    <Input
                      type="time"
                      className="mt-1.5"
                      value={ratesForm.default_shift_end}
                      onChange={(e) => setRatesForm(prev => ({ ...prev, default_shift_end: e.target.value }))}
                    />
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <p className="text-sm text-slate-600">
                      Default shift duration:{' '}
                      <span className="font-semibold">
                        {(() => {
                          const [startH, startM] = ratesForm.default_shift_start.split(':').map(Number);
                          const [endH, endM] = ratesForm.default_shift_end.split(':').map(Number);
                          let diff = (endH * 60 + endM) - (startH * 60 + startM);
                          if (diff < 0) diff += 24 * 60;
                          return (diff / 60).toFixed(1);
                        })()}
                      </span> hours
                    </p>
                  </div>
                </div>
              </DataCard>
            </div>
            
            <Button onClick={saveRates} disabled={saving} className="bg-emerald-600 hover:bg-emerald-700">
              {saving ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Save className="w-4 h-4" />
                  Save Rates
                </span>
              )}
            </Button>
          </TabsContent>
        )}

        {/* Targets Tab - Admins/Owners only */}
        {isAdminOrOwner && (
          <TabsContent value="targets" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* COGS Targets */}
              <DataCard title="COGS % Targets" subtitle="Performance thresholds for daily entry">
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1.5">
                      <CheckCircle className="w-4 h-4 text-emerald-500" />
                      <Label className="text-xs text-slate-500">Excellent (✅ "There we go!")</Label>
                    </div>
                    <div className="relative">
                      <Input
                        type="number"
                        step="0.1"
                        className="pr-8"
                        value={targetsForm.target_cogs_excellent || ''}
                        onChange={(e) => setTargetsForm(prev => ({ ...prev, target_cogs_excellent: parseFloat(e.target.value) || 0 }))}
                        placeholder="35"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">%</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">Below this = excellent performance</p>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1.5">
                      <TrendingUp className="w-4 h-4 text-emerald-500" />
                      <Label className="text-xs text-slate-500">Good (👍 "Great!")</Label>
                    </div>
                    <div className="relative">
                      <Input
                        type="number"
                        step="0.1"
                        className="pr-8"
                        value={targetsForm.target_cogs_good || ''}
                        onChange={(e) => setTargetsForm(prev => ({ ...prev, target_cogs_good: parseFloat(e.target.value) || 0 }))}
                        placeholder="40"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">%</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">Below this = good, above = needs improvement</p>
                  </div>
                </div>
              </DataCard>

              {/* RPH Targets */}
              <DataCard title="Revenue Per Hour Targets" subtitle="Performance thresholds for daily entry">
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1.5">
                      <CheckCircle className="w-4 h-4 text-emerald-500" />
                      <Label className="text-xs text-slate-500">Excellent (✅ "LET'S GO!")</Label>
                    </div>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
                      <Input
                        type="number"
                        step="1"
                        className="pl-7"
                        value={targetsForm.target_rph_excellent || ''}
                        onChange={(e) => setTargetsForm(prev => ({ ...prev, target_rph_excellent: parseFloat(e.target.value) || 0 }))}
                        placeholder="115"
                      />
                    </div>
                    <p className="text-xs text-slate-400 mt-1">Above this = excellent performance</p>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1.5">
                      <TrendingUp className="w-4 h-4 text-emerald-500" />
                      <Label className="text-xs text-slate-500">Good (👍 "Great!")</Label>
                    </div>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
                      <Input
                        type="number"
                        step="1"
                        className="pl-7"
                        value={targetsForm.target_rph_good || ''}
                        onChange={(e) => setTargetsForm(prev => ({ ...prev, target_rph_good: parseFloat(e.target.value) || 0 }))}
                        placeholder="100"
                      />
                    </div>
                    <p className="text-xs text-slate-400 mt-1">Above this = good, below = needs improvement</p>
                  </div>
                </div>
              </DataCard>

              {/* Close Rate Target */}
              <DataCard title="Close Rate Target" subtitle="Estimate conversion goal">
                <div className="space-y-4">
                  <div>
                    <Label className="text-xs text-slate-500">Target Close Rate (%)</Label>
                    <div className="relative mt-1.5">
                      <Input
                        type="number"
                        step="1"
                        className="pr-8"
                        value={targetsForm.target_close_rate || ''}
                        onChange={(e) => setTargetsForm(prev => ({ ...prev, target_close_rate: parseFloat(e.target.value) || 0 }))}
                        placeholder="70"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">%</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">Goal for estimates closed / estimates visited</p>
                  </div>
                </div>
              </DataCard>
            </div>
            
            <Button onClick={saveTargets} disabled={saving} className="bg-emerald-600 hover:bg-emerald-700">
              {saving ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Save className="w-4 h-4" />
                  Save Targets
                </span>
              )}
            </Button>
          </TabsContent>
        )}

        {/* Import Tab - Admins/Owners only */}
        {isAdminOrOwner && (
          <TabsContent value="import" className="space-y-6">
            <DataCard title="Import Daily COGS Data" subtitle="Upload CSV files to import historical data">
              <div className="space-y-4">
                {!cogsFile ? (
                  <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-slate-300 rounded-lg cursor-pointer hover:bg-slate-50 transition-colors">
                    <Upload className="h-8 w-8 text-slate-400 mb-2" />
                    <span className="text-sm text-slate-600">Click to upload CSV</span>
                    <input
                      type="file"
                      accept=".csv"
                      className="hidden"
                      onChange={handleFileSelect}
                    />
                  </label>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <FileSpreadsheet className="h-5 w-5 text-emerald-600" />
                        <div>
                          <p className="font-medium text-sm">{cogsFile.name}</p>
                          <p className="text-xs text-slate-500">{cogsData.length} rows found</p>
                        </div>
                      </div>
                      <Button variant="ghost" size="sm" onClick={clearFile}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>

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

                    {importResult && (
                      <div className={`p-3 rounded-lg ${importResult.failed > 0 ? 'bg-amber-50' : 'bg-emerald-50'}`}>
                        <div className="flex items-center gap-2 mb-2">
                          {importResult.failed > 0 ? (
                            <AlertTriangle className="h-4 w-4 text-amber-600" />
                          ) : (
                            <CheckCircle className="h-4 w-4 text-emerald-600" />
                          )}
                          <span className="font-medium text-sm">
                            {importResult.success} imported, {importResult.failed} failed
                          </span>
                        </div>
                        {importResult.errors.length > 0 && (
                          <div className="text-xs text-red-600 max-h-20 overflow-y-auto">
                            {importResult.errors.slice(0, 5).map((err, i) => (
                              <p key={i}>{err}</p>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    <Button
                      onClick={importCOGS}
                      disabled={importing || cogsData.length === 0}
                      className="w-full bg-emerald-600 hover:bg-emerald-700"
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

                <div className="p-4 bg-slate-50 rounded-lg">
                  <h4 className="font-medium text-sm text-slate-700 mb-2">CSV Column Format:</h4>
                  <code className="text-xs bg-white p-2 rounded block overflow-x-auto text-slate-600">
                    date, truck_num, sales_revenue, scrap_revenue, total_revenue, tips, total_jobs, driver, junk_tech, driver_hours, helper_hours, fuel_cost, dump_runs, disposal_fees
                  </code>
                  <p className="text-xs text-slate-500 mt-2">
                    Dates can be M/D/YYYY or YYYY-MM-DD format. Existing entries will be updated.
                  </p>
                </div>
              </div>
            </DataCard>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
