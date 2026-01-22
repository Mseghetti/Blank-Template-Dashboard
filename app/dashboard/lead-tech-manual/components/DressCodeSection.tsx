'use client';

import { CheckCircle, XCircle, AlertCircle, Smile, Eye, Hand } from 'lucide-react';

const MUST_WEAR = [
  'Two Dudes Junk Removal polo (provided)',
  'Two Dudes Junk Removal hoodie (provided)',
  'Two Dudes Junk Removal hat (provided)',
  'Black work pants (not provided—Dickies 874 recommended)',
  'Steel-toe work boots (not provided)',
  'Work gloves (provided, but we recommend buying your own for ~$5)',
];

const CANNOT_WEAR = [
  'Graphic T-shirts, tank tops, or non-company shirts',
  'Basketball shorts, gym shorts, or ripped jeans',
  'Flip-flops, Crocs, or regular sneakers',
  'Hats backwards or with another company\'s logo',
  'Facial hardware',
];

const VERBAL_GUIDELINES = [
  'Be polite and respectful—always say "please" and "thank you"',
  'Listen carefully—let clients explain what they need before responding',
  'Never argue with a client—if there\'s an issue, call your Team Lead',
  'No cursing, complaining, or inappropriate jokes—you\'re in someone\'s home',
];

const NONVERBAL_GUIDELINES = [
  'Respect the property—don\'t lean on walls, touch things unnecessarily, or track dirt inside',
  'Be efficient but careful—don\'t rush and damage something',
  'Maintain professional body language—stand upright, make eye contact, avoid crossing arms',
  'Maintain good hygiene—brush your teeth, wear deodorant, stay clean',
  'Always smile—a friendly attitude makes a great impression',
];

export function DressCodeSection() {
  return (
    <div className="space-y-6">
      {/* Dress Code */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Dress Code & Professionalism</h2>
        
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <h3 className="font-semibold text-blue-800 mb-2">Why Appearance Matters</h3>
          <p className="text-slate-700 text-sm">
            A professional appearance helps clients trust you. Show up in dirty, ripped, or unprofessional 
            clothing and clients will assume you don't take the job seriously. That hurts our reputation 
            and our ability to charge premium prices.
          </p>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-6">
          <p className="text-sm text-slate-700">
            <strong>Pro Tip:</strong> If you get dirty on an outdoor job, clean up as best you can with the towels in the truck before the next job.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Must Wear */}
          <div>
            <h3 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-emerald-500" />
              What You MUST Wear Every Day
            </h3>
            <div className="space-y-2">
              {MUST_WEAR.map((item) => (
                <div key={item} className="flex items-start gap-2 bg-emerald-50 rounded-lg p-3">
                  <CheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                  <span className="text-sm text-slate-700">{item}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Cannot Wear */}
          <div>
            <h3 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
              <XCircle className="w-5 h-5 text-red-500" />
              What You CAN'T Wear
            </h3>
            <div className="space-y-2">
              {CANNOT_WEAR.map((item) => (
                <div key={item} className="flex items-start gap-2 bg-red-50 rounded-lg p-3">
                  <XCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                  <span className="text-sm text-slate-700">{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Client Interactions */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <h2 className="text-xl font-bold text-slate-900 mb-6">Client Interactions</h2>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Verbal */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Hand className="w-4 h-4 text-blue-600" />
              </div>
              <h3 className="font-semibold text-slate-900">Verbal Guidelines</h3>
            </div>
            <div className="space-y-2">
              {VERBAL_GUIDELINES.map((item) => (
                <div key={item} className="flex items-start gap-2 bg-slate-50 rounded-lg p-3">
                  <CheckCircle className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" />
                  <span className="text-sm text-slate-700">{item}</span>
                </div>
              ))}
            </div>
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 mt-4">
              <p className="text-sm text-red-800 font-medium">
                <AlertCircle className="w-4 h-4 inline mr-1" />
                Non-Negotiable: The client is always listening.
              </p>
            </div>
          </div>

          {/* Non-Verbal */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Eye className="w-4 h-4 text-purple-600" />
              </div>
              <h3 className="font-semibold text-slate-900">Non-Verbal Guidelines</h3>
            </div>
            <div className="space-y-2">
              {NONVERBAL_GUIDELINES.map((item) => (
                <div key={item} className="flex items-start gap-2 bg-slate-50 rounded-lg p-3">
                  <Smile className="w-4 h-4 text-purple-500 flex-shrink-0 mt-0.5" />
                  <span className="text-sm text-slate-700">{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

