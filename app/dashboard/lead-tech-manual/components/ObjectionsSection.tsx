'use client';

import { useState } from 'react';
import { ChevronDown, ChevronRight, AlertCircle, Copy, Check } from 'lucide-react';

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

const OBJECTIONS = [
  {
    id: 'not-ready',
    title: '"I\'m Not Ready To Get Items Removed"',
    scripts: [
      'Totally understand. The good thing is you don\'t have to prepare anything. We\'ll pull boxes down, sort items, and get it done wherever the stuff is.',
      'Just so I understand—is it the price, or something else holding you back?',
      'Got it. Let me ask—if we left and came back next week, what would be different? Same stuff, same price, except right now it\'s still in your way.',
    ],
  },
  {
    id: 'estimate',
    title: '"I Just Wanted An Estimate"',
    scripts: [
      'Just so I understand—is it the price, or something else holding you back?',
      'Most people who say that just want to make sure the price is fair. If it is, would you rather have it gone today or still be dealing with it a month from now?',
    ],
  },
  {
    id: 'shop-around',
    title: '"I Need To Shop Around"',
    scripts: [
      'Totally makes sense. Just so you know, most people who shop around end up calling us back because competitors are often the same or higher priced. The difference is, we\'re here now and can take care of it today.',
      'Everyone pays the same disposal costs. The only way to go cheaper is by cutting corners—usually with untrained or unprofessional crews. That\'s when damage happens. With us, it\'s done right and done now.',
    ],
  },
  {
    id: 'expensive',
    title: '"The Price Is Too Expensive"',
    scripts: [
      'This covers everything—labor, transport, disposal, cleanup. What would you expect a best-in-class service like this to cost?',
    ],
    subScripts: [
      {
        label: 'If they mention DIY:',
        script: 'I get it. But if you rented a truck, bought fuel, paid dump fees, and gave up your weekend, you\'d spend the same if not more. We\'re here now and can get it gone now.',
      },
      {
        label: 'If they mention a competitor:',
        script: 'Most competitors are actually priced higher, especially franchises that add corporate fees. We cut that out, so this is already the better deal. We\'re here right now, ready to get this out of your life.',
      },
    ],
  },
  {
    id: 'lower-price',
    title: '"Can You Do $XXX?"',
    scripts: [
      'No, but we can do it for $XXX + $500.',
    ],
    note: '(Say this jokingly—it shows our price is our price)',
  },
  {
    id: 'budget',
    title: '"I Have A Specific Budget"',
    scripts: [],
    description: 'Let them know you can work with them, but you must prioritize to ensure you take the items most important to them within their budget.',
  },
  {
    id: 'spouse',
    title: '"I Need To Talk To My Spouse"',
    scripts: [
      'Totally understand. Out of curiosity, what do you think they would say?',
    ],
  },
];

export function ObjectionsSection() {
  const [expanded, setExpanded] = useState<string | null>('not-ready');

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
      <h2 className="text-2xl font-bold text-slate-900 mb-2">Handling Objections</h2>
      <p className="text-slate-600 mb-4">Know these by heart. One strong answer beats three weak ones.</p>

      {/* Rules */}
      <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6">
        <h4 className="font-semibold text-amber-800 mb-2">Rules</h4>
        <ul className="text-sm text-slate-700 space-y-1">
          <li>• Know these by heart</li>
          <li>• Don't give too many rebuttals—one strong answer beats three weak ones</li>
          <li>• Tone is everything—match their energy, but lead with confidence</li>
          <li>• Be careful not to bombard the client</li>
        </ul>
      </div>

      <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-6">
        <p className="text-sm text-red-800 font-medium">
          <AlertCircle className="w-4 h-4 inline mr-1" />
          TONE IS EVERYTHING. SHOW EMPATHY.
        </p>
      </div>

      {/* Objection Accordions */}
      <div className="space-y-3">
        {OBJECTIONS.map((objection) => (
          <div key={objection.id} className="border border-slate-200 rounded-xl overflow-hidden">
            <button
              onClick={() => setExpanded(expanded === objection.id ? null : objection.id)}
              className="w-full px-4 py-3 flex items-center justify-between bg-slate-50 hover:bg-slate-100 transition-colors"
            >
              <span className="font-medium text-slate-900">{objection.title}</span>
              {expanded === objection.id ? (
                <ChevronDown className="w-5 h-5 text-slate-400" />
              ) : (
                <ChevronRight className="w-5 h-5 text-slate-400" />
              )}
            </button>
            {expanded === objection.id && (
              <div className="p-4 space-y-3 bg-white">
                {objection.description && (
                  <p className="text-slate-600 text-sm">{objection.description}</p>
                )}
                {objection.scripts.map((script, i) => (
                  <ScriptBlock key={i}>{script}</ScriptBlock>
                ))}
                {objection.subScripts && objection.subScripts.map((sub, i) => (
                  <div key={i}>
                    <p className="text-sm text-slate-500 mb-2">{sub.label}</p>
                    <ScriptBlock>{sub.script}</ScriptBlock>
                  </div>
                ))}
                {objection.note && (
                  <p className="text-sm text-slate-500 italic">{objection.note}</p>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Last Resort */}
      <div className="bg-purple-50 border border-purple-200 rounded-xl p-4 mt-6">
        <h4 className="font-semibold text-purple-800 mb-2">Last Resort</h4>
        <p className="text-slate-700 text-sm">
          You can always call ops and offer a special "Deal Of A Lifetime."
        </p>
        <p className="text-purple-800 text-sm font-medium mt-2">
          Get a YES or call OPS before you leave to see if there's any way to make a deal.
        </p>
      </div>
    </div>
  );
}

