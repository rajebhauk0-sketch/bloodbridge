import { Calendar, CheckCircle2, Clock, Mail, MapPin, ShieldAlert } from 'lucide-react';
import { DonorPublic } from '../types/bloodbridge';
import { useLanguage } from '../context/LanguageContext';

interface DonorCardProps {
  donor: DonorPublic;
  onContact: (donor: DonorPublic) => void;
}

export function DonorCard({ donor, onContact }: DonorCardProps) {
  const { isMr } = useLanguage();
  const isAvailable = donor.availabilityStatus === 'Available';
  const isRecent = donor.availabilityStatus === 'Recently Donated';

  const statusTextColor = isAvailable
    ? 'text-emerald-700'
    : isRecent
      ? 'text-amber-700'
      : 'text-slate-600';

  const statusLabel = isMr
    ? isAvailable
      ? 'रक्तदानास उपलब्ध'
      : isRecent
        ? 'अलीकडेच रक्तदान केले'
        : 'सध्या अनुपलब्ध'
    : donor.availabilityStatus;

  return (
    <article className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between transition-colors hover:border-slate-300">
      <div>
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 className="font-display text-lg font-bold text-[#111827] truncate">
              {donor.displayName}
            </h3>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                {donor.verified ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                ) : (
                  <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                )}
                <span>
                  {donor.verified
                    ? isMr
                      ? 'पडताळणी पूर्ण रक्तदाता'
                      : 'Verified Donor'
                    : isMr
                      ? 'पडताळणी प्रलंबित'
                      : 'Pending Verification'}
                </span>
              </span>
              {donor.isSample && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-slate-600">
                    {isMr ? 'नमुना माहिती' : 'Sample Data'}
                  </span>
                </>
              )}
            </div>
          </div>

          <div
            className="w-12 h-12 rounded-xl bg-red-50 border border-red-100 flex items-center justify-center shrink-0"
            aria-label={`Blood group ${donor.bloodGroup}`}
          >
            <span className="font-mono text-base font-bold text-[#E63946] tabular-nums">
              {donor.bloodGroup}
            </span>
          </div>
        </div>

        <dl className="mt-5 space-y-2.5 text-sm">
          <div className="flex items-start gap-2.5 text-slate-600">
            <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <dt className="sr-only">{isMr ? 'ठिकाण' : 'Location'}</dt>
              <dd className="text-[#111827] font-medium truncate">
                {donor.city}, {donor.state}
              </dd>
              <dd className="text-xs text-slate-500 truncate">
                {isMr ? 'परिसर:' : 'Area:'} {donor.areaLabel}
              </dd>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-slate-600">
            <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
            <div className="flex items-center gap-1.5 text-xs">
              <dt className="text-slate-500">{isMr ? 'शेवटचे रक्तदान:' : 'Last donated:'}</dt>
              <dd className="font-mono text-[#111827] font-medium tabular-nums">
                {donor.lastDonationDate}
              </dd>
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-2 text-[11px] text-amber-900">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
            <span>
              {isMr
                ? 'सूचना: रक्त वापरण्यापूर्वी हॉस्पिटलमध्ये HIV व सर्व रक्त तपासण्या (TTI) अनिवार्य.'
                : 'Safety note: Hospital HIV & TTI lab screening is mandatory before transfusion.'}
            </span>
          </div>
        </dl>
      </div>

      <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
        <div className="text-xs font-semibold flex items-center gap-1.5">
          {isAvailable ? (
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          ) : (
            <ShieldAlert className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          )}
          <span className={statusTextColor}>{statusLabel}</span>
        </div>

        <button
          type="button"
          onClick={() => onContact(donor)}
          disabled={donor.availabilityStatus === 'Unavailable'}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#111827] text-white text-xs font-semibold hover:bg-[#E63946] disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
        >
          <Mail className="w-3.5 h-3.5" />
          {isMr ? 'रक्तदात्याशी संपर्क' : 'Contact Donor'}
        </button>
      </div>
    </article>
  );
}

