'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { PageHeader, DataCard } from '@/components/ops';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import {
  Settings,
  Save,
  ArrowLeft,
  DollarSign,
  MessageSquare,
  Phone,
  HelpCircle,
  Package,
  Star,
  PhoneForwarded,
  Ban,
  Zap,
  Check,
  AlertCircle,
  RotateCcw,
} from 'lucide-react';

// Only owner and admin can edit
const ALLOWED_ROLES = ['admin', 'owner'];

interface PlaybookContent {
  id?: string;
  section: string;
  content_key: string;
  content_value: string;
  content_type: string;
}

// Default content structure - this defines what can be edited
const DEFAULT_CONTENT: Record<string, { label: string; type: string; default: string; description?: string }[]> = {
  quick_reference: [
    { label: 'Minimum Price', type: 'number', default: '147', description: 'Starting price for service' },
    { label: 'Full Truck Price', type: 'number', default: '847', description: 'Maximum load price' },
    { label: 'Military Discount', type: 'text', default: '5%', description: 'Discount percentage' },
    { label: 'Referral Fee', type: 'number', default: '50', description: 'Gift card amount' },
    { label: 'Labor Rate', type: 'text', default: '$100/person/hr', description: 'Hourly labor rate' },
    { label: 'Included Labor', type: 'text', default: '30 min per ¼ truck', description: 'Labor included in pricing' },
    { label: 'Truck Dimensions', type: 'text', default: '12 ft × 8 ft × 5 ft', description: 'Truck size' },
    { label: 'Truck Size Comparison', type: 'text', default: 'Our trucks are 20% bigger than most companies — same size as 8 pickup truck loads!', description: 'Marketing message about truck size' },
  ],
  pricing_objections: [
    { label: 'Objection 1 - Wants Pricing', type: 'textarea', default: 'I completely understand you\'d like a price. The challenge is that every job is different. That\'s why we don\'t give numbers over the phone because they end up being way off and not helpful. The good news is the crew comes out for a free, no-obligation estimate, and you\'ll know the exact number before they start. What is the property address so I can get you on the schedule?' },
    { label: 'Objection 2 - Wants Ballpark', type: 'textarea', default: 'I hear you. And most customers ask the same thing. The reason we don\'t do ballparks is they almost always end up inaccurate. The estimate is 100% free, valid for 30 days, and you\'re never obligated to use us. That way you\'ll know the exact number, not just a guess. Why don\'t I grab the property address and we\'ll get you on the schedule?' },
    { label: 'Objection 3 - NEEDS Pricing', type: 'textarea', default: 'I completely understand. To give you an idea about pricing, it includes all the labor, loading, and disposal. Our trucks are actually 20% bigger than most companies, which is the same size as 8 pickup truck loads, so if you can imagine, they are pretty big. Our pricing starts at $147 and if you fill the ENTIRE truck it would be $847, but you would only pay for the space you use. What\'s the property address so I can get you scheduled? We\'re starting to fill up this week, so I want to make sure you get a spot that works for you.' },
    { label: 'Customer Needs MORE Pricing', type: 'textarea', default: 'If you\'re able to send photos we can try to get you a rough estimate. Let me text you first so you have my number — what\'s the best number to text?' },
  ],
  other_objections: [
    { label: 'Need to talk with spouse - Response', type: 'textarea', default: 'What do you think they would say?' },
    { label: 'Don\'t want to waste your time - Response', type: 'textarea', default: 'You\'re not wasting our time at all! Our crew is actually going to be in (area) (date requested), so they can just stop by real quick.' },
    { label: 'Can I just send photos - Response', type: 'textarea', default: 'Even with photos it is super hard to tell, we don\'t want to mislead with a price that\'s why we have our trained crew come out to give you that information.' },
    { label: 'Shopping around - Response', type: 'textarea', default: 'Just so I can point you in the right direction, is it mainly about price, or are you comparing the actual service differences too?' },
  ],
  service_differences: [
    { label: 'Difference 1', type: 'text', default: 'Over 200 5 Star Reviews' },
    { label: 'Difference 2', type: 'text', default: 'We have some of the best employees – we have a very rigorous process to become a team member' },
    { label: 'Difference 3', type: 'text', default: 'We constantly train them to make sure they provide the best service possible' },
    { label: 'Difference 4', type: 'text', default: 'We have a \'No Trace Left Behind\' policy – boot covers, treat your home like theirs, sweep up after' },
    { label: 'Difference 5', type: 'text', default: 'We donate your items when possible – we don\'t leave it on the side of the road' },
    { label: 'Difference 6', type: 'text', default: 'We are a locally owned company, we\'re not a huge franchise' },
  ],
  phone_pricing_script: [
    { label: 'Phone Pricing Script', type: 'textarea', default: 'Our team is fully trained and fully insured, so you\'ll be in good hands. We handle everything from start to finish. From the photo you gave me, it looks like it\'s going to be between $xxx and $xxx for the full removal. When is a good time for us to come out?' },
  ],
  follow_up_scripts: [
    { label: 'Same Day Follow-up', type: 'textarea', default: 'Hi [Name], this is [Your Name] from Two Dudes Junk Removal. I\'m just following up on your estimate from earlier today. Do you have any questions I can help answer?' },
    { label: 'Next Day Follow-up', type: 'textarea', default: 'Hi [Name], this is [Your Name] from Two Dudes. I wanted to check in about your estimate from yesterday. Is there anything I can help clarify?' },
    { label: 'Week Later Follow-up', type: 'textarea', default: 'Hi [Name], just wanted to touch base about your junk removal estimate. Your quote is valid for 30 days if you\'d still like to schedule. Let me know if you have any questions!' },
  ],
  dont_take: [
    { label: 'Items We Don\'t Take', type: 'textarea', default: 'Hazardous materials, chemicals, paint, tires, large amounts of dirt/concrete, biohazards' },
    { label: 'Additional Notes', type: 'textarea', default: 'Always confirm with customer if unsure. Some items may require special handling fees.' },
  ],
};

// Convert label to key format
const labelToKey = (label: string) => label.toLowerCase().replace(/[^a-z0-9]+/g, '_');

export default function PlaybookSettingsPage() {
  const { profile, loading: authLoading } = useAuth();
  const router = useRouter();
  
  const [content, setContent] = useState<Record<string, Record<string, string>>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [activeTab, setActiveTab] = useState('quick_reference');

  // Access control
  useEffect(() => {
    if (!authLoading && profile) {
      const userRole = profile.role || 'Truck Crew';
      if (!ALLOWED_ROLES.includes(userRole)) {
        router.push('/dashboard/playbook');
      }
    }
  }, [profile, authLoading, router]);

  // Load content
  useEffect(() => {
    if (!profile?.organization_id) return;
    loadContent();
  }, [profile?.organization_id]);

  const loadContent = async () => {
    if (!profile?.organization_id) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('playbook_content')
        .select('*')
        .eq('organization_id', profile.organization_id);

      if (error) throw error;

      // Build content map from database
      const contentMap: Record<string, Record<string, string>> = {};
      
      // Initialize with defaults
      Object.entries(DEFAULT_CONTENT).forEach(([section, fields]) => {
        contentMap[section] = {};
        fields.forEach(field => {
          contentMap[section][labelToKey(field.label)] = field.default;
        });
      });

      // Override with database values
      data?.forEach(item => {
        if (!contentMap[item.section]) {
          contentMap[item.section] = {};
        }
        contentMap[item.section][item.content_key] = item.content_value;
      });

      setContent(contentMap);
    } catch (error) {
      console.error('Error loading playbook content:', error);
      // Initialize with defaults on error
      const contentMap: Record<string, Record<string, string>> = {};
      Object.entries(DEFAULT_CONTENT).forEach(([section, fields]) => {
        contentMap[section] = {};
        fields.forEach(field => {
          contentMap[section][labelToKey(field.label)] = field.default;
        });
      });
      setContent(contentMap);
    } finally {
      setLoading(false);
    }
  };

  const updateContent = (section: string, key: string, value: string) => {
    setContent(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [key]: value,
      },
    }));
    setSaved(false);
  };

  const saveContent = async () => {
    if (!profile?.organization_id) return;
    
    setSaving(true);
    try {
      // Prepare all content for upsert
      const upsertData: any[] = [];
      
      Object.entries(content).forEach(([section, fields]) => {
        Object.entries(fields).forEach(([key, value]) => {
          upsertData.push({
            organization_id: profile.organization_id,
            section,
            content_key: key,
            content_value: value,
            content_type: 'text',
            updated_by: profile.id,
            updated_at: new Date().toISOString(),
          });
        });
      });

      const { error } = await supabase
        .from('playbook_content')
        .upsert(upsertData, { 
          onConflict: 'organization_id,section,content_key',
        });

      if (error) throw error;
      
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (error) {
      console.error('Error saving playbook content:', error);
      alert('Failed to save changes. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const resetToDefaults = (section: string) => {
    if (!confirm('Are you sure you want to reset this section to defaults? Your changes will be lost.')) return;
    
    const defaults: Record<string, string> = {};
    DEFAULT_CONTENT[section]?.forEach(field => {
      defaults[labelToKey(field.label)] = field.default;
    });
    
    setContent(prev => ({
      ...prev,
      [section]: defaults,
    }));
    setSaved(false);
  };

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-slate-500">Loading settings...</p>
        </div>
      </div>
    );
  }

  if (!ALLOWED_ROLES.includes(profile?.role || '')) {
    return null;
  }

  const renderField = (section: string, field: { label: string; type: string; default: string; description?: string }) => {
    const key = labelToKey(field.label);
    const value = content[section]?.[key] ?? field.default;

    return (
      <div key={key} className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-sm font-medium text-slate-700">{field.label}</Label>
          {field.description && (
            <span className="text-xs text-slate-400">{field.description}</span>
          )}
        </div>
        {field.type === 'textarea' ? (
          <Textarea
            value={value}
            onChange={(e) => updateContent(section, key, e.target.value)}
            rows={4}
            className="resize-none"
          />
        ) : field.type === 'number' ? (
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">$</span>
            <Input
              type="text"
              value={value}
              onChange={(e) => updateContent(section, key, e.target.value)}
              className="pl-7"
            />
          </div>
        ) : (
          <Input
            type="text"
            value={value}
            onChange={(e) => updateContent(section, key, e.target.value)}
          />
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Playbook Settings"
        subtitle="Edit playbook content and scripts"
        badge={
          saved ? (
            <Badge className="bg-emerald-100 text-emerald-700 border-0">
              <Check className="w-3 h-3 mr-1" />
              Saved
            </Badge>
          ) : null
        }
        actions={
          <div className="flex items-center gap-3">
            <Link href="/dashboard/playbook">
              <Button variant="outline">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Playbook
              </Button>
            </Link>
            <Button 
              onClick={saveContent} 
              disabled={saving}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              {saving ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Saving...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Save className="w-4 h-4" />
                  Save All Changes
                </span>
              )}
            </Button>
          </div>
        }
      />

      <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5" />
          <div>
            <p className="font-medium text-amber-800">Admin Only</p>
            <p className="text-sm text-amber-700">
              Changes made here will update the playbook for all dispatch team members. 
              Make sure to save your changes before leaving this page.
            </p>
          </div>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid grid-cols-4 lg:grid-cols-7 gap-1 h-auto p-1 bg-slate-100">
          <TabsTrigger value="quick_reference" className="text-xs px-2 py-2">
            <Zap className="w-3 h-3 mr-1" />
            Quick Ref
          </TabsTrigger>
          <TabsTrigger value="pricing_objections" className="text-xs px-2 py-2">
            <DollarSign className="w-3 h-3 mr-1" />
            Pricing
          </TabsTrigger>
          <TabsTrigger value="other_objections" className="text-xs px-2 py-2">
            <MessageSquare className="w-3 h-3 mr-1" />
            Objections
          </TabsTrigger>
          <TabsTrigger value="service_differences" className="text-xs px-2 py-2">
            <Star className="w-3 h-3 mr-1" />
            Differences
          </TabsTrigger>
          <TabsTrigger value="phone_pricing_script" className="text-xs px-2 py-2">
            <Phone className="w-3 h-3 mr-1" />
            Phone Script
          </TabsTrigger>
          <TabsTrigger value="follow_up_scripts" className="text-xs px-2 py-2">
            <PhoneForwarded className="w-3 h-3 mr-1" />
            Follow-ups
          </TabsTrigger>
          <TabsTrigger value="dont_take" className="text-xs px-2 py-2">
            <Ban className="w-3 h-3 mr-1" />
            Don't Take
          </TabsTrigger>
        </TabsList>

        {Object.entries(DEFAULT_CONTENT).map(([section, fields]) => (
          <TabsContent key={section} value={section} className="space-y-4">
            <DataCard
              title={section.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}
              subtitle="Edit the content below"
            >
              <div className="space-y-6">
                {fields.map(field => renderField(section, field))}
                
                <div className="flex justify-between pt-4 border-t">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => resetToDefaults(section)}
                    className="text-slate-500"
                  >
                    <RotateCcw className="w-4 h-4 mr-2" />
                    Reset to Defaults
                  </Button>
                  <Button 
                    onClick={saveContent} 
                    disabled={saving}
                    size="sm"
                    className="bg-emerald-600 hover:bg-emerald-700"
                  >
                    <Save className="w-4 h-4 mr-2" />
                    Save Changes
                  </Button>
                </div>
              </div>
            </DataCard>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

