'use client';

import { useState } from 'react';
import { MapPin, Search, CheckCircle, AlertCircle, Ban, Phone, RefreshCw, Users } from 'lucide-react';

// Zip code service area data
const PRIMARY_SERVICE_ZIPS = new Set([
  '20701', '20707', '20723', '20724', '20755', '20759', '20763', '20777', '20794', '20866',
  '21029', '21043', '21044', '21045', '21046', '21054', '21060', '21061', '21075', '21076',
  '21077', '21090', '21104', '21108', '21113', '21114', '21122', '21144', '21146', '21163',
  '21201', '21202', '21203', '21204', '21205', '21206', '21207', '21208', '21209', '21210',
  '21211', '21212', '21213', '21214', '21215', '21216', '21217', '21218', '21219', '21220',
  '21221', '21222', '21223', '21224', '21225', '21226', '21227', '21228', '21229', '21230',
  '21231', '21233', '21234', '21235', '21236', '21237', '21239', '21240', '21250', '21251',
  '21252', '21260', '21263', '21264', '21270', '21273', '21274', '21275', '21278', '21279',
  '21280', '21281', '21282', '21283', '21284', '21285', '21286', '21287', '21288', '21289',
  '21290', '21297', '21298', '21794'
]);

const EXTENDED_SERVICE_ZIPS = new Set([
  // DC area
  '20001', '20002', '20003', '20004', '20005', '20006', '20007', '20008', '20009', '20010',
  '20011', '20012', '20015', '20016', '20017', '20018', '20019', '20020',
  // Montgomery County
  '20814', '20815', '20816', '20817', '20818', '20832', '20833', '20837', '20838', '20839',
  '20841', '20842', '20850', '20851', '20852', '20853', '20854', '20855', '20860', '20861',
  '20862', '20866', '20868', '20871', '20872', '20874', '20876', '20877', '20878', '20879',
  '20880', '20882', '20886', '20895', '20896', '20901', '20902', '20903', '20904', '20905',
  '20906', '20910', '20912',
  // PG County
  '20703', '20704', '20705', '20706', '20708', '20709', '20710', '20712', '20715', '20716',
  '20717', '20718', '20719', '20720', '20721', '20722', '20725', '20726', '20731', '20735',
  '20737', '20738', '20740', '20741', '20742', '20743', '20744', '20745', '20746', '20747',
  '20748', '20749', '20750', '20752', '20753', '20757', '20762', '20768', '20769', '20770',
  '20771', '20772', '20773', '20774', '20775', '20781', '20782', '20783', '20784', '20785',
  '20787', '20788', '20790', '20791', '20792', '20797', '20799',
  // Frederick area
  '21701', '21702', '21703', '21704', '21705', '21709', '21710', '21714', '21716', '21717',
  '21718', '21754', '21755', '21757', '21758', '21762', '21769', '21770', '21771', '21773',
  '21774', '21775', '21776', '21777', '21778', '21780', '21782', '21783', '21784', '21787',
  '21788', '21790', '21791', '21792', '21793', '21797', '21798',
  // Harford County
  '21001', '21005', '21009', '21010', '21013', '21014', '21015', '21017', '21018', '21028',
  '21030', '21031', '21034', '21040', '21047', '21050', '21051', '21052', '21057', '21078',
  '21082', '21084', '21085', '21087', '21093', '21094', '21111', '21117', '21120', '21128',
  '21131', '21132', '21133', '21136', '21139', '21152', '21154', '21155', '21156', '21160',
  '21161', '21162',
  // Carroll County
  '21074', '21102', '21136', '21155', '21157', '21158'
]);

// ============================================
// REFERRAL PARTNER DIRECTORY
// Use when we're slammed OR for out-of-area
// ============================================
interface ReferralCompany {
  name: string;
  phone?: string;
  areas: string[];
  color: string;
  colorBg: string;
}

const REFERRAL_PARTNERS: ReferralCompany[] = [
  {
    name: 'J Dog',
    phone: '',
    areas: ['Mt. Airy', 'Eldersburg', 'Westminster', 'Sykesville', 'Finksburg'],
    color: 'text-yellow-700',
    colorBg: 'bg-yellow-100 border-yellow-300',
  },
  {
    name: 'Caveman',
    phone: '',
    areas: ['Germantown', 'Gaithersburg', 'Rockville', 'Damascus', 'Clarksburg', 'Potomac'],
    color: 'text-amber-800',
    colorBg: 'bg-amber-100 border-amber-300',
  },
  {
    name: 'Higher Level',
    phone: '',
    areas: ['Columbia', 'Ellicott City', 'Elkridge', 'Laurel', 'Jessup'],
    color: 'text-green-700',
    colorBg: 'bg-green-100 border-green-300',
  },
  {
    name: 'Charm City Haulers',
    phone: '',
    areas: ['Towson', 'Cockeysville', 'Timonium', 'Pikesville', 'Owings Mills', 'Parkville'],
    color: 'text-purple-700',
    colorBg: 'bg-purple-100 border-purple-300',
  },
  {
    name: 'Cusick Hauling',
    phone: '',
    areas: ['Towson', 'Baltimore', 'Perry Hall', 'White Marsh', 'Middle River'],
    color: 'text-purple-700',
    colorBg: 'bg-purple-100 border-purple-300',
  },
  {
    name: 'Junk Knights',
    phone: '',
    areas: ['Glen Burnie', 'Severn', 'Odenton', 'Crofton', 'Annapolis', 'Arnold', 'Edgewater'],
    color: 'text-pink-700',
    colorBg: 'bg-pink-100 border-pink-300',
  },
  {
    name: 'RC Hauling',
    phone: '',
    areas: ['Washington DC', 'Arlington', 'College Park', 'Bowie', 'Lanham', 'Greenbelt', 'Hyattsville'],
    color: 'text-blue-700',
    colorBg: 'bg-blue-100 border-blue-300',
  },
];

// Zip code to referral partner mapping (based on approximate territories)
const ZIP_TO_REFERRALS: Record<string, string[]> = {
  // J Dog territory (Carroll County / Northwest)
  '21157': ['J Dog'], '21158': ['J Dog'], '21074': ['J Dog'], '21102': ['J Dog'],
  '21771': ['J Dog'], '21784': ['J Dog'], '21797': ['J Dog'],
  
  // Caveman territory (Montgomery County West)
  '20874': ['Caveman'], '20876': ['Caveman'], '20877': ['Caveman'], '20878': ['Caveman'],
  '20879': ['Caveman'], '20850': ['Caveman'], '20851': ['Caveman'], '20852': ['Caveman'],
  '20853': ['Caveman'], '20854': ['Caveman'], '20855': ['Caveman'], '20871': ['Caveman'],
  '20872': ['Caveman'], '20882': ['Caveman'], '20886': ['Caveman'],
  
  // Higher Level territory (Howard County / Central)
  '21043': ['Higher Level'], '21044': ['Higher Level'], '21045': ['Higher Level'],
  '21046': ['Higher Level'], '20723': ['Higher Level'], '20763': ['Higher Level'],
  '20794': ['Higher Level'], '21029': ['Higher Level'], '21036': ['Higher Level'],
  
  // Charm City / Cusick territory (Baltimore County North)
  '21204': ['Charm City Haulers', 'Cusick Hauling'], '21208': ['Charm City Haulers', 'Cusick Hauling'],
  '21209': ['Charm City Haulers', 'Cusick Hauling'], '21210': ['Charm City Haulers', 'Cusick Hauling'],
  '21212': ['Charm City Haulers', 'Cusick Hauling'], '21234': ['Charm City Haulers', 'Cusick Hauling'],
  '21030': ['Charm City Haulers', 'Cusick Hauling'], '21031': ['Charm City Haulers', 'Cusick Hauling'],
  '21093': ['Charm City Haulers', 'Cusick Hauling'], '21117': ['Charm City Haulers', 'Cusick Hauling'],
  '21133': ['Charm City Haulers', 'Cusick Hauling'], '21136': ['Charm City Haulers', 'Cusick Hauling'],
  
  // Junk Knights territory (Anne Arundel County)
  '21060': ['Junk Knights'], '21061': ['Junk Knights'], '21075': ['Junk Knights'],
  '21076': ['Junk Knights'], '21077': ['Junk Knights'], '21090': ['Junk Knights'],
  '21108': ['Junk Knights'], '21113': ['Junk Knights'], '21114': ['Junk Knights'],
  '21122': ['Junk Knights'], '21144': ['Junk Knights'], '21146': ['Junk Knights'],
  '21401': ['Junk Knights'], '21402': ['Junk Knights'], '21403': ['Junk Knights'],
  '21012': ['Junk Knights'], '21037': ['Junk Knights'],
  
  // RC Hauling territory (DC / PG County / Arlington)
  '20001': ['RC Hauling'], '20002': ['RC Hauling'], '20003': ['RC Hauling'],
  '20004': ['RC Hauling'], '20005': ['RC Hauling'], '20006': ['RC Hauling'],
  '20007': ['RC Hauling'], '20008': ['RC Hauling'], '20009': ['RC Hauling'],
  '20010': ['RC Hauling'], '20011': ['RC Hauling'], '20012': ['RC Hauling'],
  '20715': ['RC Hauling'], '20716': ['RC Hauling'], '20720': ['RC Hauling'],
  '20721': ['RC Hauling'], '20740': ['RC Hauling'], '20742': ['RC Hauling'],
  '20743': ['RC Hauling'], '20744': ['RC Hauling'], '20745': ['RC Hauling'],
  '20746': ['RC Hauling'], '20747': ['RC Hauling'], '20748': ['RC Hauling'],
  '20770': ['RC Hauling'], '20774': ['RC Hauling'], '20781': ['RC Hauling'],
  '20782': ['RC Hauling'], '20783': ['RC Hauling'], '20784': ['RC Hauling'],
  '20785': ['RC Hauling'],
};

function getReferralsForZip(zip: string): ReferralCompany[] {
  const referralNames = ZIP_TO_REFERRALS[zip];
  if (referralNames) {
    return REFERRAL_PARTNERS.filter(p => referralNames.includes(p.name));
  }
  // Default: return all partners for general areas
  return REFERRAL_PARTNERS;
}

// Rotation tracking (persists in session)
let rotationIndex = 0;

function getRotatedReferral(referrals: ReferralCompany[]): ReferralCompany {
  if (referrals.length === 0) return REFERRAL_PARTNERS[0];
  const selected = referrals[rotationIndex % referrals.length];
  rotationIndex++;
  return selected;
}

type ZipCheckResult = {
  status: 'primary' | 'extended' | 'outside';
  message: string;
  script: string;
  referrals: ReferralCompany[];
}

function checkZipCode(zip: string): ZipCheckResult {
  const cleanZip = zip.trim();
  const referrals = getReferralsForZip(cleanZip);
  
  if (PRIMARY_SERVICE_ZIPS.has(cleanZip)) {
    return {
      status: 'primary',
      message: '✅ We service this area!',
      script: '"Perfect, we definitely service that area! So tell me about what you\'re looking to get rid of..."',
      referrals: referrals, // Still show referrals in case we're slammed
    };
  }
  
  if (EXTENDED_SERVICE_ZIPS.has(cleanZip)) {
    return {
      status: 'extended',
      message: '🟡 Extended Service Area (50 min) — Big Jobs Only',
      script: '"That\'s a little outside our normal range, but we do come out there for bigger jobs like house cleanouts, shed demolitions, or full truck loads. What are you looking to have removed?"',
      referrals: referrals,
    };
  }
  
  return {
    status: 'outside',
    message: '❌ Outside Service Area',
    script: '"Unfortunately that zip code is outside our service area. But I can recommend some great companies that service your area..."',
    referrals: referrals,
  };
}

export function ZipCodeSection() {
  const [zipCode, setZipCode] = useState('');
  const [zipResult, setZipResult] = useState<ZipCheckResult | null>(null);
  const [showReferralMap, setShowReferralMap] = useState(false);

  const handleZipCheck = () => {
    if (zipCode.length === 5) {
      setZipResult(checkZipCode(zipCode));
    }
  };

  const handleZipKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleZipCheck();
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900">📍 Zip Code Checker</h2>
        <p className="text-slate-500 mt-1">Check if we service an area & find referral partners</p>
      </div>

      {/* Input Section */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-xs">
            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              value={zipCode}
              onChange={(e) => {
                const val = e.target.value.replace(/\D/g, '').slice(0, 5);
                setZipCode(val);
                if (val.length < 5) setZipResult(null);
              }}
              onKeyPress={handleZipKeyPress}
              placeholder="Enter zip code..."
              className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-lg font-mono"
              maxLength={5}
            />
          </div>
          <button
            onClick={handleZipCheck}
            disabled={zipCode.length !== 5}
            className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-semibold rounded-lg transition-colors flex items-center gap-2"
          >
            <Search className="w-5 h-5" />
            Check
          </button>
        </div>

        {/* Result Section */}
        {zipResult && (
          <div className={`mt-6 p-4 rounded-lg border-2 ${
            zipResult.status === 'primary' 
              ? 'bg-emerald-50 border-emerald-300' 
              : zipResult.status === 'extended'
              ? 'bg-amber-50 border-amber-300'
              : 'bg-red-50 border-red-300'
          }`}>
            <div className="flex items-start gap-3">
              {zipResult.status === 'primary' && (
                <CheckCircle className="w-6 h-6 text-emerald-600 flex-shrink-0 mt-0.5" />
              )}
              {zipResult.status === 'extended' && (
                <AlertCircle className="w-6 h-6 text-amber-600 flex-shrink-0 mt-0.5" />
              )}
              {zipResult.status === 'outside' && (
                <Ban className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5" />
              )}
              <div className="flex-1">
                <p className={`font-semibold text-lg ${
                  zipResult.status === 'primary' 
                    ? 'text-emerald-700' 
                    : zipResult.status === 'extended'
                    ? 'text-amber-700'
                    : 'text-red-700'
                }`}>
                  {zipResult.message}
                </p>
                
                {/* Script to say */}
                <div className="mt-3 p-3 bg-white/60 rounded-lg">
                  <p className="text-xs font-semibold text-slate-500 uppercase mb-1">Say this:</p>
                  <p className="text-slate-700 italic">{zipResult.script}</p>
                </div>

                {/* Extended area note */}
                {zipResult.status === 'extended' && (
                  <div className="mt-3 p-3 bg-amber-100 rounded-lg">
                    <p className="text-sm text-amber-800">
                      <strong>Ask for the service address</strong> to confirm distance, then ask about the job size. 
                      Good for: House cleanouts, shed demolitions, full truck loads, or multiple truck loads.
                    </p>
                  </div>
                )}

                {/* Referral Partners - Always show for referrals */}
                {zipResult.referrals.length > 0 && (
                  <div className="mt-3 p-3 bg-white/60 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-xs font-semibold text-slate-500 uppercase flex items-center gap-1.5">
                        <RefreshCw className="w-3.5 h-3.5" />
                        {zipResult.status === 'outside' ? 'Refer to:' : 'If slammed, refer to:'}
                      </p>
                      {zipResult.referrals.length > 1 && (
                        <span className="text-xs text-slate-400">Rotate between partners</span>
                      )}
                    </div>
                    <div className="space-y-2">
                      {zipResult.referrals.map((company, i) => (
                        <div key={i} className={`p-2 rounded-lg border ${company.colorBg}`}>
                          <div className="flex items-center justify-between">
                            <span className={`font-semibold ${company.color}`}>{company.name}</span>
                            {company.phone && (
                              <a 
                                href={`tel:${company.phone}`}
                                className="text-xs flex items-center gap-1 text-slate-600 hover:text-slate-900"
                              >
                                <Phone className="w-3 h-3" />
                                {company.phone}
                              </a>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">{company.areas.join(', ')}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Service Area Legend */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle className="w-5 h-5 text-emerald-500" />
            <span className="font-semibold text-slate-900">Primary Area</span>
          </div>
          <p className="text-sm text-slate-600">Within 30 min — All jobs welcome</p>
        </div>
        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <AlertCircle className="w-5 h-5 text-amber-500" />
            <span className="font-semibold text-slate-900">Extended Area</span>
          </div>
          <p className="text-sm text-slate-600">Within 50 min — Big jobs only</p>
        </div>
        <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <Ban className="w-5 h-5 text-red-500" />
            <span className="font-semibold text-slate-900">Outside Area</span>
          </div>
          <p className="text-sm text-slate-600">Refer to partner companies</p>
        </div>
      </div>

      {/* Referral Partner Directory */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <button 
          onClick={() => setShowReferralMap(!showReferralMap)}
          className="w-full px-5 py-4 border-b border-slate-100 flex items-center justify-between hover:bg-slate-50 transition-colors"
        >
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-500" />
            <h3 className="font-semibold text-slate-900">Referral Partner Directory</h3>
          </div>
          <span className="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded-full">
            {showReferralMap ? 'Click to hide' : 'Click to show'}
          </span>
        </button>
        
        {showReferralMap && (
          <div className="p-5">
            <p className="text-sm text-slate-500 mb-4">
              Use these partners when we&apos;re slammed or for out-of-area customers. <strong>Rotate through</strong> when multiple companies cover an area.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {REFERRAL_PARTNERS.map((company, i) => (
                <div key={i} className={`p-3 rounded-lg border ${company.colorBg}`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className={`font-semibold ${company.color}`}>{company.name}</span>
                    {company.phone && (
                      <a 
                        href={`tel:${company.phone}`}
                        className="text-xs flex items-center gap-1 text-slate-600 hover:text-slate-900 bg-white/50 px-2 py-0.5 rounded"
                      >
                        <Phone className="w-3 h-3" />
                        {company.phone}
                      </a>
                    )}
                  </div>
                  <p className="text-xs text-slate-600">{company.areas.join(' • ')}</p>
                </div>
              ))}
            </div>
            
            {/* Map Note */}
            <div className="mt-4 p-3 bg-indigo-50 border border-indigo-200 rounded-lg">
              <p className="text-sm text-indigo-800">
                <strong>💡 Tip:</strong> When multiple companies serve the same area, rotate through them fairly. 
                If one company gives great service, mention it — helps build good referral relationships!
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

