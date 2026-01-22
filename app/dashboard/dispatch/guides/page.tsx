'use client';

import { useState } from 'react';
import {
  FileText,
  Receipt,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  Lightbulb,
  Clock,
  Camera,
  Building2,
  MessageSquare,
  Mail,
} from 'lucide-react';

export default function GuidesPage() {
  const [expandedSection, setExpandedSection] = useState<string | null>('estimates');

  const toggleSection = (section: string) => {
    setExpandedSection(expandedSection === section ? null : section);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dispatcher Guides</h1>
        <p className="text-slate-500">Step-by-step procedures for estimates and invoices</p>
      </div>

      {/* Estimates Section */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <button
          onClick={() => toggleSection('estimates')}
          className="w-full px-6 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors"
        >
          <div className="flex items-center gap-4">
            <div className="p-2.5 rounded-lg bg-blue-500">
              <FileText className="w-5 h-5 text-white" />
            </div>
            <div className="text-left">
              <h2 className="font-semibold text-slate-900">Estimates</h2>
              <p className="text-sm text-slate-500">When and how to create estimates</p>
            </div>
          </div>
          {expandedSection === 'estimates' ? (
            <ChevronDown className="w-5 h-5 text-slate-400" />
          ) : (
            <ChevronRight className="w-5 h-5 text-slate-400" />
          )}
        </button>

        {expandedSection === 'estimates' && (
          <div className="border-t border-slate-100 p-6 space-y-6">
            {/* When to Send */}
            <div>
              <h3 className="text-lg font-semibold text-slate-800 mb-3">When To Send Estimate</h3>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-slate-700">
                  Truck team went in person to provide an estimate and the <strong>customer wants an estimate</strong>.
                </p>
              </div>
            </div>

            {/* Required Line Item #1 */}
            <div>
              <h3 className="text-lg font-semibold text-slate-800 mb-3">
                Required Line Item #1 — "Base Load Estimate"
              </h3>
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                  <tbody>
                    <tr className="border-b border-slate-100">
                      <td className="px-4 py-3 font-medium text-slate-600 bg-slate-50 w-32">Title</td>
                      <td className="px-4 py-3 text-slate-800">
                        <code className="bg-slate-100 px-2 py-1 rounded">
                          {'{Load Size Estimate}'} + {'{Additional labor}'}
                        </code>
                      </td>
                    </tr>
                    <tr className="border-b border-slate-100">
                      <td className="px-4 py-3 font-medium text-slate-600 bg-slate-50">Price</td>
                      <td className="px-4 py-3 text-slate-800">Use Workiz price list.</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-medium text-slate-600 bg-slate-50 align-top">Description</td>
                      <td className="px-4 py-3 text-slate-800">
                        <ul className="list-disc list-inside space-y-1">
                          <li>2 person licensed & insured crew</li>
                          <li>Sorting, lifting, loading</li>
                          <li>Responsible disposal</li>
                          <li>All dump fees</li>
                          <li>Walk-through and cleanup</li>
                        </ul>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Scope of Work */}
            <div>
              <h3 className="text-lg font-semibold text-slate-800 mb-3">Scope of Work</h3>
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                <div className="flex gap-3">
                  <Lightbulb className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-slate-700 mb-2">
                      Generate a scope of work description using <strong>ChatGPT</strong> and all the information given about the job.
                    </p>
                    <p className="text-sm text-slate-600 mb-2">Use this prompt:</p>
                    <div className="bg-white border border-amber-300 rounded px-3 py-2 text-sm font-mono text-slate-700">
                      "Give me a concise scope of work description for this estimate. Here are all the details…"
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Optional Line Item #2 */}
            <div>
              <h3 className="text-lg font-semibold text-slate-800 mb-3">
                Optional Line Item #2 — "Additional Load / Extra Labor"
              </h3>
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                  <tbody>
                    <tr className="border-b border-slate-100">
                      <td className="px-4 py-3 font-medium text-slate-600 bg-slate-50 w-32">Title</td>
                      <td className="px-4 py-3 text-slate-800">Additional Volume or Labor (If Needed)</td>
                    </tr>
                    <tr className="border-b border-slate-100">
                      <td className="px-4 py-3 font-medium text-slate-600 bg-slate-50">Price</td>
                      <td className="px-4 py-3 text-slate-800">
                        <code className="bg-slate-100 px-2 py-1 rounded">
                          High end of estimate − Low end of estimate
                        </code>
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-medium text-slate-600 bg-slate-50 align-top">Description</td>
                      <td className="px-4 py-3 text-slate-800">
                        <ul className="list-disc list-inside space-y-1">
                          <li>Only charged if the job exceeds the base estimate.</li>
                          <li>Will confirm onsite before adding any additional charges.</li>
                          <li>No surprise billing.</li>
                        </ul>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mandatory Notes */}
            <div>
              <h3 className="text-lg font-semibold text-slate-800 mb-3">Mandatory Notes to Add to Every Estimate</h3>
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex gap-3">
                  <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-red-800 mb-3">Add these notes to EVERY estimate:</p>
                    <ul className="space-y-2 text-slate-700">
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
                        All estimates are volume-based. Final pricing depends on the actual amount of space used in the truck.
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
                        We are fully licensed & insured.
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
                        Payment is due at job completion.
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            {/* Other */}
            <div>
              <h3 className="text-lg font-semibold text-slate-800 mb-3">Other</h3>
              <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                <p className="text-slate-700">
                  If any discounts are added — <strong>add into discount section</strong> (not as separate line items).
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Invoices Section */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <button
          onClick={() => toggleSection('invoices')}
          className="w-full px-6 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors"
        >
          <div className="flex items-center gap-4">
            <div className="p-2.5 rounded-lg bg-emerald-500">
              <Receipt className="w-5 h-5 text-white" />
            </div>
            <div className="text-left">
              <h2 className="font-semibold text-slate-900">Invoices</h2>
              <p className="text-sm text-slate-500">When and how to send invoices</p>
            </div>
          </div>
          {expandedSection === 'invoices' ? (
            <ChevronDown className="w-5 h-5 text-slate-400" />
          ) : (
            <ChevronRight className="w-5 h-5 text-slate-400" />
          )}
        </button>

        {expandedSection === 'invoices' && (
          <div className="border-t border-slate-100 p-6 space-y-6">
            {/* When to Send */}
            <div>
              <h3 className="text-lg font-semibold text-slate-800 mb-3">When to Send an Invoice</h3>
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
                <ul className="space-y-2 text-slate-700">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 flex-shrink-0" />
                    Truck team notifies that an invoice needs to be sent
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 flex-shrink-0" />
                    Customer requests an invoice
                  </li>
                </ul>
              </div>
            </div>

            {/* How to Send */}
            <div>
              <h3 className="text-lg font-semibold text-slate-800 mb-3">How to Send an Invoice</h3>
              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <ol className="space-y-4 text-slate-700">
                  <li className="flex items-start gap-3">
                    <span className="flex-shrink-0 w-7 h-7 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center text-sm font-bold">1</span>
                    <span>Click <strong>"Create new invoice"</strong> at the top left of Workiz</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex-shrink-0 w-7 h-7 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center text-sm font-bold">2</span>
                    <span>Find the client or create a new client</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex-shrink-0 w-7 h-7 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center text-sm font-bold">3</span>
                    <span>Add the load size, labor, or any other additional charges</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex-shrink-0 w-7 h-7 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center text-sm font-bold">4</span>
                    <span>Apply any discounts if given</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex-shrink-0 w-7 h-7 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center text-sm font-bold">5</span>
                    <div>
                      <span>Set the invoice date to <strong>today</strong>, unless they are on special payment terms</span>
                      <div className="mt-2 bg-purple-50 border border-purple-200 rounded-lg p-3">
                        <div className="flex gap-2">
                          <Clock className="w-4 h-4 text-purple-600 flex-shrink-0 mt-0.5" />
                          <span className="text-sm text-slate-600">
                            <strong>Net 30</strong> for some commercial clients — check the client profile
                          </span>
                        </div>
                      </div>
                    </div>
                  </li>
                </ol>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Jiffy Junk Section */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <button
          onClick={() => toggleSection('jiffyjunk')}
          className="w-full px-6 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors"
        >
          <div className="flex items-center gap-4">
            <div className="p-2.5 rounded-lg bg-orange-500">
              <Building2 className="w-5 h-5 text-white" />
            </div>
            <div className="text-left">
              <h2 className="font-semibold text-slate-900">Jiffy Junk</h2>
              <p className="text-sm text-slate-500">Partner jobs with special requirements</p>
            </div>
          </div>
          {expandedSection === 'jiffyjunk' ? (
            <ChevronDown className="w-5 h-5 text-slate-400" />
          ) : (
            <ChevronRight className="w-5 h-5 text-slate-400" />
          )}
        </button>

        {expandedSection === 'jiffyjunk' && (
          <div className="border-t border-slate-100 p-6 space-y-6">
            {/* Overview */}
            <div>
              <h3 className="text-lg font-semibold text-slate-800 mb-3">Overview</h3>
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                <ul className="space-y-2 text-slate-700">
                  <li className="flex items-start gap-2">
                    <Camera className="w-4 h-4 text-orange-600 mt-0.5 flex-shrink-0" />
                    Jiffy Junk will almost always send pictures and we have to quote it
                  </li>
                  <li className="flex items-start gap-2">
                    <Clock className="w-4 h-4 text-orange-600 mt-0.5 flex-shrink-0" />
                    They require us to give a price <strong>within 20 minutes</strong> in most cases
                  </li>
                  <li className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-orange-600 mt-0.5 flex-shrink-0" />
                    They have <strong>special discounted pricing</strong>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-orange-600 mt-0.5 flex-shrink-0" />
                    Once we give a price, they will have to get the job approved
                  </li>
                  <li className="flex items-start gap-2">
                    <Clock className="w-4 h-4 text-orange-600 mt-0.5 flex-shrink-0" />
                    Once approved, the job date might change if it's not instantly approved
                  </li>
                  <li className="flex items-start gap-2">
                    <MessageSquare className="w-4 h-4 text-orange-600 mt-0.5 flex-shrink-0" />
                    Jiffy Junk requires <strong>constant communication</strong> and photos of everything
                  </li>
                </ul>
              </div>
            </div>

            {/* Workiz Setup */}
            <div>
              <h3 className="text-lg font-semibold text-slate-800 mb-3">Workiz Setup</h3>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-slate-700">
                  Set the job type to <strong>"Jiffy Junk - Mandatory Photos"</strong> in Workiz.
                </p>
                <p className="text-sm text-slate-600 mt-2">
                  This will allow the custom fields for the crew to add photos of everything required by Jiffy Junk.
                </p>
              </div>
            </div>

            {/* Job Notes Template */}
            <div>
              <h3 className="text-lg font-semibold text-slate-800 mb-3">Template for Job Notes</h3>
              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <ol className="space-y-3 text-slate-700">
                  <li className="flex items-start gap-3">
                    <span className="flex-shrink-0 w-7 h-7 bg-orange-100 text-orange-700 rounded-full flex items-center justify-center text-sm font-bold">1</span>
                    <span>Text Jiffy Junk with an ETA</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex-shrink-0 w-7 h-7 bg-orange-100 text-orange-700 rounded-full flex items-center justify-center text-sm font-bold">2</span>
                    <span>Check with manager for what to remove</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex-shrink-0 w-7 h-7 bg-orange-100 text-orange-700 rounded-full flex items-center justify-center text-sm font-bold">3</span>
                    <div>
                      <span>Upon arrival, upload all required <strong>before photos</strong> to Workiz</span>
                      <div className="mt-2 bg-red-50 border border-red-200 rounded-lg p-2">
                        <p className="text-sm text-red-700">
                          <strong>Important:</strong> If there is more junk than the original job photos, let us know ASAP
                        </p>
                      </div>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex-shrink-0 w-7 h-7 bg-red-100 text-red-700 rounded-full flex items-center justify-center text-sm font-bold">4</span>
                    <div>
                      <span className="text-red-700 font-medium">Do NOT EXCEED the load size before adding more — call office to get an increase</span>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex-shrink-0 w-7 h-7 bg-orange-100 text-orange-700 rounded-full flex items-center justify-center text-sm font-bold">5</span>
                    <span>Check with manager again</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex-shrink-0 w-7 h-7 bg-orange-100 text-orange-700 rounded-full flex items-center justify-center text-sm font-bold">6</span>
                    <span>Take all required <strong>after photos</strong> and upload to Workiz</span>
                  </li>
                </ol>
              </div>
            </div>

            {/* Invoicing */}
            <div>
              <h3 className="text-lg font-semibold text-slate-800 mb-3">Invoicing Jiffy Junk</h3>
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 space-y-4">
                <div className="flex items-center gap-3">
                  <Mail className="w-5 h-5 text-emerald-600" />
                  <div>
                    <p className="font-medium text-slate-800">Send invoices to:</p>
                    <p className="text-emerald-700 font-mono">ap@jiffyjunk.com</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Clock className="w-5 h-5 text-emerald-600" />
                  <div>
                    <p className="font-medium text-slate-800">Payment Terms:</p>
                    <p className="text-slate-700"><strong>Net 30</strong> (Due in 30 days)</p>
                  </div>
                </div>
                <div className="bg-white border border-emerald-200 rounded-lg p-3 mt-3">
                  <p className="text-sm font-medium text-slate-800 mb-2">Required on every invoice:</p>
                  <ul className="text-sm text-slate-700 space-y-1">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Date of service
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Address serviced
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
