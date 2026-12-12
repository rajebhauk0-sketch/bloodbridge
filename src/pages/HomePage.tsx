import { Suspense, useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Building2,
  CalendarDays,
  Droplets,
  HeartHandshake,
  HeartPulse,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Siren,
} from 'lucide-react';
import {
  BLOOD_GROUPS,
  BloodCamp,
  BloodGroup,
  DonorPublic,
  EmergencyRequest,
  FacilityCategory,
  PageRoute,
} from '../types/bloodbridge';
import { SAMPLE_BLOOD_CAMPS } from '../data/sampleSeed';
import { AnimatedCounter } from '../components/AnimatedCounter';
import { BloodCompatibilityExplorer } from '../components/BloodCompatibilityExplorer';
import { EligibilityQuickCheck } from '../components/EligibilityQuickCheck';
import { EmergencyHelplinesStrip } from '../components/EmergencyHelplinesStrip';
import { useLanguage } from '../context/LanguageContext';
import { lazyWithRetry } from '../lib/lazyRetry';

const HeroBloodDrop3D = lazyWithRetry(() =>
  import('../components/HeroBloodDrop3D').then((m) => ({ default: m.HeroBloodDrop3D }))
);
const NearbyHospitalsModal = lazyWithRetry(() =>
  import('../components/NearbyHospitalsModal').then((m) => ({ default: m.NearbyHospitalsModal }))
);
const HealthGuideModal = lazyWithRetry(() =>
  import('../components/HealthGuideModal').then((m) => ({ default: m.HealthGuideModal }))
);
const DonationCareGuideModal = lazyWithRetry(() =>
  import('../components/DonationCareGuideModal').then((m) => ({ default: m.DonationCareGuideModal }))
);

function HeroDropPlaceholder() {
  return (
    <div className="w-full h-full min-h-[280px] sm:min-h-[340px] flex items-center justify-center">
      <div className="w-24 h-24 rounded-full bg-[#E63946]/15 border border-[#E63946]/30 flex items-center justify-center">
        <Droplets className="w-10 h-10 text-[#E63946]" />
      </div>
    </div>
  );
}

interface HomePageProps {
  donors: DonorPublic[];
  emergencies: EmergencyRequest[];
  camps: BloodCamp[];
  totalConnections: number;
  loadingData: boolean;
  onNavigate: (page: PageRoute, presetBloodGroup?: BloodGroup) => void;
}

export function HomePage({
  donors,
  emergencies,
  camps,
  totalConnections,
  loadingData,
  onNavigate,
}: HomePageProps) {
  const { lang, setLang, isMr } = useLanguage();
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [communityImgFailed, setCommunityImgFailed] = useState(false);
  const [nearbyHospitalsOpen, setNearbyHospitalsOpen] = useState(false);
  const [nearbyFacilityFilter, setNearbyFacilityFilter] = useState<'all' | FacilityCategory>('all');
  const [healthGuideOpen, setHealthGuideOpen] = useState(false);
  const [donationCareOpen, setDonationCareOpen] = useState(false);
  const [mount3D, setMount3D] = useState(false);
  const [active3DGroup, setActive3DGroup] = useState<BloodGroup>('O+');
  const [dropPulseKey, setDropPulseKey] = useState(0);

  useEffect(() => {
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof win.requestIdleCallback === 'function') {
      const id = win.requestIdleCallback(() => setMount3D(true), { timeout: 600 });
      return () => win.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(() => setMount3D(true), 120);
    return () => window.clearTimeout(timer);
  }, []);

  const openNearby = (filter: 'all' | FacilityCategory) => {
    setNearbyFacilityFilter(filter);
    setNearbyHospitalsOpen(true);
  };

  const uniqueCitiesCount = new Set(
    donors.map((d) => `${d.city.trim().toLowerCase()}-${d.state.trim().toLowerCase()}`)
  ).size;

  const activeEmergencies = emergencies.filter((e) => e.status === 'active');
  const topEmergencies = activeEmergencies.slice(0, 2);

  const selected3DGroupDonors = donors.filter(
    (d) => d.bloodGroup === active3DGroup && d.availabilityStatus === 'Available'
  ).length;

  const groupAccentHex: Record<BloodGroup, string> = {
    'O+': '#DC2626',
    'O-': '#B91C1C',
    'A+': '#E11D48',
    'A-': '#BE123C',
    'B+': '#E63946',
    'B-': '#9F1239',
    'AB+': '#C81E1E',
    'AB-': '#881337',
  };

  const stats = [
    {
      label: isMr ? 'एकूण नोंदणीकृत रक्तदाते' : 'Total Registered Donors',
      value: donors.length,
      detail:
        donors.length === 0
          ? isMr
            ? 'पहिल्या रक्तदात्याची प्रतीक्षा'
            : 'Awaiting first live donor'
          : isMr
            ? 'थेट डेटाबेस नोंदी'
            : 'Live database records',
    },
    {
      label: isMr ? 'यशस्वी संपर्क' : 'Successful Connections',
      value: totalConnections,
      detail: isMr ? 'संमतीने झालेली मदत' : 'Consent-approved exchanges',
    },
    {
      label: isMr ? 'शहरे जोडलेली' : 'Cities Covered',
      value: uniqueCitiesCount,
      detail: isMr ? 'सक्रिय प्रादेशिक सेवा' : 'Active regional coverage',
    },
    {
      label: isMr ? 'तातडीच्या विनंत्या' : 'Emergency Requests',
      value: activeEmergencies.length,
      detail: isMr ? 'सक्रिय रुग्णालय गरज' : 'Open hospital blood needs',
    },
  ];

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bb-hero-bg text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Left Copy Column */}
            <div className="lg:col-span-6 flex flex-col justify-center">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <p className="text-xs font-semibold tracking-wide text-[#FCA5A5]">
                  {isMr
                    ? 'Sahyadri BloodLink · जीवन जोडणे, जीवन वाचवणे'
                    : 'Sahyadri BloodLink · Connecting Lives, Saving Lives'}
                </p>
                <div
                  className="inline-flex items-center p-1 bg-slate-900/90 rounded-xl border border-slate-700/80"
                  role="group"
                  aria-label="Website language"
                >
                  <button
                    type="button"
                    onClick={() => setLang('en')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      lang === 'en' ? 'bg-white text-[#111827] shadow-sm' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => setLang('mr')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      lang === 'mr' ? 'bg-white text-[#111827] shadow-sm' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    मराठी
                  </button>
                </div>
              </div>
              <h1
                className="font-display text-4xl sm:text-5xl lg:text-[54px] font-extrabold text-white tracking-tight leading-[1.06]"
                style={{ textWrap: 'balance' }}
              >
                {isMr ? (
                  <>
                    रक्तदान करा,{' '}
                    <span className="font-sans not-italic font-extrabold tracking-tight bg-gradient-to-r from-[#FF5C6C] via-[#FF8591] to-[#FFD1D6] bg-clip-text text-transparent underline decoration-[#E63946]/70 decoration-4 underline-offset-8">
                      जीवन वाचवा.
                    </span>
                  </>
                ) : (
                  <>
                    Donate Blood,{' '}
                    <span className="font-sans not-italic font-extrabold tracking-tight bg-gradient-to-r from-[#FF5C6C] via-[#FF8591] to-[#FFD1D6] bg-clip-text text-transparent underline decoration-[#E63946]/70 decoration-4 underline-offset-8">
                      Save Lives.
                    </span>
                  </>
                )}
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                {isMr
                  ? 'जवळचे रक्तदाते शोधा, १० किमी मधील सरकारी व खाजगी हॉस्पिटल्स पहा आणि गरजूंना तात्काळ मदत करा.'
                  : 'Find nearby verified blood donors, locate hospitals and blood banks within 10 km, and coordinate urgent help in seconds.'}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('find-donors')}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#E63946] text-white text-sm font-semibold hover:bg-[#d32f3c] transition-all shadow-[0_12px_28px_-6px_rgba(230,57,70,0.55)] whitespace-nowrap shrink-0"
                >
                  <Search className="w-4 h-4" />
                  {isMr ? 'रक्तदाता शोधा' : 'Find a Blood Donor'}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('register-donor')}
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white/10 backdrop-blur-sm border border-white/20 text-white text-sm font-semibold hover:bg-white/15 hover:border-white/35 transition-colors whitespace-nowrap shrink-0"
                >
                  <HeartHandshake className="w-4 h-4 text-[#FCA5A5]" />
                  {isMr ? 'रक्तदाता व्हा' : 'Become a Donor'}
                </button>
                <button
                  type="button"
                  onClick={() => openNearby('all')}
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-slate-900/80 border border-slate-700 text-slate-100 text-sm font-semibold hover:border-[#E63946] hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  <Building2 className="w-4 h-4 text-[#FCA5A5]" />
                  {isMr ? 'जवळचे हॉस्पिटल (10 km)' : 'Near Your Hospital'}
                </button>
                <button
                  type="button"
                  onClick={() => openNearby('Blood Bank')}
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-slate-900/80 border border-slate-700 text-slate-100 text-sm font-semibold hover:border-[#E63946] hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  <Droplets className="w-4 h-4 text-[#FCA5A5]" />
                  {isMr ? 'जवळचे ब्लड बँक्स (10 km)' : 'Near Blood Banks'}
                </button>
                <button
                  type="button"
                  onClick={() => setHealthGuideOpen(true)}
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-slate-900/80 border border-slate-700 text-slate-100 text-sm font-semibold hover:border-[#E63946] hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  <HeartPulse className="w-4 h-4 text-[#FCA5A5]" />
                  {isMr ? 'आजार उपचार व व्यायाम' : 'Disease Care & Exercises'}
                </button>
              </div>

              <div className="mt-8 pt-6 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-300">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-[#FCA5A5] shrink-0 mt-0.5" />
                  <span>
                    Privacy-protected directory: donor phone numbers are never publicly visible and
                    are shared only upon donor approval.
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Stethoscope className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
                  <span>
                    Medical screening and blood compatibility must always be confirmed by licensed
                    hospital professionals.
                  </span>
                </div>
              </div>
            </div>

            {/* Right Visual Showcase: 3D Animated Blood Drop + Editorial Healthcare Illustration */}
            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-12 gap-4 items-stretch">
              <div className="sm:col-span-6 bg-slate-900/75 backdrop-blur-md rounded-2xl border border-white/15 shadow-[0_24px_60px_-15px_rgba(230,57,70,0.32)] relative overflow-hidden flex flex-col justify-between min-h-[380px]">
                <div className="px-5 pt-4 flex items-center justify-between gap-2 text-xs text-slate-300">
                  <span className="font-semibold text-white">
                    {isMr ? 'इंटरअ‍ॅक्टिव्ह 3D थेंब' : 'Interactive 3D Drop'}
                  </span>
                  <span className="text-slate-400">
                    {isMr ? '360° फिरवा · पल्ससाठी टॅप करा' : 'Drag 360° · Tap to pulse'}
                  </span>
                </div>
                <div className="flex-1 min-h-[250px] w-full relative">
                  {mount3D ? (
                    <Suspense fallback={<HeroDropPlaceholder />}>
                      <HeroBloodDrop3D
                        pulseKey={dropPulseKey}
                        accentHex={groupAccentHex[active3DGroup]}
                        onDropPulse={() => setDropPulseKey((k) => k + 1)}
                      />
                    </Suspense>
                  ) : (
                    <HeroDropPlaceholder />
                  )}
                </div>
                <div className="px-4 py-3.5 bg-slate-950/80 border-t border-white/10 space-y-2.5">
                  <div className="grid grid-cols-4 gap-1.5">
                    {BLOOD_GROUPS.map((bg) => (
                      <button
                        key={bg}
                        type="button"
                        onClick={() => {
                          setActive3DGroup(bg);
                          setDropPulseKey((k) => k + 1);
                        }}
                        className={`py-1 rounded-md font-mono text-xs font-bold transition-colors ${
                          active3DGroup === bg
                            ? 'bg-[#E63946] text-white'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
                        }`}
                      >
                        {bg}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-300 tabular-nums">
                      <strong className="text-white font-mono">{selected3DGroupDonors}</strong>{' '}
                      {isMr ? `${active3DGroup} दाते उपलब्ध` : `${active3DGroup} donors ready`}
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate('find-donors', active3DGroup)}
                      className="inline-flex items-center gap-1 font-semibold text-[#FCA5A5] hover:text-white transition-colors"
                    >
                      {isMr ? `${active3DGroup} शोधा` : `Find ${active3DGroup}`}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="sm:col-span-6 flex flex-col gap-4">
                <div className="flex-1 rounded-2xl overflow-hidden border border-white/15 bg-slate-900 relative min-h-[210px] shadow-lg">
                  {!heroImgFailed ? (
                    <img
                      src="/src/assets/images/hero_blood_donation_1796296944544.jpg"
                      alt="Healthcare specialist assisting a voluntary blood donor in a sunlit medical center"
                      referrerPolicy="no-referrer"
                      decoding="async"
                      fetchPriority="high"
                      onError={() => setHeroImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-slate-800 via-slate-900 to-rose-950 flex flex-col items-center justify-center p-6 text-center">
                      <Activity className="w-8 h-8 text-[#FCA5A5] mb-2" />
                      <p className="text-sm font-semibold text-white">
                        Community Blood Donation Network
                      </p>
                    </div>
                  )}
                </div>

                {/* Urgent Need Card */}
                <div className="bg-slate-900/80 backdrop-blur-md border border-white/15 rounded-2xl p-5 text-white">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#FCA5A5]">
                      Urgent Hospital Need?
                    </span>
                    <span className="font-mono text-xs text-slate-300 tabular-nums">
                      {activeEmergencies.length} active
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-white">
                    Broadcast verified hospital blood requests to nearby eligible donors.
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      onClick={() => onNavigate('emergency')}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-white hover:text-[#FCA5A5] transition-colors"
                    >
                      Submit Emergency Request
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openNearby('all')}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FCA5A5] hover:underline transition-colors"
                    >
                      <Building2 className="w-3.5 h-3.5" />
                      Near Hospitals (10 km)
                    </button>
                    <button
                      type="button"
                      onClick={() => openNearby('Blood Bank')}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-200 hover:text-[#FCA5A5] transition-colors"
                    >
                      <Droplets className="w-3.5 h-3.5 text-[#FCA5A5]" />
                      {isMr ? 'जवळचे ब्लड बँक्स (10 km)' : 'Near Blood Banks (10 km)'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDonationCareOpen(true)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-200 hover:text-[#FCA5A5] transition-colors"
                    >
                      <HeartPulse className="w-3.5 h-3.5 text-[#FCA5A5]" />
                      {isMr ? 'रक्तदान काळजी नियम' : 'Pre & Post Donation Care'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Statistics Strip */}
      <section className="bb-surface-pearl border-b border-slate-200/80" aria-label="Live network statistics">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-7">
            {stats.map((item) => (
              <div
                key={item.label}
                className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.12)] hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-12px_rgba(230,57,70,0.16)] transition-all"
              >
                <p className="text-xs font-medium text-slate-500">{item.label}</p>
                <div className="mt-2 text-3xl sm:text-4xl font-bold text-[#111827]">
                  {loadingData ? (
                    <span className="inline-block w-16 h-9 bg-slate-200 rounded animate-pulse" />
                  ) : (
                    <AnimatedCounter value={item.value} />
                  )}
                </div>
                <p className="mt-1.5 text-xs text-slate-500">{item.detail}</p>
              </div>
            ))}
          </div>
          <div className="mt-6">
            <EmergencyHelplinesStrip />
          </div>
        </div>
      </section>

      {/* Quick Blood Group Search Grid */}
      <section className="py-16 bb-surface-mist">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#111827] tracking-tight">
                Search by Blood Group
              </h2>
              <p className="mt-2 text-sm text-slate-600 max-w-xl">
                Select a blood group to view verified, consenting donors by city and broad area
                without exposing personal phone numbers.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('predictor')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm font-semibold text-[#111827] hover:border-[#E63946] hover:text-[#E63946] transition-colors self-start md:self-auto whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-4 h-4 text-[#E63946]" />
              Open Availability Predictor
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3.5">
            {BLOOD_GROUPS.map((bg) => {
              const count = donors.filter(
                (d) => d.bloodGroup === bg && d.availabilityStatus === 'Available'
              ).length;
              return (
                <button
                  key={bg}
                  type="button"
                  onClick={() => onNavigate('find-donors', bg)}
                  className="bg-white border border-slate-200/90 rounded-2xl p-4 text-left shadow-[0_4px_14px_-6px_rgba(15,23,42,0.08)] hover:border-[#E63946] hover:bg-gradient-to-br hover:from-white hover:to-rose-50/70 hover:-translate-y-0.5 hover:shadow-[0_12px_24px_-10px_rgba(230,57,70,0.2)] transition-all group"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xl font-bold text-[#E63946] group-hover:scale-105 transition-transform origin-left tabular-nums">
                      {bg}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-[#E63946] group-hover:translate-x-0.5 transition-all" />
                  </div>
                  <div className="mt-2 text-xs text-slate-500 font-mono tabular-nums">
                    {count} available
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Interactive Blood Compatibility Matrix */}
      <BloodCompatibilityExplorer donors={donors} onNavigate={onNavigate} />

      {/* Community Impact & 60-Second Eligibility Self-Check */}
      <section className="py-16 bb-surface-mist border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Left: Editorial Community Photo + Live Emergency Spotlight */}
            <div className="lg:col-span-6 flex flex-col gap-6">
              <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 min-h-[260px] flex-1">
                {!communityImgFailed ? (
                  <img
                    src="/src/assets/images/community_donor_drive_1796296945914.jpg"
                    alt="Voluntary community blood donation drive coordinated with local hospital staff"
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    decoding="async"
                    onError={() => setCommunityImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#111827] via-slate-800 to-[#991B1B] flex flex-col items-center justify-center p-8 text-center text-white">
                    <HeartHandshake className="w-9 h-9 text-[#E63946] mb-3" />
                    <p className="font-display text-lg font-bold">
                      Community Voluntary Donor Network
                    </p>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent flex flex-col justify-end p-6 text-white">
                  <p className="text-xs font-medium text-red-300">
                    One Whole-Blood Donation · Up to Three Lives Supported
                  </p>
                  <h3 className="mt-1 font-display text-xl font-bold tracking-tight">
                    Community Drives & Direct Hospital Coordination
                  </h3>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6">
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-2">
                    <Siren className="w-4 h-4 text-[#E63946]" />
                    <h3 className="font-display text-base font-bold text-[#111827]">
                      {isMr ? 'सक्रिय तातडीच्या रक्त विनंत्या' : 'Active Emergency Requests'}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('emergency')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#E63946] hover:underline whitespace-nowrap shrink-0"
                  >
                    {isMr ? 'सर्व पहा' : 'View all'}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {topEmergencies.length > 0 ? (
                  <div className="divide-y divide-slate-100">
                    {topEmergencies.map((req) => {
                      const shareUrl = typeof window !== 'undefined' ? window.location.origin : '';
                      const waText = encodeURIComponent(
                        isMr
                          ? `🚨 *तातडीची रक्त गरज (SOS)* | Sahyadri BloodLink\nरक्तगट: *${req.requiredBloodGroup}* (${req.requiredUnits} युनिट)\nरुग्ण: ${req.patientName}\nहॉस्पिटल: ${req.hospitalName}, ${req.city}\nसंपर्क: ${req.contactNumber}\nकृपया त्वरित मदत करा किंवा पुढे शेअर करा! ${shareUrl}`
                          : `🚨 *URGENT BLOOD SOS* | Sahyadri BloodLink\nBlood Group: *${req.requiredBloodGroup}* (${req.requiredUnits} unit${req.requiredUnits > 1 ? 's' : ''})\nPatient: ${req.patientName}\nHospital: ${req.hospitalName}, ${req.city}\nContact: ${req.contactNumber}\nPlease share or reach out immediately! ${shareUrl}`
                      );
                      return (
                        <div
                          key={req.id}
                          className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#111827] truncate">
                              {req.hospitalName}
                            </p>
                            <p className="text-xs text-slate-500 truncate mt-0.5">
                              {req.city} · {req.requiredUnits}{' '}
                              {isMr ? 'युनिट गरज' : `unit${req.requiredUnits > 1 ? 's' : ''} needed`} ·{' '}
                              {req.verified
                                ? isMr
                                  ? 'पडताळणी पूर्ण'
                                  : 'Verified request'
                                : isMr
                                  ? 'पडताळणी प्रलंबित'
                                  : 'Pending verification'}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <a
                              href={`https://wa.me/?text=${waText}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={isMr ? 'WhatsApp वर SOS शेअर करा' : 'Share SOS on WhatsApp'}
                              aria-label={`Share emergency SOS for ${req.hospitalName} on WhatsApp`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 text-[11px] font-semibold hover:bg-emerald-600 hover:text-white hover:border-emerald-600 transition-colors whitespace-nowrap"
                            >
                              <Share2 className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">{isMr ? 'SOS' : 'SOS'}</span>
                            </a>
                            <button
                              type="button"
                              onClick={() => onNavigate('find-donors', req.requiredBloodGroup)}
                              className="px-3 py-1.5 rounded-xl bg-red-50 border border-red-100 font-mono text-xs font-bold text-[#E63946] hover:bg-[#E63946] hover:text-white transition-colors whitespace-nowrap shrink-0 tabular-nums"
                            >
                              {req.requiredBloodGroup}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {isMr
                        ? 'सध्या कोणतीही सक्रिय तातडीची विनंती नाही. इमर्जन्सी पेजवर तुम्ही नवीन विनंती जोडू शकता किंवा WhatsApp वर शेअर करू शकता.'
                        : 'No open hospital emergencies right now. Open the Emergency Board to submit a request or share sample urgent cases on WhatsApp.'}
                    </p>
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onNavigate('emergency')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#111827] text-white text-xs font-semibold hover:bg-[#E63946] transition-colors"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        {isMr ? 'इमर्जन्सी बोर्ड व WhatsApp शेअर पहा' : 'Open Emergency & WhatsApp Share'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate('dashboard')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-[#F8FAFC] text-[#111827] text-xs font-semibold hover:border-[#E63946] transition-colors"
                      >
                        {isMr ? 'डोनर काउंटडाऊन व प्रमाणपत्र' : 'Donor Countdown & Certificate'}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Upcoming Blood Donation Camps Preview */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6">
                <div className="flex items-center justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2">
                    <CalendarDays className="w-4 h-4 text-[#E63946]" />
                    <h3 className="font-display text-base font-bold text-[#111827]">
                      {isMr ? 'आगामी रक्तदान शिबिरे' : 'Upcoming Blood Donation Camps'}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('camps')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#E63946] hover:underline whitespace-nowrap shrink-0"
                  >
                    {isMr ? 'सर्व शिबिरे पहा' : 'View & Post Camps'}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="divide-y divide-slate-100">
                  {(camps.length > 0 ? camps : SAMPLE_BLOOD_CAMPS).slice(0, 2).map((camp) => (
                    <div key={camp.id} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#111827] truncate">{camp.title}</p>
                        <p className="text-xs text-slate-500 truncate mt-0.5">
                          {camp.city} · {camp.timing}
                        </p>
                      </div>
                      <span className="font-mono text-xs font-semibold text-[#E63946] bg-red-50 border border-red-100 px-2.5 py-1 rounded-lg shrink-0 tabular-nums">
                        {camp.campDate}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Interactive Eligibility Self-Check */}
            <div className="lg:col-span-6">
              <EligibilityQuickCheck
                onNavigate={onNavigate}
                onOpenDonationCare={() => setDonationCareOpen(true)}
              />
            </div>
          </div>
        </div>
      </section>

      {/* How BloodBridge Works — Asymmetric Editorial Layout */}
      <section className="py-16 bb-surface-pearl border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#111827] tracking-tight">
              Built around safety, verification, and donor consent
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Every step ensures patient urgency never compromises donor privacy or clinical rigor.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 bg-white border border-slate-200/90 rounded-2xl p-7 flex flex-col justify-between shadow-[0_1px_2px_rgba(17,24,39,0.03)]">
              <div>
                <h3 className="font-display text-lg font-bold text-[#111827]">
                  01. Voluntary Registration & Verification
                </h3>
                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                  Donors register with blood group, coarse area, and last donation date. Sensitive
                  phone numbers stay isolated in encrypted private storage and registrations undergo
                  verification review before appearing in search results.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('register-donor')}
                className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#E63946] hover:underline self-start"
              >
                Register as a Voluntary Donor
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="lg:col-span-3 bg-white border border-slate-200/90 rounded-2xl p-7 flex flex-col justify-between shadow-[0_1px_2px_rgba(17,24,39,0.03)]">
              <div>
                <h3 className="font-display text-lg font-bold text-[#111827]">
                  02. Smart Consent Request
                </h3>
                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                  Families filter by blood group, city, or pincode and send a hospital contact
                  request instead of scraping private numbers.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('find-donors')}
                className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#111827] hover:text-[#E63946] self-start transition-colors"
              >
                Browse Donor Directory
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="lg:col-span-3 bg-[#111827] text-white border border-slate-800 rounded-2xl p-7 flex flex-col justify-between">
              <div>
                <h3 className="font-display text-lg font-bold">
                  03. Clinical Screening First
                </h3>
                <p className="mt-2.5 text-sm text-slate-300 leading-relaxed">
                  When a donor approves a request, both parties coordinate with a licensed blood bank
                  for hemoglobin screening and cross-matching.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-red-300 hover:text-white self-start transition-colors"
              >
                Read Safety Standards
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {nearbyHospitalsOpen && (
        <Suspense fallback={null}>
          <NearbyHospitalsModal
            open={nearbyHospitalsOpen}
            onClose={() => setNearbyHospitalsOpen(false)}
            initialFacilityFilter={nearbyFacilityFilter}
          />
        </Suspense>
      )}
      {healthGuideOpen && (
        <Suspense fallback={null}>
          <HealthGuideModal
            open={healthGuideOpen}
            onClose={() => setHealthGuideOpen(false)}
            onOpenNearbyHospitals={() => openNearby('all')}
          />
        </Suspense>
      )}
      {donationCareOpen && (
        <Suspense fallback={null}>
          <DonationCareGuideModal
            open={donationCareOpen}
            onClose={() => setDonationCareOpen(false)}
            onRegisterClick={() => onNavigate('register-donor')}
          />
        </Suspense>
      )}
    </div>
  );
}
