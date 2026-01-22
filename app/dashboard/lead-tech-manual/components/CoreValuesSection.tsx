'use client';

import { CheckCircle, Shield, TrendingUp, UserCheck, Heart } from 'lucide-react';

const CORE_VALUES = [
  {
    icon: CheckCircle,
    name: 'Reliability',
    description: 'We do what we say we\'ll do, every time.',
    color: 'bg-blue-500',
  },
  {
    icon: Shield,
    name: 'Resilience',
    description: 'We don\'t quit when it gets tough.',
    color: 'bg-amber-500',
  },
  {
    icon: TrendingUp,
    name: 'Growth',
    description: 'We get better every day.',
    color: 'bg-emerald-500',
  },
  {
    icon: UserCheck,
    name: 'Accountability',
    description: 'We own our actions.',
    color: 'bg-purple-500',
  },
  {
    icon: Heart,
    name: 'Care',
    description: 'We care for our team, clients, and community.',
    color: 'bg-rose-500',
  },
];

export function CoreValuesSection() {
  return (
    <div className="space-y-6">
      {/* Mission & Vision */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <h2 className="text-2xl font-bold text-slate-900 mb-6">Our Mission & Vision</h2>
        
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-emerald-50 rounded-xl p-5 border border-emerald-100">
            <h3 className="font-semibold text-emerald-800 mb-2">Our Mission</h3>
            <p className="text-slate-700">
              To provide a professional junk removal service with a reputation for always doing the best work 
              and going above and beyond for our clients.
            </p>
          </div>
          
          <div className="bg-blue-50 rounded-xl p-5 border border-blue-100">
            <h3 className="font-semibold text-blue-800 mb-2">Our Vision</h3>
            <p className="text-slate-700">
              To create a company where every team member can achieve their BHAG (Big Hairy Audacious Goal) 
              with unlimited growth potential.
            </p>
          </div>
        </div>
      </div>

      {/* Core Values Grid */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <h2 className="text-2xl font-bold text-slate-900 mb-6">Our 5 Core Values</h2>
        
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {CORE_VALUES.map((value, index) => {
            const Icon = value.icon;
            return (
              <div
                key={value.name}
                className="bg-slate-50 rounded-xl p-4 text-center hover:bg-slate-100 transition-colors"
              >
                <div className={`${value.color} w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-3`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
                <div className="text-xs text-slate-400 mb-1">#{index + 1}</div>
                <h3 className="font-semibold text-slate-900 mb-1">{value.name}</h3>
                <p className="text-sm text-slate-600">{value.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

