'use client';

import { CheckCircle, AlertCircle } from 'lucide-react';

const ROLE_EXPECTATIONS = [
  'Showing up on time, every time',
  'Wearing a clean uniform and looking presentable',
  'Communicating professionally and friendly',
  'Asking questions & always learning',
  'Following the system',
  'Being safe, while efficient',
  'Looking for ways to provide more value',
  'Being a leader',
];

export function RoleSnapshotSection() {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
      <h2 className="text-2xl font-bold text-slate-900 mb-2">What It Means To Be A Lead Tech</h2>
      <p className="text-slate-600 mb-6">
        A business without systems is chaotic. That's why we have step-by-step procedures for everything. 
        Your job is to follow the system and lead by example.
      </p>

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
        <div className="flex gap-3">
          <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <p className="text-slate-700 font-medium">
            You may think this job is just lifting and loading. <span className="text-amber-700">It's not.</span>
          </p>
        </div>
      </div>

      <div className="mb-6">
        <h3 className="font-semibold text-slate-800 mb-4">Being a Lead Tech means:</h3>
        <div className="grid sm:grid-cols-2 gap-3">
          {ROLE_EXPECTATIONS.map((item) => (
            <div key={item} className="flex items-start gap-3 bg-slate-50 rounded-lg p-3">
              <CheckCircle className="w-5 h-5 text-emerald-500 flex-shrink-0 mt-0.5" />
              <span className="text-slate-700">{item}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
        <h4 className="font-semibold text-emerald-800 mb-2">Bottom Line</h4>
        <p className="text-slate-700">
          You're not just removing junk. You're delivering an experience that earns 5-star reviews, 
          repeat customers, and bigger tips.
        </p>
      </div>
    </div>
  );
}

