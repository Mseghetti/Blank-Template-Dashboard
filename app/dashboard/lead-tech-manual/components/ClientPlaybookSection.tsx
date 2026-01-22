'use client';

import { useState } from 'react';
import { 
  Phone, Users, Heart, Search, Calculator, DollarSign, 
  MessageSquare, ClipboardCheck, CreditCard, CheckCircle,
  ChevronDown, ChevronRight, Copy, Check, AlertCircle, Lightbulb
} from 'lucide-react';

const PLAYBOOK_STEPS = [
  { id: 1, title: 'Courtesy Call', icon: Phone },
  { id: 2, title: 'Greet the Client', icon: Users },
  { id: 3, title: 'Build Rapport', icon: Heart },
  { id: 4, title: 'The Walkthrough', icon: Search },
  { id: 5, title: 'Generate Quote', icon: Calculator },
  { id: 6, title: 'Deliver Quote', icon: DollarSign },
  { id: 7, title: 'Handle Objections', icon: MessageSquare },
  { id: 8, title: 'Final Walkthrough', icon: ClipboardCheck },
  { id: 9, title: 'Payment & Review', icon: CreditCard },
];

const RAPPORT_TOPICS = [
  'Car in driveway', 'House / landscaping', 'Dog / kids toys',
  'Sports team sticker/flag/sign', 'Clothes', 'Weekend plans',
  'Interior design (pictures, decorations)', 'Weather'
];

const WHY_EXAMPLES = [
  { type: 'Time', example: '"I don\'t have the time to deal with this."' },
  { type: 'Space', example: '"We\'re moving and need the space cleared."' },
  { type: 'Effort', example: '"I don\'t have the strength to move these heavy items."' },
];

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
      <button
        onClick={handleCopy}
        className="absolute top-3 right-3 p-1.5 rounded bg-slate-700 hover:bg-slate-600 transition-colors"
      >
        {copied ? (
          <Check className="w-4 h-4 text-emerald-400" />
        ) : (
          <Copy className="w-4 h-4 text-slate-400" />
        )}
      </button>
    </div>
  );
}

export function ClientPlaybookSection() {
  const [expandedStep, setExpandedStep] = useState<number | null>(1);

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
      <h2 className="text-2xl font-bold text-slate-900 mb-2">The Client Experience Playbook</h2>
      <p className="text-slate-600 mb-6">Follow these 9 steps on every job for consistent 5-star experiences.</p>

      {/* Step Progress */}
      <div className="flex items-center gap-1 mb-6 overflow-x-auto pb-2 -mx-2 px-2">
        {PLAYBOOK_STEPS.map((step) => {
          const Icon = step.icon;
          const isExpanded = expandedStep === step.id;
          return (
            <button
              key={step.id}
              onClick={() => setExpandedStep(isExpanded ? null : step.id)}
              className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isExpanded
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="hidden sm:inline">{step.title}</span>
              <span className="sm:hidden">{step.id}</span>
            </button>
          );
        })}
      </div>

      {/* Step Content */}
      <div className="space-y-4">
        {/* Step 1: Courtesy Call */}
        {expandedStep === 1 && (
          <div className="border border-emerald-200 rounded-xl p-5 bg-emerald-50/50">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Step 1: The Courtesy Call</h3>
            
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
              <p className="text-slate-700">
                The Courtesy Call is the start of the experience. This is your best opportunity to make a lasting first impression. 
                <strong className="text-blue-700"> The main objective is to get them EXCITED.</strong>
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-4 mb-4">
              <div className="bg-white rounded-lg p-4 border border-slate-200">
                <h4 className="font-semibold text-slate-800 mb-2">Timing</h4>
                <p className="text-slate-600">15–30 minutes before arrival</p>
              </div>
              <div className="bg-white rounded-lg p-4 border border-slate-200">
                <h4 className="font-semibold text-slate-800 mb-2">Your Mindset</h4>
                <ul className="text-sm text-slate-600 space-y-1">
                  <li>• Be positive, upbeat, and energetic</li>
                  <li>• Turn ON your customer service voice</li>
                  <li>• SMILE through the phone</li>
                  <li>• Do not sound like a robot</li>
                </ul>
              </div>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4">
              <p className="text-sm text-amber-800">
                <AlertCircle className="w-4 h-4 inline mr-1" />
                <strong>Important:</strong> If you're ahead of schedule, <strong>offer</strong> to come early. Do not <strong>tell</strong> them you're coming early.
              </p>
            </div>

            <h4 className="font-semibold text-slate-800 mb-3">Courtesy Call Script</h4>
            <div className="space-y-3">
              <ScriptBlock label="Intro">Hey, this is [YOUR NAME] with Two Dudes Junk Removal. How are you?!</ScriptBlock>
              <ScriptBlock label="ETA">Great! We're on the way and we'll be there in ___ to ___ minutes if that works for you.</ScriptBlock>
              <ScriptBlock label="Parking">Is there anywhere in particular we should park when we get there?</ScriptBlock>
              <ScriptBlock label="FMJ Opportunity">Perfect! I just want to let you know we're fully licensed and insured to go anywhere in your home—so if you have anything in the basement, shed, garage, or yard, we'd be happy to take a look at that also.</ScriptBlock>
              <ScriptBlock label="Repeat Client Check">Have you ever used our service before?</ScriptBlock>
              <ScriptBlock label="WOW Factor (for new clients)">Alright! Well, we're gonna stop and get some gas—would you like us to grab you a coffee, drink, or water? We'll see you in about ___ to ___ minutes. [YOUR NAME] and I really look forward to helping you.</ScriptBlock>
            </div>
          </div>
        )}

        {/* Step 2: Greet the Client */}
        {expandedStep === 2 && (
          <div className="border border-emerald-200 rounded-xl p-5 bg-emerald-50/50">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Step 2: Greet the Client</h3>
            
            <div className="space-y-4">
              <div className="bg-white rounded-lg p-4 border border-slate-200">
                <h4 className="font-semibold text-slate-800 mb-2">The Approach</h4>
                <ul className="text-slate-600 space-y-2">
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-500 mt-1" />
                    <span><strong>Neighbors knock, strangers ring the doorbell</strong> — Knock.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-500 mt-1" />
                    <span>Take <strong>three steps back</strong> or <strong>two steps down</strong></span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-500 mt-1" />
                    <span>Shake their hand (use hand sanitizer first) and look them in the eye</span>
                  </li>
                </ul>
              </div>

              <ScriptBlock label="Your Intro">Good afternoon, I'm [YOUR NAME] and this is my partner, [PARTNER'S NAME].</ScriptBlock>

              <div className="bg-white rounded-lg p-4 border border-slate-200">
                <h4 className="font-semibold text-slate-800 mb-2">Respect Their Space</h4>
                <ul className="text-slate-600 space-y-2 text-sm">
                  <li>• If going inside, always offer boot covers</li>
                  <li>• If junk is outside, meet them in the yard, garage, or designated area</li>
                  <li>• Don't walk through the house unless necessary</li>
                </ul>
              </div>

              <ScriptBlock label="Boot Covers">Would you like us to put on some boot covers?</ScriptBlock>

              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                <p className="text-sm text-amber-800">
                  <Lightbulb className="w-4 h-4 inline mr-1" />
                  <strong>Pro Tip:</strong> Pet the dog!
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Build Rapport */}
        {expandedStep === 3 && (
          <div className="border border-emerald-200 rounded-xl p-5 bg-emerald-50/50">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Step 3: Build Relational Rapport</h3>
            
            <p className="text-slate-600 mb-4">
              Getting to know the client builds mutual trust, respect, and connection. 
              <strong className="text-emerald-700"> Find something in common.</strong>
            </p>

            <div className="bg-white rounded-lg p-4 border border-slate-200 mb-4">
              <h4 className="font-semibold text-slate-800 mb-3">Things to Ask About or Comment On</h4>
              <div className="flex flex-wrap gap-2">
                {RAPPORT_TOPICS.map((topic) => (
                  <span key={topic} className="px-3 py-1.5 bg-slate-100 rounded-full text-sm text-slate-700">
                    {topic}
                  </span>
                ))}
              </div>
            </div>

            <div className="bg-emerald-100 border border-emerald-200 rounded-lg p-4">
              <p className="text-slate-700">
                <strong>Goal:</strong> Get them talking about themselves. This should be a natural 2–5 minute conversation 
                ending as they lead you to the junk.
              </p>
            </div>
          </div>
        )}

        {/* Step 4: The Walkthrough */}
        {expandedStep === 4 && (
          <div className="border border-emerald-200 rounded-xl p-5 bg-emerald-50/50">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Step 4: The Walkthrough</h3>
            
            <div className="space-y-4">
              <div className="bg-white rounded-lg p-4 border border-slate-200">
                <h4 className="font-semibold text-slate-800 mb-2">Identify All Items</h4>
                <ul className="text-slate-600 space-y-2 text-sm">
                  <li>• Be clear on what's being removed</li>
                  <li>• If the client is vague, ask for clarification</li>
                  <li>• Example: If they say "couch," confirm—just the couch, or side tables and lamps too?</li>
                </ul>
              </div>

              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <p className="text-sm text-red-800">
                  <AlertCircle className="w-4 h-4 inline mr-1" />
                  <strong>Non-Negotiable:</strong> The last thing we want is miscommunication where a client says we were supposed to take items we didn't discuss.
                </p>
              </div>

              <div className="bg-white rounded-lg p-4 border border-slate-200">
                <h4 className="font-semibold text-slate-800 mb-2">Physically Assess</h4>
                <ul className="text-slate-600 space-y-2 text-sm">
                  <li>• Move items to assess weight and size</li>
                  <li>• Open boxes or check hidden areas</li>
                  <li>• For construction debris, inspect for concrete, bricks, or large wood pieces</li>
                  <li>• <strong>Use this as an upsell opportunity!</strong></li>
                </ul>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-semibold text-blue-800 mb-3">Find Their WHY</h4>
                <p className="text-slate-600 text-sm mb-3">Every client has a core reason for wanting junk removed:</p>
                <div className="space-y-2">
                  {WHY_EXAMPLES.map((item) => (
                    <div key={item.type} className="flex items-center gap-3 bg-white rounded-lg p-2">
                      <span className="font-semibold text-blue-700 w-16">{item.type}</span>
                      <span className="text-slate-600 text-sm italic">{item.example}</span>
                    </div>
                  ))}
                </div>
                <p className="text-sm text-blue-800 mt-3 font-medium">
                  This WHY is CRUCIAL—it will be used throughout the sale to emphasize value!
                </p>
              </div>

              <div className="bg-white rounded-lg p-4 border border-slate-200">
                <h4 className="font-semibold text-slate-800 mb-2">Questions to Ask</h4>
                <div className="space-y-2">
                  <ScriptBlock>How long have you been trying to get rid of this stuff?</ScriptBlock>
                  <ScriptBlock>What are your plans once all this is gone?</ScriptBlock>
                  <ScriptBlock>What kind of project are you working on?</ScriptBlock>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Steps 5-9 abbreviated for space - key content */}
        {expandedStep === 5 && (
          <div className="border border-emerald-200 rounded-xl p-5 bg-emerald-50/50">
            <h3 className="text-lg font-semibold text-slate-900 mb-2">Step 5: Generate the Quote</h3>
            <p className="text-slate-600 mb-4">See the full <strong>Sales & Quoting</strong> section below for detailed pricing guidelines.</p>
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
              <p className="text-slate-700">
                <strong>Golden Rule:</strong> It's better to overestimate slightly and come down than to underestimate and not be able to go up.
              </p>
            </div>
          </div>
        )}

        {expandedStep === 6 && (
          <div className="border border-emerald-200 rounded-xl p-5 bg-emerald-50/50">
            <h3 className="text-lg font-semibold text-slate-900 mb-2">Step 6: Deliver the Quote</h3>
            <p className="text-slate-600 mb-4">See the full <strong>Sales & Quoting</strong> section below for delivery scripts.</p>
          </div>
        )}

        {expandedStep === 7 && (
          <div className="border border-emerald-200 rounded-xl p-5 bg-emerald-50/50">
            <h3 className="text-lg font-semibold text-slate-900 mb-2">Step 7: Handle Objections</h3>
            <p className="text-slate-600 mb-4">See the full <strong>Objections</strong> section below for scripts.</p>
          </div>
        )}

        {expandedStep === 8 && (
          <div className="border border-emerald-200 rounded-xl p-5 bg-emerald-50/50">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Step 8: Final Walkthrough</h3>
            
            <div className="space-y-4">
              <p className="text-slate-600">Once finished, ask the client to check the area and confirm everything looks good. This reduces callbacks.</p>
              
              <div className="bg-white rounded-lg p-4 border border-slate-200">
                <h4 className="font-semibold text-slate-800 mb-2">Sweep & Offer to Vacuum</h4>
                <ul className="text-slate-600 space-y-2 text-sm">
                  <li>• One partner sweeps while the other does the walkthrough</li>
                  <li>• If carpeted, ask if they have a vacuum you can use (this gets great tips!)</li>
                  <li>• Show them the little things you did</li>
                </ul>
              </div>

              <ScriptBlock>I made sure to put this back right here—did you need it somewhere else?</ScriptBlock>

              <div className="bg-emerald-100 border border-emerald-200 rounded-lg p-4">
                <h4 className="font-semibold text-emerald-800 mb-2">FMJ (Find More Junk)</h4>
                <div className="space-y-2">
                  <ScriptBlock>Is there anything else we can do for you?</ScriptBlock>
                  <ScriptBlock>Now that you have 2 strong dudes here, what else can we do for you?</ScriptBlock>
                </div>
              </div>
            </div>
          </div>
        )}

        {expandedStep === 9 && (
          <div className="border border-emerald-200 rounded-xl p-5 bg-emerald-50/50">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Step 9: Payment & Review</h3>
            
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
              <p className="text-sm text-blue-800">
                <strong>Remind them of their "value key" while they are paying!</strong>
              </p>
            </div>

            <div className="space-y-4">
              <div className="bg-white rounded-lg p-4 border border-slate-200">
                <h4 className="font-semibold text-slate-800 mb-3">Payment Process</h4>
                <ol className="text-slate-600 space-y-2 text-sm list-decimal list-inside">
                  <li>Grab the Clover machine from the truck</li>
                  <li>Get 3 business cards + 1 fridge magnet from toolbox</li>
                  <li>Enter your employee code</li>
                  <li>Enter the agreed amount</li>
                  <li>Say: "Before you put in your card, it will give you a tip option. You can press skip at the bottom if you'd like."</li>
                  <li>If they tip, be grateful!</li>
                  <li>Have them sign if prompted</li>
                  <li>Offer print, text, or email receipt</li>
                  <li>Give them business cards and magnet</li>
                </ol>
              </div>

              <ScriptBlock label="Value Reminder">Isn't it nice to have all this stuff gone? This room is so clean now!</ScriptBlock>

              <div className="bg-emerald-100 border border-emerald-200 rounded-lg p-4">
                <h4 className="font-semibold text-emerald-800 mb-2">Asking for the Review</h4>
                <ScriptBlock>Do you have your phone on you? If you take a picture of us here and put it in the review, we get a bonus. It would really help us out. We have this card—if you put it under your phone, it'll take you right to the review page.</ScriptBlock>
              </div>

              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <p className="text-sm text-red-800">
                  <AlertCircle className="w-4 h-4 inline mr-1" />
                  <strong>Warning:</strong> If the client seems unhappy in the slightest, DO NOT request a review.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

