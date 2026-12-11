import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Droplets,
  HeartHandshake,
  Scale,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { POST_DONATION_GUIDE, PRE_DONATION_GUIDE } from '../data/donationCareGuide';
import { useLanguage } from '../context/LanguageContext';

interface DonationCareGuideModalProps {
  open: boolean;
  onClose: () => void;
  onRegisterClick?: () => void;
}

export function DonationCareGuideModal({
  open,
  onClose,
  onRegisterClick,
}: DonationCareGuideModalProps) {
  const { lang, setLang, isMr } = useLanguage();
  const [age, setAge] = useState('24');
  const [weightKg, setWeightKg] = useState('58');
  const [hemoglobin, setHemoglobin] = useState('13.2');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const numAge = Number(age);
  const numWeight = Number(weightKg);
  const numHb = Number(hemoglobin);

  const ageOk = Number.isFinite(numAge) && numAge >= 18 && numAge <= 65;
  const weightOk = Number.isFinite(numWeight) && numWeight >= 45;
  const hbOk = !hemoglobin.trim() || (Number.isFinite(numHb) && numHb >= 12.5);
  const allReady = ageOk && weightOk && hbOk;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="donation-care-title"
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
                ? 'रक्तदान सुरक्षा व तयारी मार्गदर्शक'
                : 'Pre & Post Blood Donation Care'}
            </p>
            <h2
              id="donation-care-title"
              className="font-display text-xl font-bold text-[#111827] tracking-tight"
            >
              {isMr
                ? 'रक्तदानापूर्वी व नंतरची काळजी + पात्रता तपासणी'
                : 'Donation Care Guide [रक्तदान काळजी] & Quick Readiness Check'}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="inline-flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  !isMr ? 'bg-white text-[#111827] shadow-sm' : 'text-slate-600'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLang('mr')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  isMr ? 'bg-white text-[#111827] shadow-sm' : 'text-slate-600'
                }`}
              >
                मराठी
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close donation care guide"
              className="p-2 rounded-xl text-slate-500 hover:text-[#111827] hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6 bg-[#F8FAFC]">
          {/* Interactive Readiness Check */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <Scale className="w-4 h-4 text-[#E63946]" />
                <h3 className="font-display text-base font-bold text-[#111827]">
                  {isMr
                    ? 'वजन, वय व हिमोग्लोबिन त्वरित तपासणी'
                    : 'Age, Weight & Hemoglobin Readiness Check [पात्रता तपासणी]'}
                </h3>
              </div>
              <span
                className={`text-xs font-semibold ${
                  allReady ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {allReady
                  ? isMr
                    ? 'प्राथमिक निकष पूर्ण आहेत'
                    : 'Meets Baseline Criteria'
                  : isMr
                    ? 'खालील मर्यादा तपासा'
                    : 'Review Baseline Limits Below'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isMr ? 'वय (१८–६५ वर्षे)' : 'Age (18–65 years)'}
                </label>
                <input
                  type="number"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                />
                <p className={`mt-1 text-[11px] ${ageOk ? 'text-emerald-700' : 'text-[#E63946]'}`}>
                  {ageOk
                    ? isMr
                      ? 'योग्य वय (१८-६५)'
                      : 'Eligible age range'
                    : isMr
                      ? 'वय १८ ते ६५ दरम्यान हवे'
                      : 'Must be between 18 and 65'}
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isMr ? 'वजन (किमान ४५ किलो)' : 'Weight (min 45 kg / 50 kg ideal)'}
                </label>
                <input
                  type="number"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                />
                <p className={`mt-1 text-[11px] ${weightOk ? 'text-emerald-700' : 'text-[#E63946]'}`}>
                  {weightOk
                    ? isMr
                      ? 'रक्तदानासाठी पुरेसे वजन'
                      : 'Safe body weight threshold'
                    : isMr
                      ? 'किमान ४५ किलो वजन आवश्यक'
                      : 'Minimum 45 kg required'}
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isMr ? 'हिमोग्लोबिन (किमान १२.५ g/dL)' : 'Hemoglobin (min 12.5 g/dL)'}
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={hemoglobin}
                  onChange={(e) => setHemoglobin(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                />
                <p className={`mt-1 text-[11px] ${hbOk ? 'text-emerald-700' : 'text-[#E63946]'}`}>
                  {hbOk
                    ? isMr
                      ? 'हिमोग्लोबिन पातळी योग्य'
                      : 'Meets standard Hb ≥ 12.5 g/dL'
                    : isMr
                      ? 'किमान १२.५ g/dL आवश्यक'
                      : 'Minimum 12.5 g/dL required'}
                </p>
              </div>
            </div>
          </div>

          {/* Pre & Post Columns */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Droplets className="w-4 h-4 text-[#E63946]" />
                <h3 className="font-display text-base font-bold text-[#111827]">
                  {isMr
                    ? 'रक्तदानापूर्वी काय करावे (Before Donation)'
                    : 'Before Donating Blood [रक्तदानापूर्वी]'}
                </h3>
              </div>
              <ul className="space-y-3.5">
                {PRE_DONATION_GUIDE.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-[#111827]">{item.title[lang]}</p>
                      <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                        {item.detail[lang]}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-[#111827] text-white border border-slate-800 rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#E63946]" />
                <h3 className="font-display text-base font-bold text-white">
                  {isMr
                    ? 'रक्तदानानंतरची काळजी (After Donation)'
                    : 'After Donating Blood [रक्तदानानंतर]'}
                </h3>
              </div>
              <ul className="space-y-3.5">
                {POST_DONATION_GUIDE.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="font-mono text-xs font-bold text-red-300 mt-0.5 tabular-nums">
                      0{idx + 1}.
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-white">{item.title[lang]}</p>
                      <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                        {item.detail[lang]}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Footer Action */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <ShieldCheck className="w-4 h-4 text-[#E63946] shrink-0" />
              <span>
                {isMr
                  ? 'अंतिम वैद्यकीय तपासणी रक्तपेढीतील डॉक्टरांकडून केली जाते.'
                  : 'Final blood pressure and hemoglobin checks are always performed at the blood center.'}
              </span>
            </div>
            {onRegisterClick && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRegisterClick();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#E63946] text-white text-xs font-semibold hover:bg-[#d32f3c] transition-colors whitespace-nowrap shrink-0"
              >
                <HeartHandshake className="w-3.5 h-3.5" />
                {isMr ? 'रक्तदाता नोंदणी करा' : 'Register as a Donor'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
