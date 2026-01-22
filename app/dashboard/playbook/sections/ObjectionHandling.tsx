'use client';

export function ObjectionHandlingSection() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900">💬 Objection Handling</h2>
        <p className="text-slate-500 mt-1">Price objections and other common pushback</p>
      </div>

      {/* Pricing Objections */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900">Pricing Objections</h3>
        </div>
        <div className="p-5 space-y-4">
          {/* Objection #1 */}
          <div className="p-4 bg-red-50 rounded-lg border border-red-200">
            <p className="text-xs font-semibold text-red-600 uppercase mb-2">Objection #1: Wants pricing</p>
            <p className="text-red-800 italic">"I completely understand you'd like a price. The challenge is that every job is different. That's why we don't give numbers over the phone because they end up being way off and not helpful. The good news is the crew comes out for a free, no-obligation estimate, and you'll know the exact number before they start. What is the property address so I can get you on the schedule?"</p>
          </div>

          {/* Objection #2 */}
          <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
            <p className="text-xs font-semibold text-amber-600 uppercase mb-2">Objection #2: Wants ballpark or rough estimate</p>
            <p className="text-amber-800 italic">"I hear you. And most customers ask the same thing. The reason we don't do ballparks is they almost always end up inaccurate. The estimate is 100% free, valid for 30 days, and you're never obligated to use us. That way you'll know the exact number, not just a guess. Why don't I grab the property address and we'll get you on the schedule?"</p>
          </div>

          {/* Objection #3 */}
          <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
            <p className="text-xs font-semibold text-blue-600 uppercase mb-2">Objection #3: Customer NEEDS pricing, or else won't book</p>
            <p className="text-blue-800 italic">"I completely understand. To give you an idea about pricing, it includes all the labor, loading, and disposal. Our trucks are actually 20% bigger than most companies, which is the same size as 8 pickup truck loads, so if you can imagine, they are pretty big. Our pricing starts at $147 and if you fill the ENTIRE truck it would be $847, but you would only pay for the space you use. What's the property address so I can get you scheduled? We're starting to fill up this week, so I want to make sure you get a spot that works for you."</p>
          </div>

          {/* Customer NEEDS MORE */}
          <div className="p-4 bg-violet-50 rounded-lg border border-violet-200">
            <p className="text-xs font-semibold text-violet-600 uppercase mb-2">Customer NEEDS MORE PRICING</p>
            <p className="text-violet-800 italic">"If you're able to send photos we can try to get you a rough estimate. Let me text you first so you have my number — what's the best number to text?"</p>
            <div className="mt-3 p-3 bg-violet-100 rounded-lg">
              <p className="text-xs font-semibold text-violet-700 uppercase mb-1">Important Notes:</p>
              <ul className="text-sm text-violet-700 space-y-1">
                <li>• <strong>Text them first</strong> with your name before they send photos</li>
                <li>• If they're about to hang up without booking, offer photos as a last resort to keep them engaged</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Other Objections Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900">Other Common Objections</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="text-left py-3 px-4 font-semibold text-slate-700 w-1/4">Objection</th>
                <th className="text-left py-3 px-4 font-semibold text-slate-700 w-3/4">Response</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr className="hover:bg-slate-50">
                <td className="py-3 px-4 font-medium text-amber-700">"Need to talk with spouse"</td>
                <td className="py-3 px-4 text-slate-600 italic">"What do you think they would say?"</td>
              </tr>
              <tr className="hover:bg-slate-50">
                <td className="py-3 px-4 font-medium text-slate-700">"We don't want to waste your time"</td>
                <td className="py-3 px-4 text-slate-600 italic">"You're not wasting our time at all! Our crew is actually going to be in (area) (date requested), so they can just stop by real quick." <span className="text-xs text-slate-500 block mt-1">Make sure if price was right they would want to get rid of it right there.</span></td>
              </tr>
              <tr className="hover:bg-slate-50">
                <td className="py-3 px-4 font-medium text-blue-700">"Can I just send photos?"</td>
                <td className="py-3 px-4 text-slate-600 italic">"Even with photos it is super hard to tell, we don't want to mislead with a price that's why we have our trained crew come out to give you that information."</td>
              </tr>
              <tr className="hover:bg-slate-50">
                <td className="py-3 px-4 font-medium text-violet-700">"I'm just shopping around"</td>
                <td className="py-3 px-4 text-slate-600 italic">"Just so I can point you in the right direction, is it mainly about price, or are you comparing the actual service differences too?"</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Service Differences */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900">Service Differences (Pick 1 or 2)</h3>
        </div>
        <div className="p-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200 text-sm text-emerald-700">
              • Over 200 5 Star Reviews
            </div>
            <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200 text-sm text-emerald-700">
              • We have some of the best employees – we have a very rigorous process to become a team member
            </div>
            <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200 text-sm text-emerald-700">
              • We constantly train them to make sure they provide the best service possible
            </div>
            <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200 text-sm text-emerald-700">
              • We have a 'No Trace Left Behind' policy – boot covers, treat your home like theirs, sweep up after
            </div>
            <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200 text-sm text-emerald-700">
              • We donate your items when possible – we don't leave it on the side of the road
            </div>
            <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200 text-sm text-emerald-700">
              • We are a locally owned company, we're not a huge franchise
            </div>
          </div>
        </div>
      </div>

      {/* How To Give Pricing Over Phone */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900">How To Give Pricing Over The Phone</h3>
        </div>
        <div className="p-5">
          <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
            <p className="text-blue-800 italic">"Our team is fully trained and fully insured, so you'll be in good hands. We handle everything from start to finish. From the photo you gave me, it looks like it's going to be between $xxx and $xxx for the full removal. When is a good time for us to come out?"</p>
          </div>
        </div>
      </div>
    </div>
  );
}

