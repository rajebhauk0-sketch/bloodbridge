import { useState } from 'react';
import { Download, ExternalLink, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useLanguage } from '../context/LanguageContext';

interface PWAInstallButtonProps {
  compact?: boolean;
  tone?: 'light' | 'dark';
}

export function PWAInstallButton({ compact = false, tone = 'light' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, isInIframe, install } = usePWAInstall();
  const { isMr } = useLanguage();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) return;
    }
    setShowGuide(true);
  };

  const buttonClass =
    tone === 'dark'
      ? compact
        ? 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/20 bg-white/10 text-xs font-semibold text-white hover:border-[#FF6B78] hover:bg-white/15 transition-colors whitespace-nowrap shrink-0'
        : 'inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-white/25 bg-white/10 text-xs font-semibold text-white hover:border-[#FF6B78] hover:bg-white/15 transition-colors whitespace-nowrap shrink-0'
      : compact
        ? 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#111827] hover:border-[#E63946] hover:text-[#E63946] transition-colors whitespace-nowrap shrink-0'
        : 'inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-[#111827] hover:border-[#E63946] hover:text-[#E63946] transition-colors whitespace-nowrap shrink-0';

  return (
    <>
      <button type="button" onClick={handleClick} className={buttonClass}>
        <Download className={`w-3.5 h-3.5 ${tone === 'dark' ? 'text-[#FCA5A5]' : 'text-[#E63946]'}`} />
        {isMr ? 'ॲप इन्स्टॉल करा' : 'Install App'}
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGuide(false);
          }}
        >
          <div className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <Smartphone className="w-5 h-5 text-[#E63946]" />
                <h3 className="font-display text-lg font-bold text-[#111827]">
                  {isMr ? 'थेट वेबसाइटवरून ॲप इन्स्टॉल करा' : 'Install Sahyadri BloodLink App'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install guide"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isInIframe ? (
              <div className="mt-3 space-y-3">
                <p className="text-sm text-slate-600 leading-relaxed">
                  {isMr
                    ? 'प्रिव्ह्यू विंडो (iframe) मध्ये ब्राउझर थेट इन्स्टॉल पॉप-अप अडवतो. खालील बटणावर क्लिक करून ही वेबसाइट थेट नवीन टॅबमध्ये उघडा आणि तिथून एका क्लिकमध्ये Install App दाबा.'
                    : 'Browsers block one-click app install inside preview iframes. Open the website directly in a full browser tab below, then tap Install App for instant installation.'}
                </p>
                <a
                  href={typeof window !== 'undefined' ? window.location.href : '/'}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setShowGuide(false)}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#E63946] py-2.5 px-4 text-xs font-semibold text-white hover:bg-[#d32f3c] transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  {isMr ? 'थेट वेबसाइट उघडा व इन्स्टॉल करा' : 'Open Website Directly to Install'}
                </a>
              </div>
            ) : isIOS ? (
              <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                {isMr ? (
                  <>
                    १. Safari च्या खालील <strong>Share</strong> बटणावर टॅप करा.
                    <br />
                    २. खाली स्क्रोल करून <strong>Add to Home Screen</strong> निवडा.
                  </>
                ) : (
                  <>
                    1. Tap the <strong>Share</strong> button in your Safari toolbar.
                    <br />
                    2. Scroll down and tap <strong>Add to Home Screen</strong>.
                  </>
                )}
              </p>
            ) : (
              <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                {isMr ? (
                  <>
                    १. ब्राउझरच्या अ‍ॅड्रेस बारमधील <strong>Install</strong> आयकॉन किंवा उजव्या कोपऱ्यातील <strong>⋮</strong> मेनूवर क्लिक करा.
                    <br />
                    २. <strong>Install Sahyadri BloodLink</strong> किंवा <strong>Add to Home Screen</strong> निवडा.
                  </>
                ) : (
                  <>
                    1. Click the <strong>Install</strong> icon in your browser address bar (or open <strong>⋮</strong> menu).
                    <br />
                    2. Tap <strong>Install Sahyadri BloodLink</strong> / <strong>Add to Home Screen</strong>.
                  </>
                )}
              </p>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-4 w-full rounded-xl bg-[#111827] py-2.5 text-xs font-semibold text-white hover:bg-slate-800 transition-colors"
            >
              {isMr ? 'बंद करा' : 'Close'}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
