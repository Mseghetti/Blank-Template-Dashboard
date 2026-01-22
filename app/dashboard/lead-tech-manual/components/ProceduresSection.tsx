'use client';

import { useState } from 'react';
import { ChevronDown, ChevronRight, Phone, DoorOpen, Clock, Briefcase, Timer, Frown, DollarSign, Copy, Check } from 'lucide-react';

function ScriptBlock({ children }: { children: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(children);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="bg-slate-800 rounded-lg p-3 relative group">
      <p className="text-emerald-300 font-mono text-sm pr-8">"{children}"</p>
      <button onClick={handleCopy} className="absolute top-2 right-2 p-1 rounded bg-slate-700 hover:bg-slate-600">
        {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3 text-slate-400" />}
      </button>
    </div>
  );
}

const PROCEDURES = [
  {
    id: 'no-answer-phone',
    title: 'Client Doesn\'t Answer Phone',
    icon: Phone,
    steps: [
      { type: 'script', label: '1. Leave a voicemail:', content: 'Hey this is [NAME] with Two Dudes Junk Removal, just wanted to let you know we are about ___ to ___ minutes away. Please call us back when you get a chance!' },
      { type: 'script', label: '2. Send a text through Workiz:', content: 'Hey! This is [NAME], I just left a voicemail. We\'re about ___ to ___ minutes away. Please give us a call back when you\'re able. We\'ll see you soon!' },
      { type: 'text', content: '3. Head to the job if you\'re within the arrival window' },
    ],
    note: 'If you\'re early, adjust and offer a new time window.',
  },
  {
    id: 'no-answer-door',
    title: 'Client Doesn\'t Answer Door',
    icon: DoorOpen,
    steps: [
      { type: 'text', content: '1. Call the client on the phone' },
      { type: 'text', content: '2. Wait 5 minutes, knock on the door and ring doorbell' },
      { type: 'text', content: '3. Call the client again' },
      { type: 'text', content: '4. Contact supervisor' },
    ],
  },
  {
    id: 'extra-time',
    title: 'Have Extra Time & No Job',
    icon: Clock,
    steps: [
      { type: 'text', content: '1. Place yard signs everywhere (Anne Arundel & Howard County only)' },
      { type: 'text', content: '2. Visit apartment complexes, storage units, or commercial places' },
      { type: 'text', content: '3. Speak to property manager and get on vendor list' },
    ],
  },
  {
    id: 'big-job',
    title: 'Big Job? Not Enough Time?',
    icon: Briefcase,
    steps: [
      { type: 'text', content: '1. Let the client know you cannot complete it today' },
      { type: 'text', content: '2. Find their timeline' },
      { type: 'text', content: '3. Give them an estimate' },
      { type: 'text', content: '4. Check schedule for possible completion days' },
      { type: 'text', content: '5. Contact supervisor to continue scheduling' },
    ],
  },
  {
    id: 'running-long',
    title: 'Jobs Taking Longer Than Expected',
    icon: Timer,
    steps: [
      { type: 'text', content: 'As soon as you know the job will run into another time window:' },
      { type: 'text', content: '1. Contact supervisor with new estimated finish time' },
      { type: 'text', content: '2. This allows communication with following clients about late arrival' },
    ],
  },
  {
    id: 'late-client-mad',
    title: 'Late To Job & Client Is Mad',
    icon: Frown,
    steps: [
      { type: 'text', content: '1. Offer the client a $25 off coupon to apologize' },
      { type: 'text', content: '2. Do not ask for a review unless they seem super happy at the end' },
    ],
  },
  {
    id: 'price-complaint',
    title: 'Client Mad About Price After Job',
    icon: DollarSign,
    steps: [
      { type: 'text', content: '1. Stay Calm & Professional — Don\'t argue or get defensive' },
      { type: 'script', label: '2. Reiterate the Upfront Price:', content: 'I understand your concern. Just to clarify, before we started, we gave you an upfront price of $___, and you approved it before we began loading.' },
      { type: 'script', label: '3. Explain Pricing (If Needed):', content: 'Our pricing is based on the amount of space your items take in the truck, plus labor and disposal costs.' },
      { type: 'text', content: '4. Offer $25 off as goodwill gesture (only if approved by supervisor)' },
      { type: 'text', content: '5. Avoid asking for a review — If they\'re upset, don\'t ask' },
      { type: 'text', content: '6. If they refuse to pay — Contact supervisor immediately before leaving' },
    ],
  },
];

export function ProceduresSection() {
  const [expanded, setExpanded] = useState<string | null>('no-answer-phone');

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
      <h2 className="text-2xl font-bold text-slate-900 mb-2">Procedures & Edge Cases</h2>
      <p className="text-slate-600 mb-6">What to do when things don't go as planned.</p>

      <div className="space-y-3">
        {PROCEDURES.map((procedure) => {
          const Icon = procedure.icon;
          return (
            <div key={procedure.id} className="border border-slate-200 rounded-xl overflow-hidden">
              <button
                onClick={() => setExpanded(expanded === procedure.id ? null : procedure.id)}
                className="w-full px-4 py-3 flex items-center justify-between bg-slate-50 hover:bg-slate-100 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-5 h-5 text-slate-500" />
                  <span className="font-medium text-slate-900">{procedure.title}</span>
                </div>
                {expanded === procedure.id ? (
                  <ChevronDown className="w-5 h-5 text-slate-400" />
                ) : (
                  <ChevronRight className="w-5 h-5 text-slate-400" />
                )}
              </button>

              {expanded === procedure.id && (
                <div className="p-4 bg-white space-y-3">
                  {procedure.note && (
                    <p className="text-sm text-slate-500 italic">{procedure.note}</p>
                  )}
                  {procedure.steps.map((step, i) => (
                    <div key={i}>
                      {step.type === 'text' && (
                        <p className="text-sm text-slate-600">{step.content}</p>
                      )}
                      {step.type === 'script' && (
                        <div>
                          {step.label && <p className="text-sm text-slate-500 mb-2">{step.label}</p>}
                          <ScriptBlock>{step.content}</ScriptBlock>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

