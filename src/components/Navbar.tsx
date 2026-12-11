import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { PageRoute } from '../types/bloodbridge';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { PWAInstallButton } from './PWAInstallButton';

interface NavbarProps {
  currentPage: PageRoute;
  onNavigate: (page: PageRoute) => void;
}

export function Navbar({ currentPage, onNavigate }: NavbarProps) {
  const { user, isAdmin, openAuthModal } = useAuth();
  const { lang, setLang, isMr } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks: { id: PageRoute; label: string }[] = [
    { id: 'find-donors', label: isMr ? 'रक्तदाता शोधा' : 'Find Donors' },
    { id: 'emergency', label: isMr ? 'तातडीची मदत' : 'Emergency' },
    { id: 'camps', label: isMr ? 'रक्तदान शिबिरे' : 'Blood Camps' },
    { id: 'register-donor', label: isMr ? 'रक्तदाता व्हा' : 'Become Donor' },
    { id: 'predictor', label: isMr ? 'AI अंदाज' : 'AI Predictor' },
  ];

  const handleNav = (page: PageRoute) => {
    onNavigate(page);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="inline-flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E63946] rounded-lg"
        >
          <svg
            width="26"
            height="26"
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
            <span className="font-display text-lg font-bold tracking-tight text-[#111827] whitespace-nowrap shrink-0 leading-none">
              BloodBridge
            </span>
            <span className="font-display text-[10px] font-semibold tracking-tight text-slate-600 whitespace-nowrap shrink-0 mt-0.5">
              BY ATHARV AND TEAM
            </span>
          </div>
        </button>

        {/* Zone 2: 5 Concise Single-Line Text Navigation Links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          {navLinks.map((link) => {
            const active = currentPage === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => handleNav(link.id)}
                className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
                  active
                    ? 'text-[#E63946] border-[#E63946]'
                    : 'text-slate-600 border-transparent hover:text-[#111827] hover:border-slate-300'
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Install App + Primary Action + Mobile Trigger */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="hidden sm:block">
            <PWAInstallButton compact />
          </div>
          {user ? (
            <button
              type="button"
              onClick={() => handleNav(isAdmin && currentPage !== 'admin' ? 'dashboard' : 'dashboard')}
              className="hidden md:inline-flex items-center px-4 py-2 rounded-xl bg-[#111827] text-white text-sm font-medium hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              {isMr ? 'डॅशबोर्ड' : 'Dashboard'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal('signin')}
              className="hidden md:inline-flex items-center px-4 py-2 rounded-xl bg-[#E63946] text-white text-sm font-semibold hover:bg-[#d32f3c] transition-colors whitespace-nowrap shrink-0"
            >
              {isMr ? 'साइन इन' : 'Sign In'}
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100 transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-1">
          {navLinks.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => handleNav(link.id)}
              className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                currentPage === link.id
                  ? 'bg-red-50 text-[#E63946]'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {link.label}
            </button>
          ))}
          <div className="pt-2 mt-2 border-t border-slate-100 flex flex-col gap-2">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => handleNav('dashboard')}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#111827] text-white text-sm font-medium text-center"
                >
                  {isMr ? 'युजर डॅशबोर्ड' : 'User Dashboard'}
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => handleNav('admin')}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-[#111827] text-sm font-medium text-center"
                  >
                    {isMr ? 'अ‍ॅडमिन कन्सोल' : 'Admin Console'}
                  </button>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  openAuthModal('signin');
                }}
                className="w-full px-4 py-2.5 rounded-xl bg-[#E63946] text-white text-sm font-semibold text-center"
              >
                {isMr ? 'साइन इन / जॉईन' : 'Sign In / Join'}
              </button>
            )}
            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-slate-500">App / ॲप</span>
              <PWAInstallButton compact />
            </div>
            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-slate-500">Language / भाषा</span>
              <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200">
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold ${
                    lang === 'en' ? 'bg-white text-[#111827] shadow-sm' : 'text-slate-600'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setLang('mr')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold ${
                    lang === 'mr' ? 'bg-white text-[#111827] shadow-sm' : 'text-slate-600'
                  }`}
                >
                  मराठी
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
