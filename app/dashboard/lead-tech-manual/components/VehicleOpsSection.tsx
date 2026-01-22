'use client';

import { useState } from 'react';
import { ChevronDown, ChevronRight, AlertCircle, CheckCircle, Car, Fuel, Wrench, FileText, Hand } from 'lucide-react';

const DRIVING_RULES = [
  'Keep both hands on the wheel at 9 and 3',
  'No phone usage while moving—hands-free calls only',
  'Avoid sudden braking and hard acceleration',
  'With items in the truck, stopping distance is much longer—brake early',
  'When braking, RPMs will increase—this is the engine brake (normal)',
  'Always use turn signals and check mirrors before lane changes',
  'No shoulder check available—use blindspot mirrors',
  'Maintain 4–5 seconds following distance',
  'Avoid sharp turns at high speeds—high center of gravity',
  'Be aware of max height (bridges/garages)',
  'Don\'t play loud music in neighborhoods or at client\'s house',
];

const FLUID_CHECKS = [
  { name: 'Engine Oil', check: 'Level within correct range' },
  { name: 'Coolant', check: 'Adequate level to prevent overheating' },
  { name: 'Brake Fluid', check: 'Proper level' },
  { name: 'Windshield Washer', check: 'Filled for visibility' },
];

const SECTIONS = [
  { id: 'driving', title: 'How to Drive the Fuso', icon: Car },
  { id: 'dumping', title: 'How to Dump', icon: Hand },
  { id: 'gas', title: 'How to Get Gas', icon: Fuel },
  { id: 'dot', title: 'DOT Health Card', icon: FileText },
  { id: 'issues', title: 'Issues With the Truck', icon: AlertCircle },
  { id: 'maintenance', title: 'Weekly Maintenance', icon: Wrench },
];

export function VehicleOpsSection() {
  const [expanded, setExpanded] = useState<string | null>('driving');

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
      <h2 className="text-2xl font-bold text-slate-900 mb-2">Vehicle Operations</h2>
      <p className="text-slate-600 mb-4">Master the Fuso and keep it running smoothly.</p>

      <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 mb-6">
        <p className="text-sm text-emerald-800">
          <Hand className="w-4 h-4 inline mr-1" />
          <strong>Non-Negotiable:</strong> Whenever in neighborhoods or you see people, ALWAYS smile and wave. They will remember that.
        </p>
      </div>

      {/* Inventory Note */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
        <h4 className="font-semibold text-blue-800 mb-2">Inventory & Supply Management</h4>
        <p className="text-sm text-slate-700">
          It's your responsibility to ensure the truck is fully stocked. If items are missing or running low, 
          message <strong>#supply-requests</strong> in Slack.
        </p>
      </div>

      {/* Sections */}
      <div className="space-y-3">
        {SECTIONS.map((section) => {
          const Icon = section.icon;
          return (
            <div key={section.id} className="border border-slate-200 rounded-xl overflow-hidden">
              <button
                onClick={() => setExpanded(expanded === section.id ? null : section.id)}
                className="w-full px-4 py-3 flex items-center justify-between bg-slate-50 hover:bg-slate-100 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-5 h-5 text-slate-500" />
                  <span className="font-medium text-slate-900">{section.title}</span>
                </div>
                {expanded === section.id ? (
                  <ChevronDown className="w-5 h-5 text-slate-400" />
                ) : (
                  <ChevronRight className="w-5 h-5 text-slate-400" />
                )}
              </button>

              {expanded === section.id && (
                <div className="p-4 bg-white">
                  {section.id === 'driving' && (
                    <div className="space-y-4">
                      <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                        <p className="text-sm text-amber-800">
                          This is an <strong>11,000-pound vehicle</strong>. You will not drive it like a regular car.
                        </p>
                      </div>
                      
                      <div>
                        <h5 className="font-medium text-slate-800 mb-2">Starting the Truck</h5>
                        <ol className="text-sm text-slate-600 space-y-2 list-decimal list-inside">
                          <li>Adjust your mirrors fully</li>
                          <li>Press the brake, insert key, turn to "On" (may take a second—normal)</li>
                          <li>Let it idle for 1–2 minutes before driving</li>
                          <li>Confirm rear doors and toolboxes are closed</li>
                        </ol>
                      </div>

                      <div>
                        <h5 className="font-medium text-slate-800 mb-2">Driving Procedures</h5>
                        <div className="space-y-2">
                          {DRIVING_RULES.map((rule, i) => (
                            <div key={i} className="flex items-start gap-2 text-sm">
                              <CheckCircle className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" />
                              <span className="text-slate-600">{rule}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                        <p className="text-sm text-red-800">
                          <AlertCircle className="w-4 h-4 inline mr-1" />
                          <strong>When backing up, you MUST use a spotter</strong>—no exceptions.
                        </p>
                      </div>

                      <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                        <p className="text-sm text-amber-800">
                          <strong>Max speed: 66 MPH</strong> (top speed is 70—don't strain the engine)
                        </p>
                      </div>
                    </div>
                  )}

                  {section.id === 'dumping' && (
                    <div className="space-y-3">
                      <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                        <p className="text-sm text-amber-800 font-medium">Always leave the truck ON when dumping.</p>
                      </div>
                      <ol className="text-sm text-slate-600 space-y-2 list-decimal list-inside">
                        <li>Once JRT has locked doors and opened tarp, grab yellow button and press "Up" firmly</li>
                        <li>Roll down your window to hear all sounds</li>
                        <li>When fully up and junk is sliding out, drive forward with a little speed</li>
                        <li>Once JRT confirms everything is out, press "Down" firmly</li>
                        <li>You'll hear a different sound when the dump is level—stop pressing immediately</li>
                        <li>Confirm doors are closed/locked and toolbox is closed before driving</li>
                      </ol>
                    </div>
                  )}

                  {section.id === 'gas' && (
                    <ol className="text-sm text-slate-600 space-y-2 list-decimal list-inside">
                      <li>Text Coast the current mileage</li>
                      <li>Put <strong>REGULAR</strong> gas until full</li>
                    </ol>
                  )}

                  {section.id === 'dot' && (
                    <div className="space-y-3">
                      <p className="text-sm text-slate-600">All drivers must maintain a valid DOT Medical Certificate.</p>
                      <div>
                        <h5 className="font-medium text-slate-800 mb-2">How to Obtain</h5>
                        <ul className="text-sm text-slate-600 space-y-1">
                          <li>• Schedule a DOT physical with a certified medical examiner</li>
                          <li>• Exam checks vision, hearing, blood pressure, and general fitness</li>
                          <li>• Most cards valid for 2 years (some conditions require annual renewal)</li>
                          <li>• <strong>Keep a copy in the truck at all times</strong></li>
                        </ul>
                      </div>
                    </div>
                  )}

                  {section.id === 'issues' && (
                    <div className="space-y-3">
                      <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                        <p className="text-sm text-red-800">
                          <strong>Immediate Notification:</strong> Any mechanical issue or warning light—notify supervisor through Slack immediately.
                        </p>
                      </div>
                      <ul className="text-sm text-slate-600 space-y-2">
                        <li>• <strong>Report All Issues:</strong> Small concerns or major problems—report everything</li>
                        <li>• <strong>Documentation:</strong> Include description, truck condition, and steps already taken</li>
                        <li>• <strong>When in doubt:</strong> Report it. Supervisor will decide next steps.</li>
                      </ul>
                    </div>
                  )}

                  {section.id === 'maintenance' && (
                    <div className="space-y-4">
                      <div>
                        <h5 className="font-medium text-slate-800 mb-2">Fluid Checks</h5>
                        <div className="grid sm:grid-cols-2 gap-2">
                          {FLUID_CHECKS.map((fluid) => (
                            <div key={fluid.name} className="bg-slate-50 rounded-lg p-3">
                              <p className="font-medium text-slate-900 text-sm">{fluid.name}</p>
                              <p className="text-xs text-slate-600">{fluid.check}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div>
                        <h5 className="font-medium text-slate-800 mb-2">Truck Cleaning</h5>
                        <ul className="text-sm text-slate-600 space-y-1">
                          <li>• <strong>Exterior:</strong> Clean regularly to prevent dirt buildup and protect the wrap</li>
                          <li>• <strong>Interior:</strong> Clear cab of debris, wipe down surfaces, ensure nothing blocks driver or camera view</li>
                        </ul>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

