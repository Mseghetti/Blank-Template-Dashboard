'use client';

import { useState } from 'react';

export function SpecialtyItemsSection() {
  const [shedLength, setShedLength] = useState('');
  const [shedWidth, setShedWidth] = useState('');
  const [deckLength, setDeckLength] = useState('');
  const [deckWidth, setDeckWidth] = useState('');

  // Calculate shed pricing
  const shedSqFt = shedLength && shedWidth ? parseInt(shedLength) * parseInt(shedWidth) : 0;
  const shedLowPrice = shedSqFt * 10;
  const shedHighPrice = shedSqFt * 12;

  // Calculate deck pricing
  const deckSqFt = deckLength && deckWidth ? parseInt(deckLength) * parseInt(deckWidth) : 0;
  let deckPricePerSqFt = 6;
  if (deckSqFt > 800) deckPricePerSqFt = 4;
  else if (deckSqFt > 450) deckPricePerSqFt = 4.25;
  else if (deckSqFt > 300) deckPricePerSqFt = 4.75;
  const deckPrice = Math.round(deckSqFt * deckPricePerSqFt);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900">📦 Specialty Items</h2>
        <p className="text-slate-500 mt-1">Hot tubs, sheds, and decks</p>
      </div>

      {/* Hot Tub Section */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900 flex items-center gap-2">
            <span className="text-xl">🛁</span> Hot Tub
          </h3>
        </div>
        <div className="p-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-xs font-semibold text-blue-600 uppercase mb-2">Questions to Ask</p>
              <ul className="text-sm text-blue-700 space-y-2">
                <li>• Where is it? On a patio? On a deck?</li>
                <li>• Will it have to go up or down any steps?</li>
                <li>• Is the electricity disconnected?</li>
                <li>• Is it drained?</li>
                <li>• Is it a standard sized hot tub? (6 feet by 6 feet)</li>
              </ul>
              <p className="text-sm text-blue-600 mt-3 italic">Send a text to customer for photos.</p>
            </div>
            <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-200">
              <p className="text-xs font-semibold text-emerald-600 uppercase mb-2">Hot Tub Pricing</p>
              <div className="space-y-3">
                <div>
                  <p className="font-semibold text-emerald-700">$587-$657</p>
                  <p className="text-xs text-emerald-600">No steps, no steep hill, standard sized (6x6)</p>
                </div>
                <div>
                  <p className="font-semibold text-emerald-700">$697-$797</p>
                  <p className="text-xs text-emerald-600">Not standard sized OR has to be cut up</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Shed Section with Calculator */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900 flex items-center gap-2">
            <span className="text-xl">🏠</span> Sheds
            <span className="text-xs text-slate-500 font-normal ml-2">(Need 3-4 hours to complete)</span>
          </h3>
        </div>
        <div className="p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
              <p className="text-xs font-semibold text-amber-600 uppercase mb-2">Questions to Ask</p>
              <ul className="text-sm text-amber-700 space-y-2">
                <li>• Approximate dimensions?</li>
                <li>• Any concrete to take? (+$2/sq ft)</li>
                <li>• Connected to electricity?</li>
                <li>• Can we drive truck up to it?</li>
                <li>• Items inside?</li>
              </ul>
            </div>
            
            {/* Shed Calculator */}
            <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-200">
              <p className="text-xs font-semibold text-emerald-600 uppercase mb-2">Shed Price Calculator ($10-$12/sq ft)</p>
              <div className="flex gap-2 mb-3">
                <input
                  type="number"
                  value={shedLength}
                  onChange={(e) => setShedLength(e.target.value)}
                  placeholder="Length (ft)"
                  className="w-full px-3 py-2 border border-emerald-300 rounded-lg text-sm"
                />
                <span className="text-emerald-600 self-center">×</span>
                <input
                  type="number"
                  value={shedWidth}
                  onChange={(e) => setShedWidth(e.target.value)}
                  placeholder="Width (ft)"
                  className="w-full px-3 py-2 border border-emerald-300 rounded-lg text-sm"
                />
              </div>
              {shedSqFt > 0 && (
                <div className="p-3 bg-white rounded-lg">
                  <p className="text-sm text-emerald-700">
                    <strong>{shedSqFt} sq ft</strong> = <strong>${shedLowPrice.toLocaleString()}</strong> - <strong>${shedHighPrice.toLocaleString()}</strong>
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Permit Requirements */}
          <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
            <p className="text-xs font-semibold text-slate-600 uppercase mb-2">When customer needs a permit</p>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-sm">
              <div className="p-2 bg-white rounded border"><strong>Howard:</strong> Over 200 sq ft</div>
              <div className="p-2 bg-white rounded border"><strong>PG:</strong> Over 150 sq ft</div>
              <div className="p-2 bg-white rounded border"><strong>Baltimore Co:</strong> Over 120 sq ft</div>
              <div className="p-2 bg-white rounded border"><strong>Baltimore City:</strong> Over 120 sq ft</div>
              <div className="p-2 bg-white rounded border"><strong>Anne Arundel:</strong> Over 200 sq ft</div>
            </div>
          </div>
        </div>
      </div>

      {/* Deck Section with Calculator */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900 flex items-center gap-2">
            <span className="text-xl">🪵</span> Deck
          </h3>
        </div>
        <div className="p-5 space-y-4">
          {/* Deck Pricing Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th className="text-left py-2 px-3 font-semibold text-slate-700">Size</th>
                  <th className="text-left py-2 px-3 font-semibold text-slate-700">Price per sq ft</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr><td className="py-2 px-3">0-300 sq ft</td><td className="py-2 px-3 font-semibold">$6/sq ft</td></tr>
                <tr><td className="py-2 px-3">300-450 sq ft</td><td className="py-2 px-3 font-semibold">$4.75/sq ft</td></tr>
                <tr><td className="py-2 px-3">450-800 sq ft</td><td className="py-2 px-3 font-semibold">$4.25/sq ft</td></tr>
                <tr><td className="py-2 px-3">800+ sq ft</td><td className="py-2 px-3 font-semibold">~$4/sq ft</td></tr>
              </tbody>
            </table>
          </div>

          {/* Deck Calculator */}
          <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-200">
            <p className="text-xs font-semibold text-emerald-600 uppercase mb-2">Deck Price Calculator</p>
            <div className="flex gap-2 mb-3">
              <input
                type="number"
                value={deckLength}
                onChange={(e) => setDeckLength(e.target.value)}
                placeholder="Length (ft)"
                className="w-full px-3 py-2 border border-emerald-300 rounded-lg text-sm"
              />
              <span className="text-emerald-600 self-center">×</span>
              <input
                type="number"
                value={deckWidth}
                onChange={(e) => setDeckWidth(e.target.value)}
                placeholder="Width (ft)"
                className="w-full px-3 py-2 border border-emerald-300 rounded-lg text-sm"
              />
            </div>
            {deckSqFt > 0 && (
              <div className="p-3 bg-white rounded-lg">
                <p className="text-sm text-emerald-700">
                  <strong>{deckSqFt} sq ft</strong> @ ${deckPricePerSqFt}/sq ft = <strong>${deckPrice.toLocaleString()}</strong>
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Structure Objection Handling */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900">Objection Handling for Structures</h3>
        </div>
        <div className="p-5 space-y-3">
          <div className="p-4 bg-red-50 rounded-lg border border-red-200">
            <p className="text-xs font-semibold text-red-600 uppercase mb-2">"That's higher than I expected"</p>
            <p className="text-sm text-red-700 mb-2"><strong>Diagnose:</strong> "Got it. When you say higher, what number were you thinking?"</p>
            <p className="text-sm text-red-700"><strong>Reframe:</strong> "Our team is fully insured, trained, and highly skilled. We won't change the price after the work is done, and the debris isn't going to be left on the side of the road."</p>
          </div>
          <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
            <p className="text-xs font-semibold text-amber-600 uppercase mb-2">Possible discount if needed</p>
            <p className="text-sm text-amber-700 italic">"We are running a $30 discount for repeat customers, but I can apply it to your service now"</p>
          </div>
        </div>
      </div>
    </div>
  );
}

