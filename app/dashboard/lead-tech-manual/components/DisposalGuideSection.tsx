'use client';

import { useState } from 'react';
import { MapPin, Clock, DollarSign, AlertCircle, CheckCircle } from 'lucide-react';

const LOCATIONS = [
  {
    id: 'alpha-ridge',
    name: 'Alpha Ridge Landfill',
    county: 'Howard County',
    address: '2350 Marriottsville Rd, Marriottsville, MD 21104',
    hours: '8:00 AM – 3:00 PM | Monday – Saturday',
    note: 'Once you enter before 3:01 PM, you can dump—you won\'t get kicked out.',
    mapNote: 'Once you turn into the property, stop using your maps—it will be inaccurate.',
    services: [
      { name: 'General Trash / Junk', price: '$106/ton', details: 'Provide Howard County address (Columbia, Elkridge, Ellicott City)' },
      { name: 'Metal / Scrap Metal', price: 'FREE', details: 'Items 20%+ metal (excluding sleeper sofas). Dispose before tipping floor.' },
      { name: 'Wood Waste (Brush)', price: '$30/ton', details: 'Follow signs to wood waste area' },
      { name: 'Refrigerators / AC Units', price: '$15/item', details: 'Tell booth you\'re commercial with freon items' },
      { name: 'Tires Without Rim', price: '~$4–$5/tire', details: 'Turn left at transfer station' },
    ],
  },
  {
    id: 'millersville',
    name: 'Millersville Landfill',
    county: 'Anne Arundel County',
    address: '389 Burns Crossing Rd, Severn, MD 21144',
    hours: '8:00 AM – 4:00 PM | Monday – Saturday',
    note: 'Hard Stop: 4:10 PM — After this you will be kicked out.',
    mapNote: 'Stop using maps once on property. Check website cameras for line length.',
    services: [
      { name: 'General Trash / Junk', price: '$100/ton', details: 'Company: [YOUR DISPOSAL COMPANY], Address: [LOCATION]' },
      { name: 'Scrap, Refrigerators, Propane, Paint, Mattresses, Wood', price: '$100/ton', details: 'At second booth, turn right' },
    ],
  },
  {
    id: 'bestway',
    name: 'Bestway Recycling Center',
    county: 'Scrap Metals',
    address: '6599 Washington Blvd, Elkridge, MD 21075',
    hours: '8:00 AM – 5:45 PM | 7 Days a week',
    note: 'You Get Paid: $0.05+ per lb',
    services: [
      { name: 'Scrap Metal', price: 'PAID', details: 'Provide driver\'s license and plate number' },
    ],
  },
  {
    id: 'machado',
    name: 'Machado Recycling',
    county: 'Clean Concrete',
    address: '2930 Hammonds Ferry Rd, Halethorpe, MD 21227',
    hours: '6:30 AM – 4:00 PM Mon–Fri | 6:30 AM – 12:00 PM Sat',
    note: '',
    services: [
      { name: 'Clean Concrete', price: '~$35/load', details: 'One-way bridge to scalehouse' },
    ],
  },
];

const DONATION_CENTERS = ['Goodwill', '2nd Avenue', 'Habitat for Humanity', 'Greendrop'];

export function DisposalGuideSection() {
  const [activeLocation, setActiveLocation] = useState('alpha-ridge');

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
      <h2 className="text-2xl font-bold text-slate-900 mb-2">Disposal Guide</h2>
      <p className="text-slate-600 mb-6">Know where to take everything and how much it costs.</p>

      {/* Receipt Handling */}
      <div className="bg-slate-50 rounded-lg p-4 mb-6">
        <h4 className="font-semibold text-slate-800 mb-2">Receipt & Cash Handling</h4>
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="flex items-center gap-2 bg-slate-900 text-white rounded-lg px-4 py-2">
            <div className="w-3 h-3 bg-slate-700 rounded-full" />
            <span className="text-sm">All receipts → <strong>Black zipper bag</strong></span>
          </div>
          <div className="flex items-center gap-2 bg-blue-600 text-white rounded-lg px-4 py-2">
            <div className="w-3 h-3 bg-blue-400 rounded-full" />
            <span className="text-sm">All checks & cash → <strong>Blue zipper bag</strong></span>
          </div>
        </div>
      </div>

      {/* Location Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-4 -mx-2 px-2">
        {LOCATIONS.map((loc) => (
          <button
            key={loc.id}
            onClick={() => setActiveLocation(loc.id)}
            className={`flex-shrink-0 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeLocation === loc.id
                ? 'bg-emerald-100 text-emerald-700'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {loc.name.split(' ')[0]}
          </button>
        ))}
      </div>

      {/* Location Details */}
      {LOCATIONS.map((loc) => (
        activeLocation === loc.id && (
          <div key={loc.id} className="border border-slate-200 rounded-xl overflow-hidden">
            <div className="bg-slate-50 p-4 border-b border-slate-200">
              <h3 className="text-lg font-semibold text-slate-900">{loc.name}</h3>
              <p className="text-sm text-slate-500">{loc.county}</p>
            </div>
            <div className="p-4 space-y-4">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-slate-400 mt-0.5" />
                <p className="text-slate-700">{loc.address}</p>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-slate-400 mt-0.5" />
                <p className="text-slate-700">{loc.hours}</p>
              </div>
              {loc.mapNote && (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                  <p className="text-sm text-amber-800">
                    <AlertCircle className="w-4 h-4 inline mr-1" />
                    {loc.mapNote}
                  </p>
                </div>
              )}
              {loc.note && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3">
                  <p className="text-sm text-emerald-800 font-medium">{loc.note}</p>
                </div>
              )}

              <div className="space-y-3">
                <h4 className="font-semibold text-slate-800">Services & Pricing</h4>
                {loc.services.map((service) => (
                  <div key={service.name} className="bg-slate-50 rounded-lg p-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-slate-900">{service.name}</span>
                      <span className={`font-bold ${service.price === 'FREE' || service.price === 'PAID' ? 'text-emerald-600' : 'text-slate-700'}`}>
                        {service.price}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600">{service.details}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )
      ))}

      {/* Mixed Load Note */}
      <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mt-4">
        <p className="text-sm text-amber-800">
          <AlertCircle className="w-4 h-4 inline mr-1" />
          <strong>Note:</strong> For mixed loads (junk + tires + wood), you must reweigh on the scales each time—they're priced differently.
        </p>
      </div>

      {/* Donation Centers */}
      <div className="mt-6 bg-emerald-50 border border-emerald-200 rounded-xl p-4">
        <h4 className="font-semibold text-emerald-800 mb-2">Donation Centers</h4>
        <p className="text-sm text-slate-600 mb-3">Take items in near-perfect condition. If ½ truck+ of donatable items, go to closest center.</p>
        <div className="flex flex-wrap gap-2">
          {DONATION_CENTERS.map((center) => (
            <span key={center} className="px-3 py-1.5 bg-white border border-emerald-200 rounded-full text-sm text-emerald-700">
              {center}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

