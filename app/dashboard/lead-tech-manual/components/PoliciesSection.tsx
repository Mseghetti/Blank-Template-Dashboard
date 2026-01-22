'use client';

import { useState } from 'react';
import { ChevronDown, ChevronRight, AlertCircle, Clock, Shield, Scale, Pill, Car, Users } from 'lucide-react';

const POLICIES = [
  {
    id: 'attendance',
    title: 'Attendance Policy',
    icon: Clock,
    rules: [
      'Arrive on time for scheduled shifts',
      'Communicate tardiness to supervisor BEFORE your shift starts',
      'Report absences at least 24 hours in advance',
      'Excessive absences = termination',
      'Same-day call-outs are for emergencies or illness only',
    ],
    critical: 'Failure to notify = no-call no-show = IMMEDIATE TERMINATION',
  },
  {
    id: 'time-off',
    title: 'Time Off Policy',
    icon: Clock,
    rules: [
      'Submit requests 10 days in advance',
      'More than 3 consecutive days requires 14 days\' notice',
    ],
  },
  {
    id: 'safety',
    title: 'Safety Gear Policy',
    icon: Shield,
    rules: [
      'Job-specific PPE required at all times',
      'Failure to wear PPE = disciplinary action',
      'Report damaged or unfit PPE for replacement',
      'Company provides PPE; you maintain its condition',
    ],
  },
  {
    id: 'ethics',
    title: 'Ethical Practices Policy',
    icon: Scale,
    rules: [
      'Conduct must be professional and ethical at all times',
      'Respect client privacy and confidentiality',
      'Avoid conflicts of interest',
      'Treat all employees and clients with respect and fairness',
    ],
    critical: 'Dishonesty, theft, or fraud = IMMEDIATE TERMINATION',
  },
  {
    id: 'substance',
    title: 'Substance Use Policy',
    icon: Pill,
    rules: [
      'Prohibited from being under the influence while on duty or operating company vehicles',
      'Report to work fit for duty',
      'Employees suspected of substance use must submit to testing (random or for-cause)',
      'Report use of prescription drugs that impair work performance',
    ],
    critical: 'Fail or refuse testing = suspension or termination',
  },
  {
    id: 'discipline',
    title: 'Disciplinary Action Policy',
    icon: AlertCircle,
    rules: [
      '1. Verbal Warning: Discussion and expectations',
      '2. Written Warning: Formal documentation and consequences',
      '3. Termination: Permanent removal for continued or severe violations',
    ],
    critical: 'Serious infractions (theft, violence) = IMMEDIATE TERMINATION',
  },
  {
    id: 'vehicle',
    title: 'Vehicle Use Policy',
    icon: Car,
    rules: [
      'Company vehicles for work-related tasks only—personal use prohibited',
      'Must have valid driver\'s license for the vehicle you operate',
      'Adhere to traffic laws and safe driving practices',
      'Report accidents immediately to supervisor',
      'Responsible for maintaining vehicle cleanliness',
      'No smoking, eating, or disruptive behavior while driving',
      'No smoking cigarettes inside the truck',
    ],
  },
  {
    id: 'harassment',
    title: 'Harassment Policy',
    icon: Users,
    rules: [
      'Any form of harassment (verbal, physical, sexual, or based on protected characteristics) is prohibited',
      'Report harassment immediately to supervisor or HR',
      'Complaints will be investigated promptly',
      'Retaliation against employees reporting harassment is prohibited',
    ],
    critical: 'Employees found guilty face disciplinary action up to termination',
  },
];

export function PoliciesSection() {
  const [expanded, setExpanded] = useState<string | null>('attendance');

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
      <h2 className="text-2xl font-bold text-slate-900 mb-2">Company Policies</h2>
      <p className="text-slate-600 mb-6">Know these. Follow these. No exceptions.</p>

      <div className="space-y-3">
        {POLICIES.map((policy) => {
          const Icon = policy.icon;
          return (
            <div key={policy.id} className="border border-slate-200 rounded-xl overflow-hidden">
              <button
                onClick={() => setExpanded(expanded === policy.id ? null : policy.id)}
                className="w-full px-4 py-3 flex items-center justify-between bg-slate-50 hover:bg-slate-100 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-5 h-5 text-slate-500" />
                  <span className="font-medium text-slate-900">{policy.title}</span>
                </div>
                {expanded === policy.id ? (
                  <ChevronDown className="w-5 h-5 text-slate-400" />
                ) : (
                  <ChevronRight className="w-5 h-5 text-slate-400" />
                )}
              </button>

              {expanded === policy.id && (
                <div className="p-4 bg-white space-y-3">
                  <ul className="text-sm text-slate-600 space-y-2">
                    {policy.rules.map((rule, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-slate-400">•</span>
                        <span>{rule}</span>
                      </li>
                    ))}
                  </ul>
                  {policy.critical && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                      <p className="text-sm text-red-800 font-medium">
                        <AlertCircle className="w-4 h-4 inline mr-1" />
                        {policy.critical}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

