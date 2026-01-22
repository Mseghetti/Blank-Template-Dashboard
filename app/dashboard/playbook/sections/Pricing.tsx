'use client';

export function PricingSection() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900">💰 Pricing</h2>
        <p className="text-slate-500 mt-1">Volume rates and truck information</p>
      </div>

      {/* General Quote Script - Top of Section */}
      <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl p-6 text-white shadow-lg">
        <h3 className="font-bold text-lg flex items-center gap-2">
          📞 Quoting Over the Phone
        </h3>
        <p className="text-emerald-100 text-sm mt-1">Use this script when giving any price estimate</p>
      </div>

      {/* Quote Script Steps */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900">General Quote Script</h3>
        </div>
        <div className="p-5 space-y-4">
          {/* Step 1: Build Value */}
          <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
            <p className="text-xs font-semibold text-blue-600 uppercase mb-2">Step 1: Build Value First</p>
            <p className="text-blue-800 italic">"We're a fully licensed and insured local company. Our crew is professional, shows up on time, and we'll have everything cleaned up before we leave."</p>
          </div>

          {/* Step 2: Give the Quote */}
          <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-200">
            <p className="text-xs font-semibold text-emerald-600 uppercase mb-2">Step 2: Give the Quote</p>
            <p className="text-emerald-800 italic">"Based on what you've described, that typically runs between <strong>$___</strong> and <strong>$___</strong>. The final price depends on what we see when we get there, but we'll always confirm before we start."</p>
          </div>

          {/* Step 3: Close */}
          <div className="p-4 bg-violet-50 rounded-lg border border-violet-200">
            <p className="text-xs font-semibold text-violet-600 uppercase mb-2">Step 3: Book It</p>
            <p className="text-violet-800 italic">"We have availability [TODAY/TOMORROW]. What time works best for you — morning or afternoon?"</p>
          </div>
        </div>
      </div>

      {/* Quick Tips */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900">💡 Quoting Tips</h3>
        </div>
        <div className="p-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-3 bg-amber-50 rounded-lg border border-amber-200">
              <p className="font-semibold text-amber-700 text-sm">Always give a range</p>
              <p className="text-xs text-amber-600 mt-1">Never lock in an exact price — "between $X and $Y"</p>
            </div>
            <div className="p-3 bg-amber-50 rounded-lg border border-amber-200">
              <p className="font-semibold text-amber-700 text-sm">Build value before price</p>
              <p className="text-xs text-amber-600 mt-1">Licensed, insured, professional crew</p>
            </div>
            <div className="p-3 bg-amber-50 rounded-lg border border-amber-200">
              <p className="font-semibold text-amber-700 text-sm">Ask for photos</p>
              <p className="text-xs text-amber-600 mt-1">"Can you text me a quick photo?"</p>
            </div>
            <div className="p-3 bg-amber-50 rounded-lg border border-amber-200">
              <p className="font-semibold text-amber-700 text-sm">Assume the sale</p>
              <p className="text-xs text-amber-600 mt-1">"Morning or afternoon?" not "Would you like to book?"</p>
            </div>
          </div>
        </div>
      </div>

      {/* Truck Info */}
      <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white shadow-lg">
        <h3 className="font-semibold text-blue-100 text-sm uppercase tracking-wide">Truck Dimensions</h3>
        <p className="text-3xl font-bold mt-2">12 ft × 8 ft × 5 ft</p>
        <p className="text-blue-100 mt-2">
          Our trucks are 20% bigger than most companies — same size as 8 pickup truck loads!
        </p>
      </div>

      {/* Volume-Based Pricing */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900">Volume-Based Pricing</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="text-left py-3 px-4 font-semibold text-slate-700">Load Size</th>
                <th className="text-left py-3 px-4 font-semibold text-slate-700">Price</th>
                <th className="text-left py-3 px-4 font-semibold text-slate-700">Load Size</th>
                <th className="text-left py-3 px-4 font-semibold text-slate-700">Price</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="py-3 px-4 bg-emerald-50 font-semibold text-emerald-700">Minimum</td>
                <td className="py-3 px-4 bg-emerald-50 font-bold text-emerald-700">$147</td>
                <td className="py-3 px-4">5/8 Truck</td>
                <td className="py-3 px-4 font-semibold">$657</td>
              </tr>
              <tr>
                <td className="py-3 px-4">1/8 Truck</td>
                <td className="py-3 px-4 font-semibold">$207</td>
                <td className="py-3 px-4">2/3 Truck</td>
                <td className="py-3 px-4 font-semibold">$707</td>
              </tr>
              <tr>
                <td className="py-3 px-4">1/6 Truck</td>
                <td className="py-3 px-4 font-semibold">$277</td>
                <td className="py-3 px-4">3/4 Truck</td>
                <td className="py-3 px-4 font-semibold">$747</td>
              </tr>
              <tr>
                <td className="py-3 px-4">1/4 Truck</td>
                <td className="py-3 px-4 font-semibold">$367</td>
                <td className="py-3 px-4">5/6 Truck</td>
                <td className="py-3 px-4 font-semibold">$797</td>
              </tr>
              <tr>
                <td className="py-3 px-4">1/3 Truck</td>
                <td className="py-3 px-4 font-semibold">$457</td>
                <td className="py-3 px-4">7/8 Truck</td>
                <td className="py-3 px-4 font-semibold">$827</td>
              </tr>
              <tr>
                <td className="py-3 px-4">3/8 Truck</td>
                <td className="py-3 px-4 font-semibold">$527</td>
                <td className="py-3 px-4 bg-emerald-50 font-semibold text-emerald-700">⭐ Full Truck</td>
                <td className="py-3 px-4 bg-emerald-50 font-bold text-emerald-700">$847</td>
              </tr>
              <tr>
                <td className="py-3 px-4">1/2 Truck</td>
                <td className="py-3 px-4 font-semibold">$587</td>
                <td className="py-3 px-4"></td>
                <td className="py-3 px-4"></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Single Item Pricing */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900">Single Item Pricing</h3>
        </div>
        <div className="p-5">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 flex justify-between">
              <span className="text-slate-600">Sofa (3 seater)</span>
              <span className="font-semibold">$177</span>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 flex justify-between">
              <span className="text-slate-600">Mattress (King)</span>
              <span className="font-semibold">$167</span>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 flex justify-between">
              <span className="text-slate-600">Mattress (T/F/Q)</span>
              <span className="font-semibold">$147</span>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 flex justify-between">
              <span className="text-slate-600">Boxspring</span>
              <span className="font-semibold">$147</span>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 flex justify-between">
              <span className="text-slate-600">Grill</span>
              <span className="font-semibold">$147</span>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 flex justify-between">
              <span className="text-slate-600">Washer/Dryer</span>
              <span className="font-semibold">$147</span>
            </div>
          </div>
        </div>
      </div>

      {/* Additional Fees */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900">Additional Fees</h3>
        </div>
        <div className="p-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-3 bg-amber-50 rounded-lg border border-amber-200 flex justify-between">
              <span className="text-amber-700">Tires (small)</span>
              <span className="font-semibold text-amber-800">$10 each</span>
            </div>
            <div className="p-3 bg-amber-50 rounded-lg border border-amber-200 flex justify-between">
              <span className="text-amber-700">Tires (large/with rim)</span>
              <span className="font-semibold text-amber-800">$30 each</span>
            </div>
            <div className="p-3 bg-amber-50 rounded-lg border border-amber-200 flex justify-between">
              <span className="text-amber-700">Freon Appliances</span>
              <span className="font-semibold text-amber-800">$15 each</span>
            </div>
            <div className="p-3 bg-amber-50 rounded-lg border border-amber-200 flex justify-between">
              <span className="text-amber-700">Propane Tanks</span>
              <span className="font-semibold text-amber-800">$10 each</span>
            </div>
          </div>
        </div>
      </div>

      {/* Discounts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-5 bg-white rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold text-blue-600 uppercase tracking-wide">Military Discount</p>
          <p className="text-3xl font-bold text-slate-900 mt-1">5% Off</p>
          <p className="text-sm text-slate-500 mt-1">Thank you for your service</p>
        </div>
        <div className="p-5 bg-white rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold text-violet-600 uppercase tracking-wide">Referral Fee</p>
          <p className="text-3xl font-bold text-slate-900 mt-1">$50</p>
          <p className="text-sm text-slate-500 mt-1">Gift card for referrals</p>
        </div>
      </div>

      {/* Labor Info */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900">Labor Information</h3>
        </div>
        <div className="p-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
              <p className="font-semibold text-slate-700">Labor Rate</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">$100/person/hr</p>
              <p className="text-sm text-slate-500 mt-1">For labor-only jobs or excessive labor</p>
            </div>
            <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
              <p className="font-semibold text-slate-700">Included Labor</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">30 min per ¼ truck</p>
              <p className="text-sm text-slate-500 mt-1">Standard labor included with load</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

