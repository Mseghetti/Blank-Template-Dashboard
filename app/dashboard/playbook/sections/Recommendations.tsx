'use client';

export function RecommendationsSection() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900">📞 Recommendations</h2>
        <p className="text-slate-500 mt-1">When and how to refer customers to other companies</p>
      </div>

      {/* How To Recommend */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900">How To Recommend?</h3>
        </div>
        <div className="p-5">
          <p className="text-slate-600 mb-4">We want the company to know we are sending them work, so they do the same for us.</p>
          <ol className="list-decimal list-inside text-slate-600 space-y-2">
            <li>Grab their name, phone number, and brief description of the job</li>
            <li>Tell the customer we are unable to help them out, but we do have another company that can help them</li>
            <li>Text or call the company we are recommending with the lead's information</li>
          </ol>
        </div>
      </div>

      {/* When to Recommend */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900">When to Recommend</h3>
        </div>
        <div className="p-5">
          <ul className="list-disc list-inside text-slate-600 space-y-2">
            <li>We don't service the area for the size of job</li>
            <li>We cannot make it work at all for the customer's timeline</li>
            <li>We are too booked and it's impossible</li>
          </ul>
          <div className="mt-4 p-4 bg-amber-50 rounded-lg border border-amber-200">
            <p className="text-amber-800 font-semibold">⚠️ If it is slow: Do not recommend other companies!</p>
            <p className="text-amber-700 text-sm mt-1">We will travel far for a job if our schedule is empty.</p>
          </div>
        </div>
      </div>

      {/* Referral Companies */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <p className="font-semibold text-blue-700 mb-3">Junk Removal Referrals</p>
          <ul className="text-sm text-slate-600 space-y-2">
            <li className="p-2 bg-blue-50 rounded">• J Dog</li>
            <li className="p-2 bg-blue-50 rounded">• Higher Level Junk Removal</li>
            <li className="p-2 bg-blue-50 rounded">• Charm City</li>
            <li className="p-2 bg-blue-50 rounded">• Cusick Hauling</li>
          </ul>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <p className="font-semibold text-violet-700 mb-3">Moving or Odd Jobs</p>
          <div className="p-4 bg-violet-50 rounded-lg">
            <p className="font-semibold text-violet-800">410 - Odd Jobs</p>
            <p className="text-2xl font-mono text-violet-900 mt-1">443-518-6074</p>
            <p className="text-sm text-violet-600 mt-1">Text Ahmad</p>
          </div>
        </div>
      </div>
    </div>
  );
}

