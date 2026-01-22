'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import Link from 'next/link';
import { 
  Phone, 
  MapPin, 
  MessageSquare, 
  Package, 
  HelpCircle,
  DollarSign,
  Star,
  Ban,
  PhoneForwarded,
  BookOpen,
  Zap,
  Search,
  ChevronRight,
  Headphones,
  ArrowLeft,
  Settings,
} from 'lucide-react';

// Import section components
import {
  QuickReferenceSection,
  ZipCodeSection,
  CallScriptSection,
  ObjectionHandlingSection,
  FAQSection,
  SpecialtyItemsSection,
  PricingSection,
  FollowUpSection,
  RecommendationsSection,
  DontTakeSection,
} from './sections';

// Navigation items for the sidebar
const NAV_ITEMS = [
  { id: 'quick-reference', label: 'Quick Reference', icon: Zap, color: 'text-amber-500' },
  { id: 'zip-code', label: 'Zip Code Checker', icon: MapPin, color: 'text-blue-500' },
  { id: 'call-script', label: 'Call Script', icon: Phone, color: 'text-emerald-500' },
  { id: 'objections', label: 'Objection Handling', icon: MessageSquare, color: 'text-orange-500' },
  { id: 'faq', label: 'FAQs', icon: HelpCircle, color: 'text-teal-500' },
  { id: 'specialty', label: 'Specialty Items', icon: Package, color: 'text-violet-500' },
  { id: 'pricing', label: 'Pricing', icon: DollarSign, color: 'text-green-500' },
  { id: 'follow-up', label: 'Follow-Up Scripts', icon: Star, color: 'text-yellow-500' },
  { id: 'recommendations', label: 'Recommendations', icon: PhoneForwarded, color: 'text-indigo-500' },
  { id: 'dont-take', label: "What We Don't Take", icon: Ban, color: 'text-red-500' },
];

// Section content mapping
const SECTION_COMPONENTS: Record<string, React.FC> = {
  'quick-reference': QuickReferenceSection,
  'zip-code': ZipCodeSection,
  'call-script': CallScriptSection,
  'objections': ObjectionHandlingSection,
  'faq': FAQSection,
  'specialty': SpecialtyItemsSection,
  'pricing': PricingSection,
  'follow-up': FollowUpSection,
  'recommendations': RecommendationsSection,
  'dont-take': DontTakeSection,
};

export default function PlaybookPage() {
  const { profile, loading: authLoading } = useAuth();
  const router = useRouter();
  const [activeSection, setActiveSection] = useState('quick-reference');
  const [searchQuery, setSearchQuery] = useState('');

  // Restrict to admin and owner only
  useEffect(() => {
    if (!authLoading && profile) {
      const userRole = profile.role || 'Truck Crew';
      if (!['admin', 'owner'].includes(userRole)) {
        router.push('/dashboard');
      }
    }
  }, [profile, authLoading, router]);

  if (authLoading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-120px)]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-slate-500">Loading playbook...</p>
        </div>
      </div>
    );
  }

  // Don't render for non-admin/owner
  if (!['admin', 'owner'].includes(profile?.role || '')) {
    return null;
  }

  // Filter nav items based on search
  const filteredNavItems = searchQuery
    ? NAV_ITEMS.filter(item => 
        item.label.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : NAV_ITEMS;

  // Get the active section component
  const ActiveSectionComponent = SECTION_COMPONENTS[activeSection];

  return (
    <div className="flex h-[calc(100vh-56px)]">
      {/* Sidebar */}
      <aside className="w-72 bg-white border-r border-slate-200 flex flex-col shrink-0">
        {/* Header */}
        <div className="p-5 border-b border-slate-100">
          {/* Back Button */}
          <Link 
            href="/dashboard" 
            className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-700 mb-3 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Dashboard
          </Link>
          
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-slate-900">Playbook</h1>
              <p className="text-xs text-slate-500">Call Center Hub</p>
            </div>
          </div>
          
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search sections..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
            />
          </div>

          {/* Settings Link - Only for admin/owner */}
          {['admin', 'owner'].includes(profile?.role || '') && (
            <Link
              href="/dashboard/playbook/settings"
              className="mt-3 flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-all"
            >
              <Settings className="w-4 h-4" />
              Edit Playbook Content
            </Link>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto p-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 px-3 mb-2">
            Sections
          </p>
          <div className="space-y-1">
            {filteredNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveSection(item.id)}
                  className={`
                    w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium
                    transition-all duration-150 group text-left
                    ${isActive
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }
                  `}
                >
                  <Icon className={`w-5 h-5 ${isActive ? 'text-emerald-600' : item.color}`} />
                  <span className="flex-1">{item.label}</span>
                  {isActive && <ChevronRight className="w-4 h-4 text-emerald-400" />}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Help Card - Compact */}
        <div className="p-2 pt-0">
          <div className="px-3 py-2 bg-slate-50 rounded-lg border border-slate-200 flex items-center gap-2">
            <Headphones className="w-3.5 h-3.5 text-slate-400" />
            <p className="text-xs text-slate-500">
              <span className="font-medium text-slate-600">Need help?</span> Contact Matt
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto bg-slate-50/50">
        <div className="p-6 lg:p-8 max-w-5xl">
          <ActiveSectionComponent />
        </div>
      </main>
    </div>
  );
}
