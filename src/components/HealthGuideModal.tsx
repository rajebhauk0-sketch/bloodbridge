import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Building2,
  Droplets,
  Dumbbell,
  HeartPulse,
  Search,
  Stethoscope,
  X,
} from 'lucide-react';
import { HEALTH_CONDITIONS } from '../data/healthConditions';
import { useLanguage } from '../context/LanguageContext';

interface HealthGuideModalProps {
  open: boolean;
  onClose: () => void;
  onOpenNearbyHospitals?: () => void;
}

export function HealthGuideModal({
  open,
  onClose,
  onOpenNearbyHospitals,
}: HealthGuideModalProps) {
  const { lang, setLang, isMr } = useLanguage();
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>('diabetes');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const filteredConditions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return HEALTH_CONDITIONS;
    return HEALTH_CONDITIONS.filter((item) => {
      const haystack = `${item.name.en} ${item.name.mr} ${item.commonAlias.en} ${item.commonAlias.mr} ${item.summary.en} ${item.summary.mr}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [query]);

  const activeCondition =
    filteredConditions.find((c) => c.id === selectedId) ||
    filteredConditions[0] ||
    HEALTH_CONDITIONS[0];

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="health-guide-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white w-full max-w-5xl max-h-[90vh] rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4 bg-white">
          <div>
            <p className="text-xs font-semibold tracking-wide text-[#E63946]">
              {isMr
                ? 'रोग माहिती, उपचार व व्यायाम मार्गदर्शक'
                : 'Common Diseases, Care & Exercise Guide'}
            </p>
            <h2
              id="health-guide-title"
              className="font-display text-xl font-bold text-[#111827] tracking-tight"
            >
              {isMr
                ? 'सामान्य आजार, उपचार व दररोजचे व्यायाम'
                : 'Disease Care, Remedies & Daily Exercises'}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div
              className="inline-flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200"
              role="group"
              aria-label="Language selection"
            >
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  !isMr
                    ? 'bg-white text-[#111827] shadow-sm'
                    : 'text-slate-600 hover:text-[#111827]'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLang('mr')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  isMr
                    ? 'bg-white text-[#111827] shadow-sm'
                    : 'text-slate-600 hover:text-[#111827]'
                }`}
              >
                मराठी
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close disease care guide"
              className="p-2 rounded-xl text-slate-500 hover:text-[#111827] hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto bg-[#F8FAFC] p-5 sm:p-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Sidebar: Search + Condition List */}
            <div className="lg:col-span-4 space-y-4">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={
                    isMr
                      ? 'आजार शोधा (शुगर, दमा, BP, थायरॉईड...)'
                      : 'Search disease (sugar, dama, BP, thyroid...)'
                  }
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                />
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-2 space-y-1">
                {filteredConditions.length === 0 ? (
                  <p className="p-4 text-xs text-slate-500 text-center">
                    {isMr
                      ? 'या नावाचा आजार सापडला नाही. कृपया दुसरा शब्द शोधा.'
                      : 'No matching health condition found. Try another keyword.'}
                  </p>
                ) : (
                  filteredConditions.map((item) => {
                    const active = item.id === activeCondition.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedId(item.id)}
                        className={`w-full text-left px-3.5 py-3 rounded-xl transition-colors ${
                          active
                            ? 'bg-[#111827] text-white'
                            : 'text-[#111827] hover:bg-slate-50'
                        }`}
                      >
                        <div className="font-display text-sm font-bold">
                          {item.name[lang]}{' '}
                          <span
                            className={`font-normal text-xs ${
                              active ? 'text-slate-300' : 'text-slate-500'
                            }`}
                          >
                            [{item.name[isMr ? 'en' : 'mr']}]
                          </span>
                        </div>
                        <div
                          className={`text-xs mt-0.5 ${
                            active ? 'text-slate-300' : 'text-slate-500'
                          }`}
                        >
                          {item.commonAlias[lang]}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Right Main Panel: Selected Condition Care & Exercises */}
            <div className="lg:col-span-8 space-y-5">
              {/* Overview & Symptoms */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-[#E63946]">
                      {activeCondition.commonAlias[lang]}
                    </div>
                    <h3 className="mt-1 font-display text-2xl font-bold text-[#111827] tracking-tight">
                      {activeCondition.name[lang]}{' '}
                      <span className="text-base sm:text-lg font-medium text-slate-500">
                        [{activeCondition.name[isMr ? 'en' : 'mr']}]
                      </span>
                    </h3>
                  </div>

                  {onOpenNearbyHospitals && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenNearbyHospitals();
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs font-semibold text-[#111827] hover:border-[#E63946] hover:text-[#E63946] transition-colors whitespace-nowrap shrink-0"
                    >
                      <Building2 className="w-3.5 h-3.5 text-[#E63946]" />
                      {isMr ? 'जवळचे हॉस्पिटल पहा (10 km)' : 'Near Hospitals (10 km)'}
                    </button>
                  )}
                </div>

                <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                  {activeCondition.summary[lang]}
                </p>

                <div className="mt-5 pt-4 border-t border-slate-100">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#111827] mb-2.5">
                    <Activity className="w-4 h-4 text-[#E63946]" />
                    {isMr ? 'प्रमुख लक्षणे (Symptoms)' : 'Common Symptoms'}
                  </div>
                  <ul className="space-y-1.5 text-sm text-slate-700">
                    {activeCondition.symptoms[lang].map((sym, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-[#E63946] font-bold mt-0.5">•</span>
                        <span>{sym}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Care & Exercises 2-Column Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="bg-white border border-slate-200 rounded-2xl p-6">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#111827] mb-3">
                    <Stethoscope className="w-4 h-4 text-[#E63946]" />
                    {isMr ? 'उपचार व घरगुती काळजी' : 'Care & Treatment Guidance'}
                  </div>
                  <ul className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
                    {activeCondition.careAndTreatment[lang].map((step, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="font-mono text-xs font-bold text-[#E63946] mt-1 tabular-nums">
                          0{idx + 1}.
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="bg-[#111827] text-white border border-slate-800 rounded-2xl p-6">
                  <div className="flex items-center gap-2 text-sm font-bold text-white mb-3">
                    <Dumbbell className="w-4 h-4 text-[#E63946]" />
                    {isMr ? 'उपयुक्त व्यायाम व योगासने' : 'Recommended Exercises & Yoga'}
                  </div>
                  <ul className="space-y-2.5 text-sm text-slate-200 leading-relaxed">
                    {activeCondition.exercises[lang].map((ex, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="font-mono text-xs font-bold text-red-300 mt-1 tabular-nums">
                          0{idx + 1}.
                        </span>
                        <span>{ex}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Blood Donation Rule & Emergency Alert */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="bg-white border border-slate-200 rounded-2xl p-5">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#111827] mb-1.5">
                    <Droplets className="w-4 h-4 text-[#E63946]" />
                    {isMr ? 'रक्तदान पात्रता टीप' : 'Blood Donation Eligibility'}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {activeCondition.bloodDonationRule[lang]}
                  </p>
                </div>

                <div className="bg-red-50 border border-red-200 rounded-2xl p-5">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#B91C1C] mb-1.5">
                    <AlertTriangle className="w-4 h-4 text-[#E63946]" />
                    {isMr ? 'तातडीची वैद्यकीय मदत केव्हा घ्यावी?' : 'When to Seek Urgent Care'}
                  </div>
                  <p className="text-xs text-red-900 leading-relaxed">
                    {activeCondition.urgentWarning[lang]}
                  </p>
                </div>
              </div>

              {/* Medical Disclaimer */}
              <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-start gap-2.5 text-xs text-slate-500">
                <HeartPulse className="w-4 h-4 text-[#E63946] shrink-0 mt-0.5" />
                <span>
                  {isMr
                    ? 'वैद्यकीय सूचना: ही माहिती केवळ सामान्य आरोग्य जनजागृतीसाठी आहे. कोणतेही औषध, उपचार किंवा नवीन व्यायाम सुरू करण्यापूर्वी आपल्या डॉक्टरांचा सल्ला अवश्य घ्या.'
                    : 'Medical Notice: This guide is for general health awareness only. Always consult a licensed physician before starting or changing any medication, treatment, or exercise routine.'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
