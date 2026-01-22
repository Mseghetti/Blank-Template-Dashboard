'use client';

import { ExternalLink } from 'lucide-react';

export function FollowUpSection() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900">⭐ Follow-Up Scripts</h2>
        <p className="text-slate-500 mt-1">Post-job call script and review requests</p>
      </div>

      {/* Follow-up Steps */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900">Post-Job Follow-Up Call</h3>
        </div>
        <div className="p-5">
          <ol className="space-y-4">
            <li className="flex gap-4">
              <span className="flex-shrink-0 w-8 h-8 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center font-bold">1</span>
              <div>
                <p className="font-semibold text-slate-900">Thank & Reintroduce</p>
                <p className="text-slate-600 italic mt-1">"Hi [Customer Name], this is [Your Name] from Two Dudes Junk Removal. I just wanted to thank you again for choosing us yesterday. Do you have a minute?"</p>
              </div>
            </li>
            <li className="flex gap-4">
              <span className="flex-shrink-0 w-8 h-8 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center font-bold">2</span>
              <div>
                <p className="font-semibold text-slate-900">Quality Check</p>
                <ul className="text-slate-600 space-y-1 mt-1">
                  <li className="italic">"How did everything go with the crew?"</li>
                  <li className="italic">"Was there anything we could've done better?"</li>
                </ul>
              </div>
            </li>
            <li className="flex gap-4">
              <span className="flex-shrink-0 w-8 h-8 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center font-bold">3</span>
              <div>
                <p className="font-semibold text-slate-900">Review & Social Proof</p>
                <p className="text-slate-600 italic mt-1">"I'm so glad you were happy with our service. Can I text you the link right now to leave us a review on Google?"</p>
                <a 
                  href="https://g.page/r/CTScW-Orp_5IEAE/review" 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="inline-flex items-center gap-1 text-emerald-600 hover:text-emerald-800 text-sm mt-2 font-medium"
                >
                  <ExternalLink className="w-3 h-3" />
                  Google Review Link
                </a>
              </div>
            </li>
            <li className="flex gap-4">
              <span className="flex-shrink-0 w-8 h-8 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center font-bold">4</span>
              <div>
                <p className="font-semibold text-slate-900">Soft Referral Ask</p>
                <p className="text-slate-600 italic mt-1">"We are currently offering a $30 coupon, you can either use it for your next service, or send it to a friend. What's a good email to send it to?"</p>
                <a 
                  href="https://www.canva.com/design/DAGyILwuyYc/Y71hBB0_oeSF_sLbJZ_YPQ/view?utm_content=DAGyILwuyYc&utm_campaign=designshare&utm_medium=link2&utm_source=uniquelinks&utlId=hc4c1fa6d6f" 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="inline-flex items-center gap-1 text-emerald-600 hover:text-emerald-800 text-sm mt-2 font-medium"
                >
                  <ExternalLink className="w-3 h-3" />
                  Coupon Link
                </a>
              </div>
            </li>
            <li className="flex gap-4">
              <span className="flex-shrink-0 w-8 h-8 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center font-bold">5</span>
              <div>
                <p className="font-semibold text-slate-900">Close on Gratitude</p>
                <p className="text-slate-600 italic mt-1">"Thanks again for your business — we really appreciate it. Have a great (weekend) or (week)!"</p>
              </div>
            </li>
          </ol>
        </div>
      </div>

      {/* Voicemail Script */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900">Voicemail Script</h3>
        </div>
        <div className="p-5">
          <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
            <p className="text-slate-700 italic">"Hi, this is Hazel with Two Dudes Junk Removal. I just wanted to follow up after yesterday's service to make sure everything went smoothly. If you'd like to share any feedback, give us a quick call back — and if not, no worries at all. Thanks again for choosing us."</p>
          </div>
        </div>
      </div>

      {/* Estimate Follow-Up Section */}
      <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-6 text-white shadow-lg">
        <h3 className="font-bold text-xl">📋 Estimate Follow-Ups</h3>
        <p className="text-purple-100 mt-1">When the crew gave an on-site estimate but the client wasn't ready</p>
      </div>

      {/* Estimate Follow-Up Cadence */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900">Estimate Follow-Up Schedule</h3>
          <p className="text-sm text-slate-500 mt-1">For on-site estimates that didn't convert</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="text-left py-3 px-4 font-semibold text-slate-700">Timing</th>
                <th className="text-left py-3 px-4 font-semibold text-slate-700">Method</th>
                <th className="text-left py-3 px-4 font-semibold text-slate-700">Focus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr className="bg-purple-50">
                <td className="py-3 px-4 font-medium">Same Day (Evening)</td>
                <td className="py-3 px-4">Text</td>
                <td className="py-3 px-4 text-slate-600">"Thanks for having us out, here's your quote recap"</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-medium">Next Day</td>
                <td className="py-3 px-4">Call</td>
                <td className="py-3 px-4 text-slate-600">"Checking in after the estimate"</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-medium">3 Days</td>
                <td className="py-3 px-4">Text + Call</td>
                <td className="py-3 px-4 text-slate-600">"Any questions about the estimate?"</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-medium">7 Days</td>
                <td className="py-3 px-4">Call</td>
                <td className="py-3 px-4 text-slate-600">"Ready to schedule your removal?"</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-medium">14 Days</td>
                <td className="py-3 px-4">Text</td>
                <td className="py-3 px-4 text-slate-600">"Your estimate is still valid, ready when you are"</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-medium">30 Days</td>
                <td className="py-3 px-4">Final Call</td>
                <td className="py-3 px-4 text-slate-600">"One last check-in before closing out"</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Estimate Follow-Up Call Script */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900">Estimate Follow-Up Call Script</h3>
        </div>
        <div className="p-5">
          <ol className="space-y-4">
            <li className="flex gap-4">
              <span className="flex-shrink-0 w-8 h-8 bg-purple-100 text-purple-700 rounded-full flex items-center justify-center font-bold">1</span>
              <div>
                <p className="font-semibold text-slate-900">Warm Opening</p>
                <p className="text-slate-600 italic mt-1">"Hi [Name], this is [Your Name] from Two Dudes Junk Removal. Our crew stopped by [yesterday/last week] to give you an estimate. Do you have a quick minute?"</p>
              </div>
            </li>
            <li className="flex gap-4">
              <span className="flex-shrink-0 w-8 h-8 bg-purple-100 text-purple-700 rounded-full flex items-center justify-center font-bold">2</span>
              <div>
                <p className="font-semibold text-slate-900">Recap the Estimate</p>
                <p className="text-slate-600 italic mt-1">"Just wanted to follow up—the crew quoted you around $[AMOUNT] for [ITEMS]. That estimate is still valid if you're ready to move forward."</p>
              </div>
            </li>
            <li className="flex gap-4">
              <span className="flex-shrink-0 w-8 h-8 bg-purple-100 text-purple-700 rounded-full flex items-center justify-center font-bold">3</span>
              <div>
                <p className="font-semibold text-slate-900">Ask About Timing</p>
                <p className="text-slate-600 italic mt-1">"Is there a better time that works for you? We have availability [mention upcoming openings]."</p>
              </div>
            </li>
            <li className="flex gap-4">
              <span className="flex-shrink-0 w-8 h-8 bg-purple-100 text-purple-700 rounded-full flex items-center justify-center font-bold">4</span>
              <div>
                <p className="font-semibold text-slate-900">Address Hesitation</p>
                <p className="text-slate-600 mt-1">If they're still not ready:</p>
                <ul className="text-slate-600 space-y-1 mt-2 ml-4 list-disc">
                  <li className="italic">"No problem at all! Would you like me to check back in a week or two?"</li>
                  <li className="italic">"Is there anything holding you back that I can help with?"</li>
                </ul>
              </div>
            </li>
            <li className="flex gap-4">
              <span className="flex-shrink-0 w-8 h-8 bg-purple-100 text-purple-700 rounded-full flex items-center justify-center font-bold">5</span>
              <div>
                <p className="font-semibold text-slate-900">Close with Value</p>
                <p className="text-slate-600 italic mt-1">"Sounds good! Just so you know, we do same-day and next-day pickups, so whenever you're ready, just give us a call. Thanks, [Name]!"</p>
              </div>
            </li>
          </ol>
        </div>
      </div>

      {/* Estimate Follow-Up Text Templates */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900">Estimate Follow-Up Texts</h3>
        </div>
        <div className="p-5 space-y-3">
          <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
            <p className="text-xs font-semibold text-purple-600 uppercase mb-2">Same Day Text</p>
            <p className="text-purple-800">"Hi [NAME]! Thanks for having Two Dudes out today. Your estimate: $[AMOUNT] for [ITEMS]. Ready when you are—just reply or call to schedule! 🚛"</p>
          </div>
          <div className="p-4 bg-indigo-50 rounded-lg border border-indigo-200">
            <p className="text-xs font-semibold text-indigo-600 uppercase mb-2">3-Day Follow-Up</p>
            <p className="text-indigo-800">"Hi [NAME], this is Two Dudes! Just checking in on your estimate from [DAY]. Any questions? We have openings this week if you're ready to clear that stuff out! 📞"</p>
          </div>
          <div className="p-4 bg-pink-50 rounded-lg border border-pink-200">
            <p className="text-xs font-semibold text-pink-600 uppercase mb-2">14-Day Reminder</p>
            <p className="text-pink-800">"Hi [NAME]! Your Two Dudes estimate is still valid. When you're ready to get those items out, we're here—same-day availability most days. Just text back! 👍"</p>
          </div>
          <div className="p-4 bg-slate-100 rounded-lg border border-slate-300">
            <p className="text-xs font-semibold text-slate-600 uppercase mb-2">30-Day Final Text</p>
            <p className="text-slate-700">"Hi [NAME], Two Dudes here—last check-in on your estimate! If timing isn't right, no worries. Keep our number saved for when you need us. Thanks! 🙏"</p>
          </div>
        </div>
      </div>

      {/* Lead Follow-Up Cadence */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900">Lead Follow-Up Cadence</h3>
          <p className="text-sm text-slate-500 mt-1">For leads that didn't book</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="text-left py-3 px-4 font-semibold text-slate-700">Timing</th>
                <th className="text-left py-3 px-4 font-semibold text-slate-700">Method</th>
                <th className="text-left py-3 px-4 font-semibold text-slate-700">Focus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="py-3 px-4 font-medium">Next Morning</td>
                <td className="py-3 px-4">Call + Voicemail</td>
                <td className="py-3 px-4 text-slate-600">"I have availability options for you before the schedule fills."</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-medium">Next Afternoon</td>
                <td className="py-3 px-4">Call + Text</td>
                <td className="py-3 px-4 text-slate-600">"Checking if you had any questions"</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-medium">48 Hours</td>
                <td className="py-3 px-4">Call + Text</td>
                <td className="py-3 px-4 text-slate-600">"We're finishing routes for the week — do you want me to plug this in or leave it flexible?"</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-medium">7 Days</td>
                <td className="py-3 px-4">Call + Text</td>
                <td className="py-3 px-4 text-slate-600">"We're doing a special offer now for $35 off your pickup! Let's get you on the schedule!"</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Text Follow-Up Template */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900">Text Follow-Up Templates</h3>
        </div>
        <div className="p-5 space-y-3">
          <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
            <p className="text-xs font-semibold text-blue-600 uppercase mb-2">Post-Job Text</p>
            <p className="text-blue-800">"Hi [NAME]! This is Two Dudes Junk Removal. Just checking in—did everything go well with your pickup? If you have a sec, we'd love a Google review: [LINK]. Thanks for choosing us! 🚛"</p>
          </div>
          <div className="p-4 bg-violet-50 rounded-lg border border-violet-200">
            <p className="text-xs font-semibold text-violet-600 uppercase mb-2">Lead Follow-Up Text</p>
            <p className="text-violet-800">"Hi [NAME], this is [YOUR NAME] from Two Dudes! Following up on your junk removal inquiry. Still need help? We have same-day availability. Reply or call [NUMBER] 🚛"</p>
          </div>
          <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
            <p className="text-xs font-semibold text-amber-600 uppercase mb-2">7-Day Final Text</p>
            <p className="text-amber-800">"Hi [NAME], this is Two Dudes Junk Removal—one last check-in! If you still need junk removal, we're here to help. If the timing isn't right, no worries—just keep us in mind! [NUMBER]"</p>
          </div>
        </div>
      </div>
    </div>
  );
}

