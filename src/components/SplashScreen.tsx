import { useEffect, useState } from 'react';
import { HeartHandshake, Hospital } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export function SplashScreen() {
  const { isMr } = useLanguage();
  const [step, setStep] = useState(0);
  const [phase, setPhase] = useState<'visible' | 'leaving' | 'done'>('visible');

  useEffect(() => {
    const t1 = window.setTimeout(() => setStep(1), 120);
    const t2 = window.setTimeout(() => setStep(2), 550);
    const t3 = window.setTimeout(() => setStep(3), 1050);
    const leaveTimer = window.setTimeout(() => setPhase('leaving'), 2200);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(leaveTimer);
    };
  }, []);

  useEffect(() => {
    if (phase !== 'leaving') return;
    const doneTimer = window.setTimeout(() => setPhase('done'), 520);
    return () => window.clearTimeout(doneTimer);
  }, [phase]);

  if (phase === 'done') return null;

  return (
    <div
      role="status"
      aria-label="BloodBridge opening animation"
      onClick={() => setPhase('leaving')}
      className={`bb-splash-anim fixed inset-0 z-[80] flex flex-col items-center justify-center px-6 overflow-hidden select-none cursor-pointer transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        phase === 'leaving'
          ? 'opacity-0 -translate-y-6 scale-[1.03] pointer-events-none'
          : 'opacity-100 translate-y-0 scale-100'
      }`}
      style={{
        background:
          'radial-gradient(circle at 50% 38%, rgba(230, 57, 70, 0.28) 0%, #0B1120 56%, #050811 100%)',
      }}
    >
      {/* Subtle geometric medical grid */}
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-[0.08] pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(to right, #94a3b8 1px, transparent 1px), linear-gradient(to bottom, #94a3b8 1px, transparent 1px)',
          backgroundSize: '42px 42px',
        }}
      />

      <div className="relative z-10 w-full max-w-sm flex flex-col items-center">
        {/* Donor <-> Drop <-> Hospital Lifeline Bridge */}
        <div className="relative w-full flex items-center justify-between px-2 mb-6">
          <div
            className={`flex flex-col items-center gap-1.5 transition-all duration-500 ease-out ${
              step >= 1 ? 'opacity-100 translate-x-0 scale-100' : 'opacity-0 -translate-x-5 scale-90'
            }`}
          >
            <div className="w-12 h-12 rounded-2xl bg-slate-900/95 border border-slate-700 flex items-center justify-center shadow-lg">
              <HeartHandshake className="w-5 h-5 text-[#FCA5A5]" />
            </div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-300">
              {isMr ? 'रक्तदाता' : 'Donor'}
            </span>
          </div>

          <svg
            aria-hidden="true"
            viewBox="0 0 220 54"
            className="flex-1 h-14 mx-1 overflow-visible"
            fill="none"
          >
            <path
              d="M6 34 C 52 4, 168 4, 214 34"
              stroke="rgba(230,57,70,0.25)"
              strokeWidth="2"
              strokeDasharray="4 4"
            />
            <path
              d="M6 34 C 52 4, 168 4, 214 34"
              stroke="#E63946"
              strokeWidth="2.8"
              strokeLinecap="round"
              style={{
                strokeDasharray: 320,
                strokeDashoffset: step >= 2 ? 0 : 320,
                transition: 'stroke-dashoffset 850ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            />
          </svg>

          {/* Center Pulsing Blood Drop */}
          <div className="absolute left-1/2 -translate-x-1/2 -top-2 flex items-center justify-center w-24 h-24">
            <span className="absolute inset-0 rounded-full border-2 border-[#E63946]/60 animate-bb-ripple" />
            <span className="absolute inset-2 rounded-full border border-[#FCA5A5]/40 animate-bb-ripple-delay" />
            <div className="w-[70px] h-[70px] rounded-full bg-[#111827] border border-[#E63946]/60 shadow-[0_0_44px_rgba(230,57,70,0.5)] flex items-center justify-center animate-bb-drop-land">
              <svg width="36" height="36" viewBox="0 0 28 28" fill="none" aria-hidden="true">
                <path
                  d="M14 2.5C14 2.5 5.5 11.8 5.5 17.5C5.5 22.1944 9.30558 26 14 26C18.6944 26 22.5 22.1944 22.5 17.5C22.5 11.8 14 2.5 14 2.5Z"
                  fill="#E63946"
                />
                <path
                  d="M14 12.5V20.5M10 16.5H18"
                  stroke="white"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>

          <div
            className={`flex flex-col items-center gap-1.5 transition-all duration-500 ease-out ${
              step >= 1 ? 'opacity-100 translate-x-0 scale-100' : 'opacity-0 translate-x-5 scale-90'
            }`}
          >
            <div className="w-12 h-12 rounded-2xl bg-slate-900/95 border border-slate-700 flex items-center justify-center shadow-lg">
              <Hospital className="w-5 h-5 text-emerald-400" />
            </div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-300">
              {isMr ? 'रुग्णालय' : 'Hospital'}
            </span>
          </div>
        </div>

        {/* Brand Wordmark */}
        <div
          className={`mt-3 text-center transition-all duration-500 ease-out ${
            step >= 1 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
          }`}
        >
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight text-white">
            Blood<span className="text-[#E63946]">Bridge</span>
          </h2>
          <p className="mt-1.5 text-xs sm:text-sm font-medium tracking-widest uppercase text-slate-300">
            {isMr ? 'जीवन जोडणे · जीवन वाचवणे' : 'Connecting Lives · Saving Lives'}
          </p>
        </div>

        {/* Blood Type Matrix Strip */}
        <div
          className={`mt-5 flex items-center justify-center gap-2 transition-all duration-500 ease-out ${
            step >= 2 ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-2 scale-95'
          }`}
        >
          {['O-', 'O+', 'A+', 'B+', 'AB+'].map((bg, idx) => (
            <span
              key={bg}
              style={{ transitionDelay: `${idx * 60}ms` }}
              className="px-2.5 py-0.5 rounded-md bg-slate-900/95 border border-slate-700 font-mono text-[11px] font-bold text-[#FCA5A5] transition-all duration-300"
            >
              {bg}
            </span>
          ))}
        </div>

        {/* Continuous ECG Waveform + Sweep Bar */}
        <div className="mt-5 flex flex-col items-center gap-3 w-full max-w-[230px]">
          <svg width="210" height="30" viewBox="0 0 210 30" fill="none" aria-hidden="true">
            <path
              d="M2 16H64L72 16L78 5L86 25L93 9L100 16H208"
              stroke="#E63946"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="animate-bb-ecg"
            />
          </svg>
          <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#E63946] via-[#FCA5A5] to-[#E63946] rounded-full transition-transform duration-[1900ms] ease-out origin-left"
              style={{
                transform: step >= 1 ? 'scaleX(1)' : 'scaleX(0.08)',
              }}
            />
          </div>
          <span
            className={`text-[11px] text-slate-400 transition-opacity duration-300 ${
              step >= 3 ? 'opacity-100' : 'opacity-70'
            }`}
          >
            {isMr ? 'पुढे जाण्यासाठी टॅप करा' : 'Tap anywhere to continue'}
          </span>
        </div>
      </div>
    </div>
  );
}
