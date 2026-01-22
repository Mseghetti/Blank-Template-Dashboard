'use client';

import { Badge } from '@/components/ui/badge';
import { Truck, Star, Shield, DollarSign } from 'lucide-react';

export function HeroSection() {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-800 text-white p-6 sm:p-8 md:p-12">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-0 right-0 w-96 h-96 bg-white rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-white rounded-full blur-3xl translate-y-1/2 -translate-x-1/2" />
      </div>

      <div className="relative z-10">
        {/* Badge */}
        <Badge className="bg-white/20 text-white border-white/30 mb-4">
          <Truck className="w-3 h-3 mr-1" />
          Lead Technician Manual
        </Badge>

        {/* Title */}
        <h1 className="text-3xl md:text-4xl font-bold mb-3">
          Lead Technician
        </h1>
        
        <p className="text-xl md:text-2xl text-emerald-100 mb-6">
          More Than Lifting. You're Running the Show.
        </p>

        <p className="text-emerald-100 max-w-2xl mb-8 leading-relaxed">
          You're the face of Two Dudes Junk Removal. Every job, every client, every dollar starts with you. 
          This isn't just labor—it's leadership, sales, and service rolled into one.
        </p>

        {/* Key Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 sm:p-4 border border-white/20">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white/20 rounded-lg flex-shrink-0">
                <DollarSign className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xl sm:text-2xl font-bold">$1,500+</p>
                <p className="text-xs sm:text-sm text-emerald-200">Daily Revenue Target</p>
              </div>
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 sm:p-4 border border-white/20">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white/20 rounded-lg flex-shrink-0">
                <Star className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xl sm:text-2xl font-bold">33%</p>
                <p className="text-xs sm:text-sm text-emerald-200">Review Conversion Goal</p>
              </div>
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 sm:p-4 border border-white/20 sm:col-span-2 lg:col-span-1">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white/20 rounded-lg flex-shrink-0">
                <Shield className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xl sm:text-2xl font-bold">Zero</p>
                <p className="text-xs sm:text-sm text-emerald-200">Preventable Damages</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

