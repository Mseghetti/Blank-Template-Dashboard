'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

const FAQ_DATA = [
  { q: "Do you donate?", a: "We actually do donate, we work with Habitat for Humanity and Goodwill to donate items. The crew will assess the items when they get there and let you know if they can be donated." },
  { q: "Do you provide a tax receipt?", a: "Yes! If we are able to donate the items we can send you a picture of the tax receipt!" },
  { q: "How long will it take?", a: "It depends on the job, but our crews do work very fast!" },
  { q: "Do you charge by the hour?", a: "We actually do not charge by the hour, our pricing depends on how much space your items take up in our truck." },
  { q: "Do you take hazardous waste?", a: "In Maryland, they do not let commercial haulers take hazardous, but what I can do is tell you how to handle it. What county do you live in?" },
  { q: "What payment do you accept?", a: "Our crews have a card reader on the truck to accept cards (credit or debit). We also accept checks for payment." },
  { q: "Do I need to be there?", a: "Yes! We can definitely take care of that. What we can do is have our crew call you for the estimate, then send you an invoice once they are done." },
  { q: "Do I need to put the items outside or in the garage?", a: "We are actually a full service junk removal company, so we can take the items wherever they are!" },
  { q: "How far in advance do you need?", a: "We only need a couple of days for a regular job, if it's a huge house cleanout we would need about a week in advance." },
  { q: "Where are you located?", a: "We are in Hanover, right next to BWI." },
  { q: "Do you deliver?", a: "We do not deliver, but we do remove old unwanted items." },
  { q: "Do you have insurance?", a: "Great question! We do actually have full workers compensation insurance and liability insurance." },
  { q: "Can you disassemble things?", a: "Yes we can! Our crews are fully equipped to handle any job." },
  { q: "Do you price match?", a: "Good question! We actually do price match a written quote that is by a licensed and insured company. No need to worry about that though, we are a small local company and are extremely competitive with our pricing." },
  { q: "How will you remove x item?", a: "How did it get into the home? Our crews are trained to remove almost anything and they can assess the situation when they get there to determine if it's possible." },
  { q: "Do you offer discounts?", a: "We do have a military discount that is 5% off." },
  { q: "Can you take e-waste?", a: "Yes we can!" },
  { q: "Do you do referrals?", a: "Yes we do offer a referral fee, which is $50. We can send that to you in a gift card." },
  { q: "How big is your truck?", a: "Our truck bed is 12 feet long, 8 feet wide, and 5 feet tall." },
];

export function FAQSection() {
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredFAQs = searchQuery
    ? FAQ_DATA.filter(faq => 
        faq.q.toLowerCase().includes(searchQuery.toLowerCase()) ||
        faq.a.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : FAQ_DATA;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900">❓ Frequently Asked Questions</h2>
        <p className="text-slate-500 mt-1">Quick answers for common questions</p>
      </div>

      {/* Search */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search FAQs..."
          className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
        />
      </div>

      {/* FAQ List */}
      <div className="space-y-3">
        {filteredFAQs.map((faq, i) => (
          <div
            key={i}
            className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden"
          >
            <button
              onClick={() => setExpandedIndex(expandedIndex === i ? null : i)}
              className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-slate-50 transition-colors"
            >
              <span className="font-semibold text-slate-900">Q: {faq.q}</span>
              {expandedIndex === i ? (
                <ChevronUp className="w-5 h-5 text-slate-400 shrink-0" />
              ) : (
                <ChevronDown className="w-5 h-5 text-slate-400 shrink-0" />
              )}
            </button>
            {expandedIndex === i && (
              <div className="px-5 pb-4">
                <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-200">
                  <p className="text-emerald-800">A: {faq.a}</p>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Hazardous Waste Info */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900">Hazardous Waste Handling Instructions</h3>
        </div>
        <div className="p-5">
          <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
            <ul className="text-sm text-amber-800 space-y-2">
              <li>• You can take it to your local landfill during household hazardous waste dropoff days</li>
              <li>• You can put the waste in kitty litter to dry out, then we can actually take it</li>
              <li>• You can call 'Yuck! Old Paint' to take it</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

