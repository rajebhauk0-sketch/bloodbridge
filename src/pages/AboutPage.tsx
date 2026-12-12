import { useState } from 'react';
import { HeartHandshake, Lock, ShieldCheck, Stethoscope } from 'lucide-react';
import { PageRoute } from '../types/bloodbridge';

interface AboutPageProps {
  onNavigate: (page: PageRoute) => void;
}

export function AboutPage({ onNavigate }: AboutPageProps) {
  const [teamImgFailed, setTeamImgFailed] = useState(false);
  const [driveImgFailed, setDriveImgFailed] = useState(false);

  return (
    <div className="bg-transparent">
      <section className="bb-surface-mist border-b border-slate-200/80 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold text-[#E63946] mb-2">About Sahyadri BloodLink</p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#111827] tracking-tight">
              Connecting voluntary donors and hospital blood needs with clinical clarity.
            </h1>
            <p className="mt-4 text-base text-slate-600 leading-relaxed">
              Sahyadri BloodLink was built to close the critical gap between patients facing urgent blood
              requirements and compassionate voluntary donors nearby—without compromising donor
              privacy or bypassing licensed medical protocols.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('find-donors')}
                className="px-5 py-2.5 rounded-xl bg-[#E63946] text-white text-sm font-semibold hover:bg-[#d32f3c] transition-colors"
              >
                Explore Donor Network
              </button>
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="px-5 py-2.5 rounded-xl border border-slate-300 text-[#111827] text-sm font-semibold hover:bg-slate-100 transition-colors"
              >
                Partner With Us
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 aspect-[4/3]">
              {!teamImgFailed ? (
                <img
                  src="/src/assets/images/about_medical_network_1796296945088.jpg"
                  alt="Healthcare logistics team coordinating blood availability on digital tablets"
                  referrerPolicy="no-referrer"
                  onError={() => setTeamImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-slate-100 to-red-50 flex items-center justify-center p-8 text-center">
                  <Stethoscope className="w-10 h-10 text-[#E63946]" />
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 bb-surface-pearl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 order-2 lg:order-1">
            <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 aspect-[4/3]">
              {!driveImgFailed ? (
                <img
                  src="/src/assets/images/community_donor_drive_1796296945914.jpg"
                  alt="Bright modern community blood donation reception center"
                  referrerPolicy="no-referrer"
                  onError={() => setDriveImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-red-50 to-slate-100 flex items-center justify-center p-8 text-center">
                  <HeartHandshake className="w-10 h-10 text-[#E63946]" />
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 order-1 lg:order-2 space-y-6">
            <h2 className="font-display text-2xl font-bold text-[#111827] tracking-tight">
              Our Operating Principles
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
                <Lock className="w-5 h-5 text-[#E63946] mb-2.5" />
                <h3 className="font-display text-base font-bold text-[#111827]">
                  Zero Public Phone Exposure
                </h3>
                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                  Donor mobile numbers are isolated in private records and shared only when the
                  donor explicitly approves an incoming hospital request.
                </p>
              </div>
              <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
                <ShieldCheck className="w-5 h-5 text-[#E63946] mb-2.5" />
                <h3 className="font-display text-base font-bold text-[#111827]">
                  Verified Registrations
                </h3>
                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                  Every donor registration and emergency request is authenticated and reviewed to
                  reduce spam and protect families during critical moments.
                </p>
              </div>
              <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
                <Stethoscope className="w-5 h-5 text-[#E63946] mb-2.5" />
                <h3 className="font-display text-base font-bold text-[#111827]">
                  Clinical Confirmation Always
                </h3>
                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                  Sahyadri BloodLink facilitates introductions only. Qualified hospital blood bank teams
                  confirm donor eligibility, screening, and cross-matching.
                </p>
              </div>
              <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
                <HeartHandshake className="w-5 h-5 text-[#E63946] mb-2.5" />
                <h3 className="font-display text-base font-bold text-[#111827]">
                  Voluntary, Non-Remunerated
                </h3>
                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                  We strictly uphold voluntary blood donation standards in alignment with
                  national transfusion safety guidelines.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
