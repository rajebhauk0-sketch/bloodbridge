import { useMemo, useState } from 'react';
import {
  Building2,
  Droplets,
  Filter,
  HeartPulse,
  Info,
  RotateCcw,
  Search,
  UserPlus,
} from 'lucide-react';
import {
  AVAILABILITY_STATUSES,
  BLOOD_GROUPS,
  BloodGroup,
  DonorPublic,
  FacilityCategory,
  PageRoute,
} from '../types/bloodbridge';
import { SAMPLE_DONORS } from '../data/sampleSeed';
import { DonorCard } from '../components/DonorCard';
import { ContactDonorModal } from '../components/ContactDonorModal';
import { NearbyHospitalsModal } from '../components/NearbyHospitalsModal';
import { HealthGuideModal } from '../components/HealthGuideModal';
import { BloodScreeningWarningBanner } from '../components/BloodScreeningWarningBanner';
import { useLanguage } from '../context/LanguageContext';

interface FindDonorsPageProps {
  donors: DonorPublic[];
  loading: boolean;
  initialBloodGroup?: BloodGroup | '';
  onNavigate: (page: PageRoute) => void;
}

type SortOption = 'newest' | 'bloodGroup' | 'city' | 'recentDonation';

export function FindDonorsPage({
  donors,
  loading,
  initialBloodGroup = '',
  onNavigate,
}: FindDonorsPageProps) {
  const { isMr } = useLanguage();
  const [bloodGroup, setBloodGroup] = useState<string>(initialBloodGroup);
  const [stateFilter, setStateFilter] = useState<string>('');
  const [cityFilter, setCityFilter] = useState<string>('');
  const [areaQuery, setAreaQuery] = useState<string>('');
  const [availabilityFilter, setAvailabilityFilter] = useState<string>('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [previewSample, setPreviewSample] = useState<boolean>(false);
  const [selectedDonor, setSelectedDonor] = useState<DonorPublic | null>(null);
  const [nearbyHospitalsOpen, setNearbyHospitalsOpen] = useState<boolean>(false);
  const [nearbyFacilityFilter, setNearbyFacilityFilter] = useState<'all' | FacilityCategory>('all');
  const [healthGuideOpen, setHealthGuideOpen] = useState<boolean>(false);

  const openNearby = (filter: 'all' | FacilityCategory) => {
    setNearbyFacilityFilter(filter);
    setNearbyHospitalsOpen(true);
  };

  const activeDataset = useMemo(() => {
    if (donors.length > 0) return donors;
    return previewSample ? SAMPLE_DONORS : [];
  }, [donors, previewSample]);

  const statesList = useMemo(
    () => Array.from(new Set(activeDataset.map((d) => d.state))).sort(),
    [activeDataset]
  );

  const citiesList = useMemo(() => {
    const scoped = stateFilter
      ? activeDataset.filter((d) => d.state.toLowerCase() === stateFilter.toLowerCase())
      : activeDataset;
    return Array.from(new Set(scoped.map((d) => d.city))).sort();
  }, [activeDataset, stateFilter]);

  const filteredDonors = useMemo(() => {
    const areaLower = areaQuery.trim().toLowerCase();

    const matches = activeDataset.filter((d) => {
      if (bloodGroup && d.bloodGroup !== bloodGroup) return false;
      if (stateFilter && d.state.toLowerCase() !== stateFilter.toLowerCase()) return false;
      if (cityFilter && d.city.toLowerCase() !== cityFilter.toLowerCase()) return false;
      if (availabilityFilter && d.availabilityStatus !== availabilityFilter) return false;
      if (areaLower) {
        const haystack = `${d.areaLabel} ${d.city} ${d.state} ${d.displayName}`.toLowerCase();
        if (!haystack.includes(areaLower)) return false;
      }
      return true;
    });

    return [...matches].sort((a, b) => {
      if (sortBy === 'bloodGroup') return a.bloodGroup.localeCompare(b.bloodGroup);
      if (sortBy === 'city') return a.city.localeCompare(b.city);
      if (sortBy === 'recentDonation') return a.lastDonationDate.localeCompare(b.lastDonationDate);
      return 0;
    });
  }, [activeDataset, bloodGroup, stateFilter, cityFilter, availabilityFilter, areaQuery, sortBy]);

  const resetFilters = () => {
    setBloodGroup('');
    setStateFilter('');
    setCityFilter('');
    setAreaQuery('');
    setAvailabilityFilter('');
    setSortBy('newest');
  };

  return (
    <div className="bg-transparent min-h-[calc(100vh-4rem)] py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <h1 className="font-display text-3xl font-bold text-[#111827] tracking-tight">
              {isMr ? 'रक्तदाते शोधा' : 'Find Blood Donors'}
            </h1>
            <p className="mt-2 text-sm text-slate-600 max-w-2xl">
              {isMr
                ? 'रक्तगट, राज्य, शहर आणि परिसरानुसार संमती देणारे रक्तदाते शोधा.'
                : 'Filter consenting donors by blood group, state, city, and broad area or pincode. Phone numbers remain protected until a donor approves your request.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 self-start md:self-auto">
            <button
              type="button"
              onClick={() => openNearby('all')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#111827] text-white text-sm font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Building2 className="w-4 h-4 text-[#E63946]" />
              {isMr ? 'जवळचे हॉस्पिटल' : 'Near Your Hospital'}
            </button>
            <button
              type="button"
              onClick={() => openNearby('Blood Bank')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-300 text-[#111827] text-sm font-semibold hover:border-[#E63946] hover:text-[#E63946] transition-colors whitespace-nowrap shrink-0"
            >
              <Droplets className="w-4 h-4 text-[#E63946]" />
              {isMr ? 'जवळचे ब्लड बँक्स' : 'Near Blood Banks'}
            </button>
            <button
              type="button"
              onClick={() => setHealthGuideOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-300 text-[#111827] text-sm font-semibold hover:border-[#E63946] hover:text-[#E63946] transition-colors whitespace-nowrap shrink-0"
            >
              <HeartPulse className="w-4 h-4 text-[#E63946]" />
              {isMr ? 'आजार उपचार व व्यायाम' : 'Disease Care & Exercises'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('register-donor')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E63946] text-white text-sm font-semibold hover:bg-[#d32f3c] transition-colors whitespace-nowrap shrink-0"
            >
              <UserPlus className="w-4 h-4" />
              {isMr ? 'रक्तदाता व्हा' : 'Become a Donor'}
            </button>
          </div>
        </div>

        {/* Empty DB Demo Toggle Banner */}
        {!loading && donors.length === 0 && (
          <div className="mb-6 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Info className="w-5 h-5 text-[#E63946] shrink-0 mt-0.5" />
              <div className="text-sm text-slate-700">
                <span className="font-semibold text-[#111827]">
                  {isMr
                    ? 'सध्या लाईव्ह डेटाबेसमध्ये ० नोंदणीकृत रक्तदाते आहेत.'
                    : 'The live donor database currently has 0 registered donors.'}
                </span>{' '}
                {isMr
                  ? 'तुम्ही नवीन रक्तदाता नोंदणी करू शकता किंवा शोध चाचणीसाठी नमुना माहिती पाहू शकता.'
                  : 'Register a live donor or preview clearly marked sample records to test search and filtering.'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPreviewSample((prev) => !prev)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                previewSample
                  ? 'bg-[#111827] text-white border-[#111827]'
                  : 'bg-slate-50 text-[#111827] border-slate-300 hover:bg-slate-100'
              }`}
            >
              {previewSample
                ? isMr
                  ? 'नमुना माहिती लपवा'
                  : 'Hide Sample Data'
                : isMr
                  ? 'नमुना माहिती पहा (Demo)'
                  : 'Preview Sample Data (Demo)'}
            </button>
          </div>
        )}

        {/* Filter Bar */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 mb-8">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#111827]">
              <Filter className="w-4 h-4 text-[#E63946]" />
              {isMr ? 'शोध आणि फिल्टर्स' : 'Search & Filters'}
            </div>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setNearbyHospitalsOpen(true)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E63946] hover:underline whitespace-nowrap shrink-0"
              >
                <Building2 className="w-3.5 h-3.5" />
                {isMr ? '१० किमीमधील हॉस्पिटल्स शोधा' : 'Find Hospitals Within 10 km'}
              </button>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#E63946] transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {isMr ? 'फिल्टर्स रीसेट करा' : 'Reset Filters'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                {isMr ? 'रक्तगट' : 'Blood Group'}
              </label>
              <select
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#E63946]"
              >
                <option value="">{isMr ? 'सर्व रक्तगट' : 'All Groups'}</option>
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                {isMr ? 'राज्य' : 'State'}
              </label>
              <select
                value={stateFilter}
                onChange={(e) => {
                  setStateFilter(e.target.value);
                  setCityFilter('');
                }}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#E63946]"
              >
                <option value="">{isMr ? 'सर्व राज्ये' : 'All States'}</option>
                {statesList.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                {isMr ? 'शहर' : 'City'}
              </label>
              <select
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#E63946]"
              >
                <option value="">{isMr ? 'सर्व शहरे' : 'All Cities'}</option>
                {citiesList.map((ct) => (
                  <option key={ct} value={ct}>
                    {ct}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                {isMr ? 'परिसर / पिनकोड / नाव' : 'Area / Pincode / Name'}
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={areaQuery}
                  onChange={(e) => setAreaQuery(e.target.value)}
                  placeholder={isMr ? 'उदा. कोथरूड किंवा 411038' : 'e.g., Kothrud or 411038'}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                {isMr ? 'उपलब्धता' : 'Availability'}
              </label>
              <select
                value={availabilityFilter}
                onChange={(e) => setAvailabilityFilter(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#E63946]"
              >
                <option value="">{isMr ? 'कोणतीही स्थिती' : 'Any Status'}</option>
                {AVAILABILITY_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {isMr
                      ? st === 'Available'
                        ? 'उपलब्ध'
                        : st === 'Recently Donated'
                          ? 'अलीकडे रक्तदान केले'
                          : 'अनुपलब्ध'
                      : st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                {isMr ? 'क्रमवारी' : 'Sort By'}
              </label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#E63946]"
              >
                <option value="newest">{isMr ? 'मूळ क्रम' : 'Default Order'}</option>
                <option value="bloodGroup">{isMr ? 'रक्तगट (A–O)' : 'Blood Group (A–O)'}</option>
                <option value="city">{isMr ? 'शहर (A–Z)' : 'City (A–Z)'}</option>
                <option value="recentDonation">
                  {isMr ? 'सर्वाधिक कालावधीपासून उपलब्ध' : 'Longest Since Donation'}
                </option>
              </select>
            </div>
          </div>
        </div>

        {/* Mandatory HIV / TTI Lab Screening Warning for Hospitals */}
        <BloodScreeningWarningBanner variant="hospital" className="mb-6" />

        {/* Results Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 text-sm text-slate-600">
          <span>
            {isMr ? 'एकूण ' : 'Showing '}
            <strong className="text-[#111827] font-mono tabular-nums">{filteredDonors.length}</strong>{' '}
            {isMr
              ? 'रक्तदाते दिसत आहेत'
              : filteredDonors.length === 1
                ? 'donor'
                : 'donors'}
            {donors.length === 0 && previewSample
              ? isMr
                ? ' (नमुना डेटा)'
                : ' (Sample Demo Dataset)'
              : ''}
          </span>
          <span className="text-xs text-slate-500">
            {isMr
              ? 'वैद्यकीय तपासणी व रक्तगट जुळवणी अधिकृत हॉस्पिटल ब्लड बँकेकडूनच तपासावी'
              : 'Medical compatibility must be confirmed by a licensed hospital blood bank'}
          </span>
        </div>

        {/* Donor Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="bg-white border border-slate-200 rounded-2xl p-6 h-56 animate-pulse"
              />
            ))}
          </div>
        ) : filteredDonors.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
            <h2 className="font-display text-lg font-bold text-[#111827]">
              {isMr ? 'जुळणारे रक्तदाते सापडले नाहीत' : 'No matching donors found'}
            </h2>
            <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
              {isMr
                ? 'कृपया काही लोकेशन फिल्टर्स काढून पहा, जवळचे शहर निवडा किंवा तातडीची हॉस्पिटल विनंती नोंदवा.'
                : 'Try clearing one or more location filters, expanding to neighboring cities, or submitting an emergency hospital request.'}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-medium text-[#111827] hover:bg-slate-50"
              >
                {isMr ? 'सर्व फिल्टर्स काढा' : 'Clear All Filters'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('emergency')}
                className="px-4 py-2 rounded-xl bg-[#E63946] text-white text-sm font-semibold hover:bg-[#d32f3c]"
              >
                {isMr ? 'तातडीची विनंती नोंदवा' : 'Submit Emergency Request'}
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredDonors.map((donor) => (
              <DonorCard
                key={donor.id}
                donor={donor}
                onContact={(target) => setSelectedDonor(target)}
              />
            ))}
          </div>
        )}
      </div>

      <ContactDonorModal donor={selectedDonor} onClose={() => setSelectedDonor(null)} />
      <NearbyHospitalsModal
        open={nearbyHospitalsOpen}
        onClose={() => setNearbyHospitalsOpen(false)}
        initialFacilityFilter={nearbyFacilityFilter}
        initialLocation={{
          state: stateFilter,
          city: cityFilter,
          area: areaQuery,
        }}
      />
      <HealthGuideModal
        open={healthGuideOpen}
        onClose={() => setHealthGuideOpen(false)}
        onOpenNearbyHospitals={() => openNearby('all')}
      />
    </div>
  );
}
