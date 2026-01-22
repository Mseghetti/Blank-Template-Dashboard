'use client';

import { Heart, CheckCircle, Gift, Star } from 'lucide-react';

export function CallScriptSection() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900">📞 Call Script & Guidelines</h2>
        <p className="text-slate-500 mt-1">Be positive, be prepared</p>
      </div>

      {/* Standard Greeting */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900">Standard Greeting</h3>
        </div>
        <div className="p-5">
          <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-200">
            <p className="text-emerald-800 italic text-lg">"Thank you for calling Two Dudes Junk Removal. How can I make your day better?"</p>
          </div>
        </div>
      </div>

      {/* The 5 W's */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900 flex items-center gap-2">
            <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-sm">Listen</span>
            The 5 W's
          </h3>
        </div>
        <div className="p-5">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
              <p className="font-semibold text-blue-700">Who</p>
              <p className="text-sm text-blue-600">Who do I have the pleasure of speaking with?</p>
            </div>
            <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
              <p className="font-semibold text-blue-700">Where</p>
              <p className="text-sm text-blue-600">Where are they located?</p>
            </div>
            <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
              <p className="font-semibold text-blue-700">What</p>
              <p className="text-sm text-blue-600">What kind of stuff do you have?</p>
            </div>
            <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
              <p className="font-semibold text-blue-700">When</p>
              <p className="text-sm text-blue-600">When were you looking to get this done?</p>
            </div>
            <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
              <p className="font-semibold text-blue-700">Why</p>
              <p className="text-sm text-blue-600">Are you cleaning out, moving out, or getting new furniture?</p>
            </div>
          </div>
        </div>
      </div>

      {/* Care */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900 flex items-center gap-2">
            <Heart className="w-4 h-4 text-pink-500" />
            <span className="bg-pink-100 text-pink-700 px-2 py-1 rounded text-sm">Care</span>
          </h3>
        </div>
        <div className="p-5">
          <div className="p-4 bg-pink-50 rounded-lg border border-pink-200">
            <p className="text-pink-800 italic">"Letting go of stuff can be hard, we're here to make it easier."</p>
          </div>
        </div>
      </div>

      {/* Reassure */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900 flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-500" />
            <span className="bg-emerald-100 text-emerald-700 px-2 py-1 rounded text-sm">Reassure</span>
          </h3>
        </div>
        <div className="p-5">
          <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-200">
            <p className="text-emerald-800 italic text-lg">"We can help you with that!"</p>
            <p className="text-sm text-emerald-600 mt-2">Check Workiz for the available appointment date and time.</p>
          </div>
        </div>
      </div>

      {/* Be Valuable */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900 flex items-center gap-2">
            <Gift className="w-4 h-4 text-violet-500" />
            <span className="bg-violet-100 text-violet-700 px-2 py-1 rounded text-sm">Be Valuable</span>
          </h3>
        </div>
        <div className="p-5">
          <div className="p-4 bg-violet-50 rounded-lg border border-violet-200">
            <p className="text-violet-800 italic">"We can come by for a free estimate, and if you're happy with the price, we can take it away right then and there. Our team will handle all of the lifting, the loading, and the disposal of anything you have. And like I said the estimate is 100% free and there is absolutely no obligation to use us. And we can be there [date] between [time] and [time] or [date] between [time] and [time]. Which one of those time slots would you prefer?"</p>
          </div>
        </div>
      </div>

      {/* 4-6PM Special Note */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900">⚠️ ONLY FOR A 4-6PM SLOT</h3>
        </div>
        <div className="p-5">
          <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
            <p className="text-amber-800 italic">"Is it okay if the team arrived a little early? Just in case the team is running ahead of schedule or they are close by. They will call before the arrival to give you heads up."</p>
          </div>
        </div>
      </div>

      {/* Gather Information */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900">Gather Important Information</h3>
        </div>
        <div className="p-5">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-sm">
            <div className="p-3 bg-slate-50 rounded border border-slate-200">• What is your First and Last name?</div>
            <div className="p-3 bg-slate-50 rounded border border-slate-200">• What is the property address?</div>
            <div className="p-3 bg-slate-50 rounded border border-slate-200">• What is the best phone number to reach you at?</div>
            <div className="p-3 bg-slate-50 rounded border border-slate-200">• What is your email address?</div>
            <div className="p-3 bg-slate-50 rounded border border-slate-200">• How did you hear about us?</div>
            <div className="p-3 bg-slate-50 rounded border border-slate-200">• If a furniture store, which one?</div>
          </div>
        </div>
      </div>

      {/* Final Confirmation */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900">Final Confirmation</h3>
        </div>
        <div className="p-5">
          <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-200">
            <p className="text-emerald-800 italic">"Alright, we are all set for [date] and [time]. You will receive a text message confirming the appointment in a minute and the crew will also call you when they are on their way, just so it's not a surprise when they show up."</p>
          </div>
        </div>
      </div>

      {/* Be Grateful */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900 flex items-center gap-2">
            <Star className="w-4 h-4 text-yellow-500" />
            <span className="bg-yellow-100 text-yellow-700 px-2 py-1 rounded text-sm">Be Grateful</span>
          </h3>
        </div>
        <div className="p-5">
          <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
            <p className="text-yellow-800 italic text-lg">"Thank you so much (name)! Have a great day!"</p>
          </div>
        </div>
      </div>
    </div>
  );
}

