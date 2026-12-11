import { useState } from 'react';
import { Check, HeartHandshake, HeartPulse, RotateCcw, ShieldCheck } from 'lucide-react';
import { PageRoute } from '../types/bloodbridge';

interface EligibilityQuickCheckProps {
  onNavigate: (page: PageRoute) => void;
  onOpenDonationCare?: () => void;
}

interface Criterion {
  id: string;
  label: string;
  detail: string;
}

const CRITERIA: Criterion[] = [
  {
    id: 'age',
    label: 'Age between 18 and 65 years',
    detail: 'Standard voluntary adult donor range',
  },
  {
    id: 'weight',
    label: 'Body weight at least 50 kg (110 lbs)',
    detail: 'Ensures safe single-unit whole blood collection',
  },
  {
    id: 'interval',
    label: 'At least 90 days since last whole-blood donation',
    detail: 'Allows healthy iron and red-cell replenishment',
  },
  {
    id: 'wellness',
    label: 'Feeling healthy today with no fever or active infection',
    detail: 'Free from recent cold, flu, or antibiotics course',
  },
];

export function EligibilityQuickCheck({
  onNavigate,
  onOpenDonationCare,
}: EligibilityQuickCheckProps) {
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});

  const toggleItem = (id: string) => {
    setCheckedIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const completedCount = CRITERIA.filter((c) => checkedIds[c.id]).length;
  const allConfirmed = completedCount === CRITERIA.length;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 flex flex-col justify-between h-full">
      <div>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-wide text-[#E63946]">
              60-Second Self-Check
            </p>
            <h3 className="mt-1 font-display text-xl font-bold text-[#111827] tracking-tight">
              Are You Eligible to Donate Today?
            </h3>
          </div>
          <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums shrink-0">
            {completedCount}/{CRITERIA.length} checked
          </span>
        </div>

        <p className="mt-2 text-xs text-slate-600 leading-relaxed">
          Confirm the four baseline requirements below before registering your donor profile.
        </p>

        <div className="mt-5 space-y-2.5">
          {CRITERIA.map((item) => {
            const checked = Boolean(checkedIds[item.id]);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleItem(item.id)}
                aria-pressed={checked}
                className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-start gap-3 ${
                  checked
                    ? 'bg-red-50/60 border-[#E63946]/40'
                    : 'bg-[#F8FAFC] border-slate-200 hover:border-slate-300'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                    checked
                      ? 'bg-[#E63946] border-[#E63946] text-white'
                      : 'bg-white border-slate-300 text-transparent'
                  }`}
                  aria-hidden="true"
                >
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-[#111827]">
                    {item.label}
                  </span>
                  <span className="block text-xs text-slate-500 mt-0.5">
                    {item.detail}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-6 pt-5 border-t border-slate-100">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <ShieldCheck className="w-4 h-4 text-[#E63946] shrink-0" />
            <span>
              {allConfirmed
                ? 'You meet the baseline pre-check criteria.'
                : 'Clinical hemoglobin check happens at the hospital.'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenDonationCare && (
              <button
                type="button"
                onClick={onOpenDonationCare}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-[#111827] hover:border-[#E63946] hover:text-[#E63946] transition-colors whitespace-nowrap shrink-0"
              >
                <HeartPulse className="w-3.5 h-3.5 text-[#E63946]" />
                Pre & Post Care
              </button>
            )}
            {completedCount > 0 && (
              <button
                type="button"
                onClick={() => setCheckedIds({})}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-600 hover:text-[#111827] hover:border-slate-300 transition-colors"
                aria-label="Reset eligibility checklist"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('register-donor')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                allConfirmed
                  ? 'bg-[#E63946] text-white hover:bg-[#d32f3c]'
                  : 'bg-[#111827] text-white hover:bg-slate-800'
              }`}
            >
              <HeartHandshake className="w-3.5 h-3.5" />
              Become a Donor
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
