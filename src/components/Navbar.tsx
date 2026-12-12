import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { PageRoute } from '../types/bloodbridge';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { PWAInstallButton } from './PWAInstallButton';
import { BrandLogo } from './BrandLogo';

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
    <header className="sticky top-0 z-40 bg-gradient-to-r from-[#090E1A]/95 via-[#111827]/95 to-[#1D111A]/95 backdrop-blur-xl border-b border-white/10 text-white shadow-[0_10px_30px_-14px_rgba(0,0,0,0.6)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="inline-flex items-center gap-3 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E63946] rounded-lg"
        >
          <BrandLogo size={34} />
          <div className="flex flex-col leading-tight">
            <span className="font-[Georgia] italic text-[19px] sm:text-[21px] font-bold tracking-normal text-white whitespace-nowrap shrink-0 leading-none pr-0.5">
              Sahyadri <span className="bg-gradient-to-r from-[#FF6B78] to-[#FCA5A5] bg-clip-text text-transparent">BloodLink</span>
            </span>
            <span className="font-sans text-[10px] font-semibold tracking-[0.16em] text-slate-300 whitespace-nowrap shrink-0 mt-1">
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
                    ? 'text-[#FF6B78] border-[#E63946]'
                    : 'text-slate-300 border-transparent hover:text-white hover:border-white/30'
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
            <PWAInstallButton compact tone="dark" />
          </div>
          {user ? (
            <button
              type="button"
              onClick={() => handleNav(isAdmin && currentPage !== 'admin' ? 'dashboard' : 'dashboard')}
              className="hidden md:inline-flex items-center px-4 py-2 rounded-xl bg-white/10 border border-white/20 text-white text-sm font-medium hover:bg-white/20 transition-colors whitespace-nowrap shrink-0"
            >
              {isMr ? 'डॅशबोर्ड' : 'Dashboard'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal('signin')}
              className="hidden md:inline-flex items-center px-4 py-2 rounded-xl bg-[#E63946] text-white text-sm font-semibold hover:bg-[#d32f3c] shadow-[0_6px_18px_-6px_rgba(230,57,70,0.65)] transition-colors whitespace-nowrap shrink-0"
            >
              {isMr ? 'साइन इन' : 'Sign In'}
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden p-2 rounded-lg text-slate-200 hover:bg-white/10 transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-white/10 bg-[#0F172A]/98 backdrop-blur-xl px-4 py-4 space-y-1 text-white">
          {navLinks.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => handleNav(link.id)}
              className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                currentPage === link.id
                  ? 'bg-[#E63946]/15 text-[#FF6B78]'
                  : 'text-slate-200 hover:bg-white/10'
              }`}
            >
              {link.label}
            </button>
          ))}
          <div className="pt-2 mt-2 border-t border-white/10 flex flex-col gap-2">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => handleNav('dashboard')}
                  className="w-full px-4 py-2.5 rounded-xl bg-white/12 border border-white/20 text-white text-sm font-medium text-center"
                >
                  {isMr ? 'युजर डॅशबोर्ड' : 'User Dashboard'}
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => handleNav('admin')}
                    className="w-full px-4 py-2.5 rounded-xl border border-white/20 text-slate-200 text-sm font-medium text-center"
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
              <span className="text-xs text-slate-400">App / ॲप</span>
              <PWAInstallButton compact tone="dark" />
            </div>
            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-slate-400">Language / भाषा</span>
              <div className="inline-flex items-center p-0.5 bg-slate-800 rounded-lg border border-slate-700">
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold ${
                    lang === 'en' ? 'bg-white text-[#111827] shadow-sm' : 'text-slate-300'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setLang('mr')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold ${
                    lang === 'mr' ? 'bg-white text-[#111827] shadow-sm' : 'text-slate-300'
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
