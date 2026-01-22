'use client';

import { Clock, Car, Key, ClipboardCheck, Calendar, Home, Lock, LogOut } from 'lucide-react';

const ARRIVAL_STEPS = [
  { icon: Clock, title: 'Start Time', description: 'Be ready to work at 7:30 AM—not sitting in your car' },
  { icon: Car, title: 'Parking', description: 'Park in the designated spot (Phil Mar Drive, Hanover MD)' },
  { icon: Key, title: 'Retrieve Keys', description: 'Access truck keys from the lockbox on the rear of the trailer' },
  { icon: ClipboardCheck, title: 'Pre-Trip Inspection', description: 'Complete the inspection promptly' },
  { icon: Calendar, title: 'Review Schedule', description: 'Check for any special tools or job requirements' },
];

const END_OF_DAY_STEPS = [
  { icon: Car, title: 'Park', description: 'Back into designated spot (close to white fence, able to exit)' },
  { icon: ClipboardCheck, title: 'Checklist', description: 'Complete end-of-day checklist' },
  { icon: Lock, title: 'Lock Up', description: 'Lock the truck and both sides of the toolbox (at least 1 lock per side)' },
  { icon: Key, title: 'Keys', description: 'Place the key in the lockbox on the trailer' },
  { icon: LogOut, title: 'Clock Out', description: 'Clock out of Workiz' },
];

export function DailyWorkflowSection() {
  return (
    <div className="space-y-6">
      {/* Arrival */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Your Daily Workflow</h2>
        <p className="text-slate-600 mb-6">Start and end your day the right way, every time.</p>

        <div className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-emerald-100 rounded-lg">
              <Home className="w-5 h-5 text-emerald-600" />
            </div>
            <h3 className="text-lg font-semibold text-slate-900">Upon Arrival at Shop</h3>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-4">
            <p className="text-sm text-slate-700">
              You are paid starting at <strong>7:30 AM</strong> regardless of when you arrive. 
              We request you arrive 5 minutes early. There's a 5-minute grace period, but patterns of lateness will be addressed.
            </p>
          </div>

          <div className="space-y-3">
            {ARRIVAL_STEPS.map((step, index) => {
              const Icon = step.icon;
              return (
                <div key={step.title} className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-8 h-8 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center font-bold text-sm">
                    {index + 1}
                  </div>
                  <div className="flex-1 bg-slate-50 rounded-lg p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <Icon className="w-4 h-4 text-slate-500" />
                      <span className="font-medium text-slate-900">{step.title}</span>
                    </div>
                    <p className="text-sm text-slate-600">{step.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* End of Day */}
        <div>
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-slate-100 rounded-lg">
              <LogOut className="w-5 h-5 text-slate-600" />
            </div>
            <h3 className="text-lg font-semibold text-slate-900">End of Day</h3>
          </div>

          <div className="space-y-3">
            {END_OF_DAY_STEPS.map((step, index) => {
              const Icon = step.icon;
              return (
                <div key={step.title} className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-8 h-8 bg-slate-200 text-slate-700 rounded-full flex items-center justify-center font-bold text-sm">
                    {index + 1}
                  </div>
                  <div className="flex-1 bg-slate-50 rounded-lg p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <Icon className="w-4 h-4 text-slate-500" />
                      <span className="font-medium text-slate-900">{step.title}</span>
                    </div>
                    <p className="text-sm text-slate-600">{step.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

