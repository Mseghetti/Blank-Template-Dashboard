'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { HeroSection } from './components/HeroSection';
import { CoreValuesSection } from './components/CoreValuesSection';
import { RoleSnapshotSection } from './components/RoleSnapshotSection';
import { KPIsSection } from './components/KPIsSection';
import { DailyWorkflowSection } from './components/DailyWorkflowSection';
import { DressCodeSection } from './components/DressCodeSection';
import { ClientPlaybookSection } from './components/ClientPlaybookSection';
import { SalesQuotingSection } from './components/SalesQuotingSection';
import { ObjectionsSection } from './components/ObjectionsSection';
import { DisposalGuideSection } from './components/DisposalGuideSection';
import { VehicleOpsSection } from './components/VehicleOpsSection';
import { PoliciesSection } from './components/PoliciesSection';
import { ProceduresSection } from './components/ProceduresSection';
import { EmergenciesSection } from './components/EmergenciesSection';
import { ManualNavigation } from './components/ManualNavigation';

// Only admin and owner can access this page for now
const ALLOWED_ROLES = ['admin', 'owner'];

export default function LeadTechManualPage() {
  const { profile, loading: authLoading } = useAuth();
  const router = useRouter();
  const [activeSection, setActiveSection] = useState('hero');

  useEffect(() => {
    if (!authLoading && profile) {
      const userRole = profile.role || '';
      if (!ALLOWED_ROLES.includes(userRole)) {
        router.push('/dashboard');
      }
    }
  }, [profile, authLoading, router]);

  useEffect(() => {
    const handleScroll = () => {
      const sections = [
        'hero', 'values', 'role', 'kpis', 'workflow', 'dress-code',
        'playbook', 'sales', 'objections', 'disposal', 'vehicle',
        'policies', 'procedures', 'emergencies'
      ];
      
      for (let i = sections.length - 1; i >= 0; i--) {
        const element = document.getElementById(sections[i]);
        if (element) {
          const rect = element.getBoundingClientRect();
          if (rect.top <= 150) {
            setActiveSection(sections[i]);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  if (authLoading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-120px)]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-slate-500">Loading manual...</p>
        </div>
      </div>
    );
  }

  if (!ALLOWED_ROLES.includes(profile?.role || '')) {
    return null;
  }

  return (
    <div className="w-full max-w-full overflow-x-hidden">
      <div className="flex gap-6">
        {/* Sticky Navigation - Desktop */}
        <div className="hidden xl:block w-64 flex-shrink-0">
          <div className="sticky top-24">
            <ManualNavigation activeSection={activeSection} />
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 min-w-0 space-y-12 pb-20">
        <section id="hero">
          <HeroSection />
        </section>

        <section id="values">
          <CoreValuesSection />
        </section>

        <section id="role">
          <RoleSnapshotSection />
        </section>

        <section id="kpis">
          <KPIsSection />
        </section>

        <section id="workflow">
          <DailyWorkflowSection />
        </section>

        <section id="dress-code">
          <DressCodeSection />
        </section>

        <section id="playbook">
          <ClientPlaybookSection />
        </section>

        <section id="sales">
          <SalesQuotingSection />
        </section>

        <section id="objections">
          <ObjectionsSection />
        </section>

        <section id="disposal">
          <DisposalGuideSection />
        </section>

        <section id="vehicle">
          <VehicleOpsSection />
        </section>

        <section id="policies">
          <PoliciesSection />
        </section>

        <section id="procedures">
          <ProceduresSection />
        </section>

        <section id="emergencies">
          <EmergenciesSection />
        </section>
        </div>
      </div>
    </div>
  );
}

