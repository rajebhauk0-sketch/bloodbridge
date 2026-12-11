import { PageRoute } from '../types/bloodbridge';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { PWAInstallButton } from './PWAInstallButton';

interface FooterProps {
  onNavigate: (page: PageRoute) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const { user, isAdmin, openAuthModal } = useAuth();
  const { lang, setLang, isMr } = useLanguage();

  return (
    <footer className="bg-[#111827] text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-slate-800">
          <div className="md:col-span-5">
            <div className="flex items-center gap-2.5">
              <svg
                width="24"
                height="24"
                viewBox="0 0 28 28"
                fill="none"
                aria-hidden="true"
                className="shrink-0"
              >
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
              <div className="flex flex-col leading-tight">
                <span className="font-display text-lg font-bold text-white tracking-tight leading-none">
                  BloodBridge
                </span>
                <span className="font-display text-[11px] font-semibold text-slate-300 tracking-tight mt-1">
                  By Atharv Sonwane And PW Team
                </span>
              </div>
            </div>
            <p className="mt-3 text-sm text-slate-400 max-w-md leading-relaxed">
              {isMr
                ? 'जीवन जोडणे, जीव वाचवणे. रुग्ण, कुटुंबे आणि हॉस्पिटल ब्लड बँकांना पडताळणीकृत स्वयंसेवी रक्तदात्यांशी जोडणारे गोपनीयता-केंद्रित व्यासपीठ.'
                : 'Connecting Lives, Saving Lives. A privacy-first blood donor coordination platform helping patients, families, and hospital blood banks connect with verified voluntary donors.'}
            </p>
            <p className="mt-4 text-xs text-slate-400 leading-relaxed max-w-md">
              {isMr
                ? 'वैद्यकीय सूचना: रक्तदात्याची पात्रता, हिमोग्लोबिन तपासणी आणि रक्तगट जुळवणी ही नेहमी अधिकृत ब्लड बँक किंवा हॉस्पिटलमधील डॉक्टरांकडूनच तपासावी.'
                : 'Medical Safety Notice: Donor eligibility, hemoglobin screening, and blood type cross-matching must always be confirmed by qualified medical professionals at a licensed blood bank or hospital.'}
            </p>
          </div>

          <div className="md:col-span-2">
            <h3 className="font-display text-sm font-semibold text-white mb-3">
              {isMr ? 'व्यासपीठ' : 'Platform'}
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('find-donors')}
                  className="hover:text-white transition-colors"
                >
                  {isMr ? 'रक्तदाते शोधा' : 'Find Donors'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('register-donor')}
                  className="hover:text-white transition-colors"
                >
                  {isMr ? 'रक्तदाता व्हा' : 'Become a Donor'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('emergency')}
                  className="hover:text-white transition-colors"
                >
                  {isMr ? 'तातडीच्या विनंत्या' : 'Emergency Requests'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('camps')}
                  className="hover:text-white transition-colors"
                >
                  {isMr ? 'रक्तदान शिबिरे' : 'Blood Donation Camps'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('predictor')}
                  className="hover:text-white transition-colors"
                >
                  {isMr ? 'उपलब्धता अंदाज' : 'Availability Predictor'}
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="font-display text-sm font-semibold text-white mb-3">
              {isMr ? 'संस्था' : 'Organization'}
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="hover:text-white transition-colors"
                >
                  {isMr ? 'आमच्याबद्दल' : 'About Us'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="hover:text-white transition-colors"
                >
                  {isMr ? 'संपर्क करा' : 'Contact Us'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('faq')}
                  className="hover:text-white transition-colors"
                >
                  {isMr ? 'नेहमीचे प्रश्न (FAQ)' : 'FAQ'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('privacy')}
                  className="hover:text-white transition-colors"
                >
                  {isMr ? 'गोपनीयता धोरण' : 'Privacy Policy'}
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="font-display text-sm font-semibold text-white mb-3">
              {isMr ? 'खाते' : 'Account'}
            </h3>
            <ul className="space-y-2 text-sm">
              {user ? (
                <>
                  <li>
                    <button
                      type="button"
                      onClick={() => onNavigate('dashboard')}
                      className="hover:text-white transition-colors"
                    >
                      {isMr ? 'युजर डॅशबोर्ड' : 'User Dashboard'}
                    </button>
                  </li>
                  {isAdmin && (
                    <li>
                      <button
                        type="button"
                        onClick={() => onNavigate('admin')}
                        className="hover:text-white transition-colors"
                      >
                        {isMr ? 'अ‍ॅडमिन कन्सोल' : 'Admin Console'}
                      </button>
                    </li>
                  )}
                </>
              ) : (
                <>
                  <li>
                    <button
                      type="button"
                      onClick={() => openAuthModal('signin')}
                      className="hover:text-white transition-colors"
                    >
                      {isMr ? 'साइन इन' : 'Sign In'}
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => openAuthModal('signup')}
                      className="hover:text-white transition-colors"
                    >
                      {isMr ? 'नवीन खाते तयार करा' : 'Create Account'}
                    </button>
                  </li>
                </>
              )}
            </ul>
            <p className="mt-4 text-xs text-slate-400">
              {isMr
                ? 'तातडीची विनंती नोंदवल्याने रक्तदाता नेटवर्कला सूचना मिळते; तथापि तात्काळ रक्त उपलब्धतेची हमी नसते.'
                : 'Submitting an emergency request notifies the donor network and does not guarantee immediate blood unit availability.'}
            </p>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} BloodBridge Healthcare Network. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-5">
            <PWAInstallButton compact />
            <div className="inline-flex items-center p-0.5 bg-slate-800 rounded-lg border border-slate-700">
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                  lang === 'en' ? 'bg-white text-[#111827]' : 'text-slate-300 hover:text-white'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLang('mr')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                  lang === 'mr' ? 'bg-white text-[#111827]' : 'text-slate-300 hover:text-white'
                }`}
              >
                मराठी
              </button>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('privacy')}
              className="hover:text-white transition-colors"
            >
              {isMr ? 'गोपनीयता धोरण' : 'Privacy Policy'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('faq')}
              className="hover:text-white transition-colors"
            >
              FAQ
            </button>
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="hover:text-white transition-colors"
            >
              {isMr ? 'संपर्क' : 'Contact'}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
