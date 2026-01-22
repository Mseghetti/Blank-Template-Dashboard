'use client';

import { useState } from 'react';
import { AlertCircle, CheckCircle, XCircle, Copy, Check } from 'lucide-react';

function ScriptBlock({ children, label }: { children: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(children);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="bg-slate-800 rounded-lg p-4 relative group">
      {label && <p className="text-xs text-slate-400 mb-2">{label}</p>}
      <p className="text-emerald-300 font-mono text-sm pr-10">"{children}"</p>
      <button onClick={handleCopy} className="absolute top-3 right-3 p-1.5 rounded bg-slate-700 hover:bg-slate-600">
        {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-slate-400" />}
      </button>
    </div>
  );
}

const DIRTY_WORDS = ['Maybe', 'Probably', 'I think', 'Could be', 'Should be'];

export function SalesQuotingSection() {
  return (
    <div className="space-y-6">
      {/* Generating Quotes */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Sales & Quoting System</h2>
        <p className="text-slate-600 mb-6">Quote accurately, close confidently, and maximize every job.</p>

        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6">
          <p className="text-slate-700">
            <strong>Golden Rule:</strong> It's better to overestimate slightly and come down than to underestimate and not be able to go up. 
            <span className="text-amber-700 font-medium"> Never INCREASE your quote unless the scope changes.</span>
          </p>
        </div>

        {/* The 3 Tests */}
        <h3 className="text-lg font-semibold text-slate-900 mb-4">The 3 Tests for Every Quote</h3>
        <div className="grid md:grid-cols-3 gap-4 mb-6">
          <div className="bg-blue-50 rounded-xl p-4 border border-blue-100">
            <div className="text-3xl font-bold text-blue-600 mb-2">1</div>
            <h4 className="font-semibold text-slate-900 mb-1">Space</h4>
            <p className="text-sm text-slate-600">How much space will items take in the truck? (Load size)</p>
          </div>
          <div className="bg-purple-50 rounded-xl p-4 border border-purple-100">
            <div className="text-3xl font-bold text-purple-600 mb-2">2</div>
            <h4 className="font-semibold text-slate-900 mb-1">Time</h4>
            <p className="text-sm text-slate-600">Each ¼ load = 30 min labor. 1 full load = 2 hours. Charge extra if longer.</p>
          </div>
          <div className="bg-orange-50 rounded-xl p-4 border border-orange-100">
            <div className="text-3xl font-bold text-orange-600 mb-2">3</div>
            <h4 className="font-semibold text-slate-900 mb-1">Weight</h4>
            <p className="text-sm text-slate-600">Construction debris (brick, concrete) = bedload rate at 1 foot high max.</p>
          </div>
        </div>

        <div className="bg-slate-50 rounded-lg p-4 mb-6">
          <p className="text-slate-700"><strong>Extra Labor Fee:</strong> $75 per person/hour</p>
        </div>

        {/* Construction Debris */}
        <div className="bg-orange-50 border border-orange-200 rounded-xl p-5 mb-6">
          <h4 className="font-semibold text-orange-800 mb-3">Construction Debris Rules</h4>
          <ul className="text-slate-700 space-y-2 text-sm">
            <li className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-orange-600 mt-0.5" />
              Brick, concrete, tile = Bedload rate (loaded 1 foot high max)
            </li>
            <li className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-orange-600 mt-0.5" />
              Higher than 1 foot is too heavy—do not exceed
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-orange-600 mt-0.5" />
              Minimal amounts mixed with junk: charge in $20 increments
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-orange-600 mt-0.5" />
              Exception: 1–5 bricks = no charge
            </li>
          </ul>
        </div>

        {/* Hazardous Waste */}
        <div className="bg-red-50 border border-red-200 rounded-xl p-5 mb-6">
          <h4 className="font-semibold text-red-800 mb-3">Hazardous Waste</h4>
          <p className="text-slate-700 mb-2"><strong>We cannot take:</strong> Paint, chemicals, spray bottles, etc.</p>
          <p className="text-slate-600 text-sm">Tell clients to look up their county landfill's hazardous waste drop-off days, or recommend <strong>Yuck Old Paint!</strong></p>
        </div>

        {/* Load Size Estimation */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 mb-6">
          <h4 className="font-semibold text-slate-900 mb-3">How to Estimate Load Size</h4>
          <ul className="text-slate-600 space-y-2 text-sm">
            <li>• Visualize how much space items would take in the truck</li>
            <li>• For multiple rooms, count each area separately and add up</li>
            <li>• Example: Room 1 = ¼ load + Room 2 = ½ load + Room 3 = 1 load = <strong>1¾ total</strong></li>
          </ul>
        </div>

        {/* Demolition Pricing */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-5">
          <h4 className="font-semibold text-slate-900 mb-3">Demolition Pricing</h4>
          <p className="text-sm text-slate-600 mb-4">Present as <strong>"load size + extra labor"</strong>—not the calculations.</p>
          
          <ScriptBlock label="Example Script">The shed is going to be a full load at $757. For the additional labor to tear it down, it's an extra $500—so the total will be $1,257.</ScriptBlock>

          <div className="grid md:grid-cols-2 gap-4 mt-4">
            <div className="bg-white rounded-lg p-4 border border-slate-200">
              <h5 className="font-medium text-slate-800 mb-2">Sheds</h5>
              <ul className="text-sm text-slate-600 space-y-1">
                <li>• Rate: $10–$12 per sq ft</li>
                <li>• Minimum: Full load charge</li>
                <li>• Add extra labor if needed</li>
              </ul>
            </div>
            <div className="bg-white rounded-lg p-4 border border-slate-200">
              <h5 className="font-medium text-slate-800 mb-2">Decks</h5>
              <ul className="text-sm text-slate-600 space-y-1">
                <li>• 0–300 sq ft: $6/sq ft</li>
                <li>• 300–450 sq ft: $4.75/sq ft</li>
                <li>• 450–800 sq ft: $4.25/sq ft</li>
                <li>• 800+ sq ft: ~$4/sq ft</li>
              </ul>
            </div>
            <div className="bg-white rounded-lg p-4 border border-slate-200">
              <h5 className="font-medium text-slate-800 mb-2">Playgrounds</h5>
              <p className="text-sm text-slate-600">Load size + extra labor to disassemble</p>
            </div>
            <div className="bg-white rounded-lg p-4 border border-slate-200">
              <h5 className="font-medium text-slate-800 mb-2">Hot Tubs</h5>
              <ul className="text-sm text-slate-600 space-y-1">
                <li>• ½ to ⅝ for load size</li>
                <li>• If cutting: add $100–$250</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Delivering the Quote */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <h3 className="text-xl font-bold text-slate-900 mb-4">Delivering the Quote</h3>
        <p className="text-slate-600 mb-4"><strong>Confidence is key.</strong></p>

        <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 mb-6">
          <p className="text-slate-700 mb-2">Before you deliver, confirm you have:</p>
          <ul className="space-y-1">
            <li className="flex items-center gap-2 text-emerald-700">
              <CheckCircle className="w-4 h-4" /> Built relational rapport
            </li>
            <li className="flex items-center gap-2 text-emerald-700">
              <CheckCircle className="w-4 h-4" /> Built relevant rapport
            </li>
            <li className="flex items-center gap-2 text-emerald-700">
              <CheckCircle className="w-4 h-4" /> Found their WHY
            </li>
          </ul>
          <p className="text-sm text-emerald-800 mt-3 font-medium">If you haven't done all 3, you are not ready to deliver the quote.</p>
        </div>

        {/* Dirty Words */}
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <h4 className="font-semibold text-red-800 mb-2">Avoid "Dirty Words"</h4>
          <div className="flex flex-wrap gap-2">
            {DIRTY_WORDS.map((word) => (
              <span key={word} className="flex items-center gap-1 px-3 py-1 bg-red-100 rounded-full text-sm text-red-700">
                <XCircle className="w-3 h-3" /> {word}
              </span>
            ))}
          </div>
        </div>

        {/* 3-Step Delivery */}
        <h4 className="font-semibold text-slate-900 mb-4">The 3-Step Delivery</h4>
        <div className="space-y-4">
          <div className="bg-blue-50 rounded-xl p-4 border border-blue-100">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-bold">1</span>
              <h5 className="font-semibold text-blue-800">Lead With Value (Use Their WHY)</h5>
            </div>
            <ScriptBlock>I know you've been wanting this stuff gone for a long time. We're here right now, and by the time we leave, it's out of your life. You'll finally have your space back.</ScriptBlock>
          </div>

          <div className="bg-purple-50 rounded-xl p-4 border border-purple-100">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-6 h-6 bg-purple-500 text-white rounded-full flex items-center justify-center text-sm font-bold">2</span>
              <h5 className="font-semibold text-purple-800">Show Price</h5>
            </div>
            <ScriptBlock>We charge based on how much space your items take in our truck. From what I see, this will definitely be two-thirds full, so $547. If it ends up taking less space, you'll pay less.</ScriptBlock>
            <p className="text-sm text-slate-600 mt-2">(Show them the pricing sheet)</p>
          </div>

          <div className="bg-emerald-50 rounded-xl p-4 border border-emerald-100">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-6 h-6 bg-emerald-500 text-white rounded-full flex items-center justify-center text-sm font-bold">3</span>
              <h5 className="font-semibold text-emerald-800">Immediately Ask Assumptively</h5>
            </div>
            <ScriptBlock>Our truck is backed up in the driveway. What's the easiest way to take this stuff out—through the garage or the front door?</ScriptBlock>
            <p className="text-sm text-slate-600 mt-2">Or:</p>
            <ScriptBlock>Would you prefer to pay with card or check when we're done?</ScriptBlock>
          </div>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mt-4">
          <p className="text-slate-700 font-medium">Then: Sit in the awkward silence.</p>
          <p className="text-sm text-amber-800 mt-1">Pro Tip: First to speak loses.</p>
        </div>
      </div>
    </div>
  );
}

