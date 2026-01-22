'use client';

import { 
  Users, 
  Star, 
  DollarSign, 
  Truck, 
  Wrench, 
  MessageSquare, 
  Clock, 
  Lightbulb 
} from 'lucide-react';

const KPI_CATEGORIES = [
  {
    id: 1,
    title: 'Oversight & Leadership',
    icon: Users,
    color: 'bg-blue-500',
    description: 'Train, coach, and mentor Junk Removal Technicians. Maintain full situational awareness. Prevent property damage through planning and communication.',
    kpis: [
      { metric: 'Preventable damages', target: '0 per month' },
      { metric: 'Safety violations', target: '0' },
      { metric: 'JRT improvement', target: 'Weekly progress' },
    ],
  },
  {
    id: 2,
    title: 'Reviews',
    icon: Star,
    color: 'bg-amber-500',
    description: 'Ask every satisfied customer for a review. Provide a 5-star experience from start to finish. Use the correct scripts and QR processes.',
    kpis: [
      { metric: 'Review conversion rate', target: 'Minimum 33%' },
      { metric: 'Average star rating', target: 'Maintain 5.0' },
    ],
  },
  {
    id: 3,
    title: 'Sales',
    icon: DollarSign,
    color: 'bg-emerald-500',
    description: 'Accurately quote every job using company pricing. Identify upsell opportunities (additional items, light demo, labor).',
    kpis: [
      { metric: 'Daily revenue', target: '$1,500+' },
      { metric: 'Upsell rate', target: '10% of jobs' },
    ],
  },
  {
    id: 4,
    title: 'Truck Maintenance',
    icon: Truck,
    color: 'bg-purple-500',
    description: 'Keep the truck clean, organized, and functional every day. Complete daily pre-trip inspections and weekly maintenance. Report mechanical issues immediately.',
    kpis: [
      { metric: 'Daily inspections', target: '100% completion' },
      { metric: 'Preventable mechanical issues', target: '0 due to neglect' },
    ],
  },
  {
    id: 5,
    title: 'Inventory & Tools',
    icon: Wrench,
    color: 'bg-rose-500',
    description: 'Account for tools at start and end of each day. Proper storage and organization. Notify management before supplies run low.',
    kpis: [
      { metric: 'Lost tools', target: '0 per month' },
      { metric: 'Toolbox organization', target: 'Daily' },
    ],
  },
  {
    id: 6,
    title: 'Communication & Professionalism',
    icon: MessageSquare,
    color: 'bg-teal-500',
    description: 'Clear communication with customers, supervisors, and teammates. Inform clients of delays or changes. Maintain a positive, professional attitude.',
    kpis: [
      { metric: 'Communication complaints', target: '0' },
      { metric: 'Delay reporting', target: '95% immediate' },
    ],
  },
  {
    id: 7,
    title: 'Time Management',
    icon: Clock,
    color: 'bg-indigo-500',
    description: 'Complete jobs within expected time windows. Plan landfill trips, breaks, and routes efficiently. Communicate delays immediately.',
    kpis: [
      { metric: 'Jobs on time', target: '90% within quoted time' },
      { metric: 'Arrival', target: 'On-time to all jobs' },
      { metric: 'Unreported delays', target: '0' },
    ],
  },
  {
    id: 8,
    title: 'Problem-Solving & Initiative',
    icon: Lightbulb,
    color: 'bg-orange-500',
    description: 'Solve routine problems without constant supervisor input. Think ahead about tools, truck space, timing, and job difficulty.',
    kpis: [],
  },
];

export function KPIsSection() {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
      <h2 className="text-2xl font-bold text-slate-900 mb-2">Performance Standards & KPIs</h2>
      <p className="text-slate-600 mb-6">
        You're evaluated across 8 categories. These aren't suggestions—they're the standard.
      </p>

      <div className="grid md:grid-cols-2 gap-4">
        {KPI_CATEGORIES.map((category) => {
          const Icon = category.icon;
          return (
            <div
              key={category.id}
              className="bg-slate-50 rounded-xl p-5 hover:bg-slate-100 transition-colors"
            >
              <div className="flex items-start gap-4">
                <div className={`${category.color} p-2.5 rounded-lg flex-shrink-0`}>
                  <Icon className="w-5 h-5 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs font-medium text-slate-400">#{category.id}</span>
                    <h3 className="font-semibold text-slate-900">{category.title}</h3>
                  </div>
                  <p className="text-sm text-slate-600 mb-3">{category.description}</p>
                  
                  {category.kpis.length > 0 && (
                    <div className="space-y-2">
                      {category.kpis.map((kpi) => (
                        <div 
                          key={kpi.metric} 
                          className="flex items-center justify-between bg-white rounded-lg px-3 py-2 text-sm"
                        >
                          <span className="text-slate-600">{kpi.metric}</span>
                          <span className="font-semibold text-slate-900">{kpi.target}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

