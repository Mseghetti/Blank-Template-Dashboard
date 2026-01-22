'use client';

export function QuickReferenceSection() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900">⚡ Quick Reference</h2>
        <p className="text-slate-500 mt-1">Key numbers at a glance</p>
      </div>

      {/* Key Numbers Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-5 bg-white rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs text-emerald-600 font-semibold uppercase tracking-wide">Minimum</p>
          <p className="text-3xl font-bold text-slate-900 mt-1">$147</p>
          <p className="text-xs text-slate-500 mt-1">Starting price</p>
        </div>
        <div className="p-5 bg-white rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs text-emerald-600 font-semibold uppercase tracking-wide">Full Truck</p>
          <p className="text-3xl font-bold text-slate-900 mt-1">$847</p>
          <p className="text-xs text-slate-500 mt-1">Maximum load</p>
        </div>
        <div className="p-5 bg-white rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs text-blue-600 font-semibold uppercase tracking-wide">Military Discount</p>
          <p className="text-3xl font-bold text-slate-900 mt-1">5%</p>
          <p className="text-xs text-slate-500 mt-1">Off total</p>
        </div>
        <div className="p-5 bg-white rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs text-violet-600 font-semibold uppercase tracking-wide">Referral Fee</p>
          <p className="text-3xl font-bold text-slate-900 mt-1">$50</p>
          <p className="text-xs text-slate-500 mt-1">Gift card</p>
        </div>
      </div>

      {/* Labor Info */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900">Labor Information</h3>
        </div>
        <div className="p-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
              <p className="font-semibold text-amber-800">Labor Rate</p>
              <p className="text-2xl font-bold text-amber-900 mt-1">$100/person/hr</p>
            </div>
            <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
              <p className="font-semibold text-blue-800">Included Labor</p>
              <p className="text-2xl font-bold text-blue-900 mt-1">30 min per ¼ truck</p>
            </div>
          </div>
        </div>
      </div>

      {/* Truck Size */}
      <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl p-6 text-white shadow-lg">
        <h3 className="font-semibold text-emerald-100 text-sm uppercase tracking-wide">Truck Dimensions</h3>
        <p className="text-3xl font-bold mt-2">12 ft × 8 ft × 5 ft</p>
        <p className="text-emerald-100 mt-2">
          Our trucks are 20% bigger than most companies — same size as 8 pickup truck loads!
        </p>
      </div>
    </div>
  );
}

