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
  ArrowLeft,
  ChevronUp,
  Settings,
} from 'lucide-react';

// Import section components from original location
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
} from '@/app/dashboard/playbook/sections';

// Navigation items for quick jump
const NAV_ITEMS = [
  { id: 'quick-reference', label: 'Quick Ref', icon: Zap, color: 'bg-amber-500' },
  { id: 'zip-code', label: 'Zip Codes', icon: MapPin, color: 'bg-blue-500' },
  { id: 'call-script', label: 'Script', icon: Phone, color: 'bg-emerald-500' },
  { id: 'objections', label: 'Objections', icon: MessageSquare, color: 'bg-orange-500' },
  { id: 'faq', label: 'FAQs', icon: HelpCircle, color: 'bg-teal-500' },
  { id: 'specialty', label: 'Specialty', icon: Package, color: 'bg-violet-500' },
  { id: 'pricing', label: 'Pricing', icon: DollarSign, color: 'bg-green-500' },
  { id: 'follow-up', label: 'Follow-Up', icon: Star, color: 'bg-yellow-500' },
  { id: 'recommendations', label: 'Referrals', icon: PhoneForwarded, color: 'bg-indigo-500' },
  { id: 'dont-take', label: "Don't Take", icon: Ban, color: 'bg-red-500' },
];

// Allowed roles for the playbook
const ALLOWED_ROLES = ['admin', 'owner', 'manager', 'dispatch', 'dispatch_coordinator'];

export default function DispatchPlaybookPage() {
  const { profile, loading: authLoading } = useAuth();
  const router = useRouter();
  const [activeSection, setActiveSection] = useState('quick-reference');
  const [showBackToTop, setShowBackToTop] = useState(false);

  // Restrict access
  useEffect(() => {
    if (!authLoading && profile) {
      const userRole = profile.role || 'Truck Crew';
      if (!ALLOWED_ROLES.includes(userRole)) {
        router.push('/dashboard');
      }
    }
  }, [profile, authLoading, router]);

  // Track scroll position for active section highlighting and back-to-top button
  useEffect(() => {
    const handleScroll = () => {
      // Show/hide back to top button
      setShowBackToTop(window.scrollY > 500);

      // Find which section is currently in view
      const sections = NAV_ITEMS.map(item => ({
        id: item.id,
        element: document.getElementById(item.id)
      })).filter(s => s.element);

      for (let i = sections.length - 1; i >= 0; i--) {
        const section = sections[i];
        if (section.element) {
          const rect = section.element.getBoundingClientRect();
          if (rect.top <= 150) {
            setActiveSection(section.id);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      const offset = 100; // Account for sticky header
      const elementPosition = element.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - offset;
      
      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
      });
    }
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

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

  // Don't render for unauthorized users
  if (!ALLOWED_ROLES.includes(profile?.role || '')) {
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-50/50">
      {/* Sticky Header with Quick Jump Navigation */}
      <div className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Top Row - Title and Back Button */}
          <div className="flex items-center justify-between py-3 border-b border-slate-100">
            <div className="flex items-center gap-4">
              <Link 
                href="/dashboard/dispatch" 
                className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span className="hidden sm:inline">Back to Dispatch</span>
              </Link>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center shadow-md">
                  <BookOpen className="w-4 h-4 text-white" />
                </div>
                <h1 className="font-bold text-slate-900 text-lg">Playbook</h1>
              </div>
            </div>
            {/* Settings Link - Only for admin/owner */}
            {['admin', 'owner'].includes(profile?.role || '') && (
              <Link
                href="/dashboard/playbook/settings"
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-all"
              >
                <Settings className="w-4 h-4" />
                <span className="hidden sm:inline">Edit Content</span>
              </Link>
            )}
          </div>

          {/* Quick Jump Navigation */}
          <div className="py-2 overflow-x-auto scrollbar-hide">
            <div className="flex gap-1.5 min-w-max">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                
                return (
                  <button
                    key={item.id}
                    onClick={() => scrollToSection(item.id)}
                    className={`
                      flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium
                      transition-all duration-150 whitespace-nowrap
                      ${isActive
                        ? 'bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200'
                        : 'text-slate-600 hover:bg-slate-100'
                      }
                    `}
                  >
                    <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-emerald-600' : 'text-slate-400'}`} />
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content - All Sections */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="space-y-16">
          {/* Quick Reference */}
          <section id="quick-reference" className="scroll-mt-28">
            <QuickReferenceSection />
          </section>

          {/* Zip Code Checker */}
          <section id="zip-code" className="scroll-mt-28">
            <div className="border-t border-slate-200 pt-12">
              <ZipCodeSection />
            </div>
          </section>

          {/* Call Script */}
          <section id="call-script" className="scroll-mt-28">
            <div className="border-t border-slate-200 pt-12">
              <CallScriptSection />
            </div>
          </section>

          {/* Objection Handling */}
          <section id="objections" className="scroll-mt-28">
            <div className="border-t border-slate-200 pt-12">
              <ObjectionHandlingSection />
            </div>
          </section>

          {/* FAQs */}
          <section id="faq" className="scroll-mt-28">
            <div className="border-t border-slate-200 pt-12">
              <FAQSection />
            </div>
          </section>

          {/* Specialty Items */}
          <section id="specialty" className="scroll-mt-28">
            <div className="border-t border-slate-200 pt-12">
              <SpecialtyItemsSection />
            </div>
          </section>

          {/* Pricing */}
          <section id="pricing" className="scroll-mt-28">
            <div className="border-t border-slate-200 pt-12">
              <PricingSection />
            </div>
          </section>

          {/* Follow-Up Scripts */}
          <section id="follow-up" className="scroll-mt-28">
            <div className="border-t border-slate-200 pt-12">
              <FollowUpSection />
            </div>
          </section>

          {/* Recommendations */}
          <section id="recommendations" className="scroll-mt-28">
            <div className="border-t border-slate-200 pt-12">
              <RecommendationsSection />
            </div>
          </section>

          {/* Don't Take */}
          <section id="dont-take" className="scroll-mt-28">
            <div className="border-t border-slate-200 pt-12">
              <DontTakeSection />
            </div>
          </section>
        </div>

        {/* Bottom Padding */}
        <div className="h-24" />
      </main>

      {/* Floating Quick Access Buttons */}
      <div className="fixed bottom-6 right-6 flex flex-col gap-3 z-50">
        {/* Objections Quick Access - Always Visible */}
        <button
          onClick={() => scrollToSection('objections')}
          className={`
            flex items-center gap-2 px-4 py-3 rounded-full shadow-lg transition-all duration-200 hover:scale-105
            ${activeSection === 'objections' 
              ? 'bg-orange-600 text-white' 
              : 'bg-orange-500 hover:bg-orange-600 text-white'
            }
          `}
          aria-label="Jump to Objections"
        >
          <MessageSquare className="w-5 h-5" />
          <span className="font-semibold text-sm">Objections</span>
        </button>

        {/* Back to Top Button */}
        {showBackToTop && (
          <button
            onClick={scrollToTop}
            className="w-12 h-12 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full shadow-lg flex items-center justify-center transition-all duration-200 hover:scale-105 self-end"
            aria-label="Back to top"
          >
            <ChevronUp className="w-6 h-6" />
          </button>
        )}
      </div>
    </div>
  );
}
