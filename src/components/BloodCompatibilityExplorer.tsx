import { useState } from 'react';
import { ArrowRight, ArrowRightLeft, Droplets, Search } from 'lucide-react';
import { BLOOD_GROUPS, BloodGroup, DonorPublic, PageRoute } from '../types/bloodbridge';

interface BloodCompatibilityExplorerProps {
  donors: DonorPublic[];
  onNavigate: (page: PageRoute, presetBloodGroup?: BloodGroup) => void;
}

const COMPATIBILITY_MAP: Record<
  BloodGroup,
  {
    canReceiveFrom: BloodGroup[];
    canDonateTo: BloodGroup[];
    note: string;
  }
> = {
  'O-': {
    canReceiveFrom: ['O-'],
    canDonateTo: ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
    note: 'Universal red-cell donor — critical in trauma emergencies when patient blood type is unknown.',
  },
  'O+': {
    canReceiveFrom: ['O-', 'O+'],
    canDonateTo: ['O+', 'A+', 'B+', 'AB+'],
    note: 'Most common blood type — compatible with all Rh-positive recipients.',
  },
  'A-': {
    canReceiveFrom: ['O-', 'A-'],
    canDonateTo: ['A-', 'A+', 'AB-', 'AB+'],
    note: 'Essential for Rh-negative surgical and oncology patients.',
  },
  'A+': {
    canReceiveFrom: ['O-', 'O+', 'A-', 'A+'],
    canDonateTo: ['A+', 'AB+'],
    note: 'Second most common blood group — widely needed for planned surgeries.',
  },
  'B-': {
    canReceiveFrom: ['O-', 'B-'],
    canDonateTo: ['B-', 'B+', 'AB-', 'AB+'],
    note: 'Rare Rh-negative type — maintaining steady regional supply is vital.',
  },
  'B+': {
    canReceiveFrom: ['O-', 'O+', 'B-', 'B+'],
    canDonateTo: ['B+', 'AB+'],
    note: 'High demand across regional hospitals and maternity care units.',
  },
  'AB-': {
    canReceiveFrom: ['O-', 'A-', 'B-', 'AB-'],
    canDonateTo: ['AB-', 'AB+'],
    note: 'Rarest ABO/Rh group — universal plasma donor for all blood types.',
  },
  'AB+': {
    canReceiveFrom: ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
    canDonateTo: ['AB+'],
    note: 'Universal red-cell recipient and universal plasma donor.',
  },
};

export function BloodCompatibilityExplorer({
  donors,
  onNavigate,
}: BloodCompatibilityExplorerProps) {
  const [selectedGroup, setSelectedGroup] = useState<BloodGroup>('O-');
  const [mode, setMode] = useState<'receive' | 'donate'>('receive');

  const profile = COMPATIBILITY_MAP[selectedGroup];
  const matchingGroups =
    mode === 'receive' ? profile.canReceiveFrom : profile.canDonateTo;

  const totalCompatibleDonors = donors.filter(
    (d) =>
      d.availabilityStatus === 'Available' &&
      matchingGroups.includes(d.bloodGroup)
  ).length;

  return (
    <section className="py-16 bb-surface-pearl border-t border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div>
            <p className="text-xs font-semibold tracking-wide text-[#E63946]">
              Interactive Red-Cell Compatibility Guide
            </p>
            <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-[#111827] tracking-tight">
              Check Who Can Donate or Receive
            </h2>
            <p className="mt-2 text-sm text-slate-600 max-w-2xl">
              Select any blood group to inspect compatible donor and recipient matches alongside live
              available donor counts.
            </p>
          </div>

          <div
            className="inline-flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200 self-start lg:self-auto"
            role="tablist"
            aria-label="Compatibility direction"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'receive'}
              onClick={() => setMode('receive')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                mode === 'receive'
                  ? 'bg-white text-[#111827] shadow-sm'
                  : 'text-slate-600 hover:text-[#111827]'
              }`}
            >
              Can Receive From
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'donate'}
              onClick={() => setMode('donate')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                mode === 'donate'
                  ? 'bg-white text-[#111827] shadow-sm'
                  : 'text-slate-600 hover:text-[#111827]'
              }`}
            >
              Can Donate To
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left selector matrix */}
          <div className="lg:col-span-5 bg-[#F8FAFC] border border-slate-200 rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-4">
                <span className="text-xs font-semibold text-slate-700">
                  1. Choose Reference Blood Group
                </span>
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  Selected: {selectedGroup}
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2.5">
                {BLOOD_GROUPS.map((bg) => {
                  const isSelected = selectedGroup === bg;
                  return (
                    <button
                      key={bg}
                      type="button"
                      onClick={() => setSelectedGroup(bg)}
                      aria-pressed={isSelected}
                      className={`py-3.5 px-2 rounded-xl font-mono text-base font-bold transition-all border tabular-nums ${
                        isSelected
                          ? 'bg-[#111827] text-white border-[#111827] shadow-sm'
                          : 'bg-white text-[#111827] border-slate-200 hover:border-[#E63946] hover:text-[#E63946]'
                      }`}
                    >
                      {bg}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-slate-200">
              <div className="flex items-start gap-2.5">
                <Droplets className="w-4 h-4 text-[#E63946] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-[#111827]">
                    Clinical Profile · {selectedGroup}
                  </p>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                    {profile.note}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right live compatibility results */}
          <div className="lg:col-span-7 bg-[#111827] text-white rounded-2xl border border-slate-800 p-6 sm:p-7 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
                <div className="flex items-center gap-2.5">
                  <ArrowRightLeft className="w-4 h-4 text-[#E63946]" />
                  <h3 className="font-display text-base sm:text-lg font-bold tracking-tight">
                    {mode === 'receive'
                      ? `Patients with ${selectedGroup} can safely receive from:`
                      : `Donors with ${selectedGroup} can safely donate to:`}
                  </h3>
                </div>
                <span className="font-mono text-xs text-slate-300 tabular-nums">
                  {matchingGroups.length} of 8 types
                </span>
              </div>

              <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
                {BLOOD_GROUPS.map((bg) => {
                  const isCompatible = matchingGroups.includes(bg);
                  const availableCount = donors.filter(
                    (d) => d.bloodGroup === bg && d.availabilityStatus === 'Available'
                  ).length;

                  return (
                    <button
                      key={bg}
                      type="button"
                      disabled={!isCompatible}
                      onClick={() => onNavigate('find-donors', bg)}
                      className={`rounded-xl p-3.5 text-left border transition-all ${
                        isCompatible
                          ? 'bg-slate-800/80 border-slate-700 hover:border-[#E63946] cursor-pointer'
                          : 'bg-slate-900/50 border-slate-800/60 opacity-40 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`font-mono text-lg font-bold tabular-nums ${
                            isCompatible ? 'text-white' : 'text-slate-500'
                          }`}
                        >
                          {bg}
                        </span>
                        {isCompatible && (
                          <ArrowRight className="w-3.5 h-3.5 text-[#E63946]" />
                        )}
                      </div>
                      <div className="mt-1.5 text-[11px] font-mono tabular-nums text-slate-400">
                        {isCompatible ? `${availableCount} available` : 'Incompatible'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="text-xs text-slate-300">
                <span className="font-mono font-bold text-white tabular-nums">
                  {totalCompatibleDonors}
                </span>{' '}
                available compatible donors currently listed across the network. Final cross-matching
                is always verified by hospital blood bank staff.
              </div>
              <button
                type="button"
                onClick={() => onNavigate('find-donors', selectedGroup)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E63946] text-white text-xs font-semibold hover:bg-[#d32f3c] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
              >
                <Search className="w-3.5 h-3.5" />
                Search {selectedGroup} Donors
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
