'use client';

import { useState } from 'react';
import { ChevronDown, ChevronRight, AlertTriangle, Phone, Car, Wrench, Heart, Home, Cloud } from 'lucide-react';

const EMERGENCIES = [
  {
    id: 'flat-tire',
    title: 'Flat Tire',
    icon: Car,
    color: 'bg-amber-500',
    steps: [
      'Find a safe location',
      'Turn on hazard lights',
      'Engage the parking brake',
      'Assess the damage',
      'Call for roadside assistance: [YOUR PROVIDER] — tell them you\'re with [COMPANY]',
      'Notify supervisor — report delay and estimated downtime',
    ],
  },
  {
    id: 'accident',
    title: 'Accident',
    icon: AlertTriangle,
    color: 'bg-red-500',
    steps: [
      'Check for injuries — Call 911 immediately if anyone is hurt',
      'Move to safety — If truck is drivable, move to shoulder or safe location',
      'Turn on hazard lights',
      'Call supervisor — Inform them of the situation',
      'Take photos & gather information: Other driver\'s license, insurance, vehicle info, photos of damage, license plates, road conditions, witness contact info',
      'Do not admit fault — Only provide necessary details to police',
      'Complete an incident report — Submit to insurance and company records',
    ],
  },
  {
    id: 'breakdown',
    title: 'Truck Breakdown',
    icon: Wrench,
    color: 'bg-orange-500',
    steps: [
      'Pull over safely — Use hazard lights',
      'Turn off the engine — Prevent further damage',
      'Assess the issue: Listen for unusual sounds, check dashboard warning lights, look for visible damage or leaks',
      'Try basic troubleshooting: Restart after a few minutes, check fuses, battery, fuel levels',
      'Call for roadside assistance: Rice Tires',
      'Notify supervisor — Provide location, issue, estimated wait time',
    ],
  },
  {
    id: 'injury',
    title: 'Injury',
    icon: Heart,
    color: 'bg-red-600',
    steps: [
      'Assess severity: Minor (cuts, bruises) → Use first aid kit. Serious (broken bones, deep cuts, head injuries) → Call 911 immediately',
      'Stop work & secure the area — Prevent further injuries',
      'Provide first aid (if safe to do so)',
      'Notify supervisor — Document the injury',
      'Complete an incident report — For company records and workers\' comp',
    ],
  },
  {
    id: 'property-damage',
    title: 'Damage to Client\'s Property',
    icon: Home,
    color: 'bg-purple-500',
    steps: [
      'Stop work immediately — Assess the damage',
      'Take photos — Document before moving anything',
      'Notify the client & supervisor — Be transparent',
      'Take final payment — Reassure them: "We\'ll take care of it. We\'re insured."',
      'File a damage report — Include photos and client information',
      'Coordinate repairs — Work with insurance or professional services if required',
    ],
  },
  {
    id: 'weather',
    title: 'Severe Weather',
    icon: Cloud,
    color: 'bg-blue-500',
    note: 'We generally work rain or shine. In cases like hurricanes or blizzards, you\'ll be notified in advance if we\'re closing.',
    steps: [
      'Monitor weather reports — Check for storms, snow, or extreme heat before work',
      'Driving adjustments: Rain/Flooding → Reduce speed, increase following distance, avoid deep water. Snow/Ice → Drive cautiously, avoid sudden braking',
      'Seek shelter if needed — If conditions worsen, pull over and wait',
      'Notify supervisor — Safety comes first',
    ],
  },
];

export function EmergenciesSection() {
  const [expanded, setExpanded] = useState<string | null>('flat-tire');

  return (
    <div className="bg-gradient-to-br from-red-50 to-orange-50 rounded-xl border-2 border-red-200 shadow-sm p-6">
      <div className="flex items-center gap-3 mb-2">
        <div className="p-2 bg-red-500 rounded-lg">
          <AlertTriangle className="w-6 h-6 text-white" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900">Emergency Procedures</h2>
      </div>
      <p className="text-slate-600 mb-6">Know these before you need them. Safety first, always.</p>

      <div className="space-y-3">
        {EMERGENCIES.map((emergency) => {
          const Icon = emergency.icon;
          return (
            <div key={emergency.id} className="border border-slate-200 rounded-xl overflow-hidden bg-white">
              <button
                onClick={() => setExpanded(expanded === emergency.id ? null : emergency.id)}
                className="w-full px-4 py-3 flex items-center justify-between hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className={`p-1.5 ${emergency.color} rounded-lg`}>
                    <Icon className="w-4 h-4 text-white" />
                  </div>
                  <span className="font-medium text-slate-900">{emergency.title}</span>
                </div>
                {expanded === emergency.id ? (
                  <ChevronDown className="w-5 h-5 text-slate-400" />
                ) : (
                  <ChevronRight className="w-5 h-5 text-slate-400" />
                )}
              </button>

              {expanded === emergency.id && (
                <div className="p-4 bg-white border-t border-slate-100 space-y-3">
                  {emergency.note && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                      <p className="text-sm text-blue-800">{emergency.note}</p>
                    </div>
                  )}
                  <ol className="text-sm text-slate-600 space-y-2">
                    {emergency.steps.map((step, i) => (
                      <li key={i} className="flex items-start gap-3">
                        <span className="flex-shrink-0 w-6 h-6 bg-slate-200 text-slate-700 rounded-full flex items-center justify-center text-xs font-bold">
                          {i + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                  {(emergency.id === 'flat-tire' || emergency.id === 'breakdown') && (
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mt-3">
                      <p className="text-sm text-amber-800 font-medium">
                        <Phone className="w-4 h-4 inline mr-1" />
                        Call Rice Tires for roadside assistance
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

