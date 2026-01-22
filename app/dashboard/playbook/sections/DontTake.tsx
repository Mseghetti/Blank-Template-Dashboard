'use client';

const PROHIBITED_ITEMS = [
  'Dirt', 'Railroad ties', 'Hazardous waste', 'Biohazardous waste',
  'Chemicals', 'Paint', 'Gas or oil', 'Items with bed bugs',
  'Ammunition', 'Dead animals', 'Engine blocks (over 2\')', 'Explosives',
  'Hot ashes', 'Infectious waste', 'Pathological waste', 'Radioactive waste',
  'Radiological waste', 'Septage waste', 'Surgical/hospital waste'
];

export function DontTakeSection() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900">🚫 What We Don't Take</h2>
        <p className="text-slate-500 mt-1">Prohibited items for safety reasons</p>
      </div>

      {/* Items Grid */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900">Prohibited Items</h3>
        </div>
        <div className="p-5">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {PROHIBITED_ITEMS.map((item, i) => (
              <div key={i} className="p-3 bg-red-50 rounded-lg border border-red-200 text-sm text-red-700 text-center font-medium">
                {item}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* How to Respond */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900">How to Respond</h3>
        </div>
        <div className="p-5">
          <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
            <p className="text-slate-700 italic">
              "Unfortunately, we can't take [ITEM] for safety reasons. For something like that, you'd want to contact your county's household hazardous waste program / a specialty disposal service."
            </p>
          </div>
        </div>
      </div>

      {/* Alternative Resources */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900">Point Customers To</h3>
        </div>
        <div className="p-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
              <p className="font-semibold text-blue-800">Hazardous Waste</p>
              <p className="text-sm text-blue-700 mt-1">County's household hazardous waste program</p>
            </div>
            <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
              <p className="font-semibold text-blue-800">Paint</p>
              <p className="text-sm text-blue-700 mt-1">Many hardware stores have paint recycling</p>
            </div>
            <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
              <p className="font-semibold text-blue-800">Medical Waste</p>
              <p className="text-sm text-blue-700 mt-1">Doctor's office or local pharmacy</p>
            </div>
            <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
              <p className="font-semibold text-blue-800">Bed Bugs</p>
              <p className="text-sm text-blue-700 mt-1">Pest control company first, then we can help</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

