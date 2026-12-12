import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Droplets,
  HeartPulse,
  Info,
  Loader2,
  MapPin,
  Phone,
  Search,
  Share2,
  Siren,
} from 'lucide-react';
import {
  BLOOD_GROUPS,
  BloodGroup,
  EmergencyRequest,
  FIELD_LIMITS,
  FacilityCategory,
  NearbyHospital,
  PageRoute,
} from '../types/bloodbridge';
import { SAMPLE_EMERGENCIES } from '../data/sampleSeed';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { createEmergencyRequest } from '../lib/firestoreService';
import { NearbyHospitalsModal } from '../components/NearbyHospitalsModal';
import { HealthGuideModal } from '../components/HealthGuideModal';
import { EmergencyHelplinesStrip } from '../components/EmergencyHelplinesStrip';
import { BloodScreeningWarningBanner } from '../components/BloodScreeningWarningBanner';

interface EmergencyRequestPageProps {
  emergencies: EmergencyRequest[];
  loading: boolean;
  onNavigate: (page: PageRoute, presetBloodGroup?: BloodGroup) => void;
}

export function EmergencyRequestPage({
  emergencies,
  loading,
  onNavigate,
}: EmergencyRequestPageProps) {
  const { user, openAuthModal } = useAuth();
  const { isMr } = useLanguage();

  const [patientName, setPatientName] = useState('');
  const [requiredBloodGroup, setRequiredBloodGroup] = useState<BloodGroup>('O-');
  const [hospitalName, setHospitalName] = useState('');
  const [city, setCity] = useState('');
  const [hospitalAddress, setHospitalAddress] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [requiredUnits, setRequiredUnits] = useState('2');
  const [emergencyDescription, setEmergencyDescription] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const [filterBloodGroup, setFilterBloodGroup] = useState<string>('');
  const [filterCity, setFilterCity] = useState<string>('');
  const [previewSample, setPreviewSample] = useState<boolean>(false);
  const [nearbyHospitalsOpen, setNearbyHospitalsOpen] = useState<boolean>(false);
  const [nearbyFacilityFilter, setNearbyFacilityFilter] = useState<'all' | FacilityCategory>('all');
  const [healthGuideOpen, setHealthGuideOpen] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const openNearby = (filter: 'all' | FacilityCategory) => {
    setNearbyFacilityFilter(filter);
    setNearbyHospitalsOpen(true);
  };

  const buildSosMessage = (item: EmergencyRequest) => {
    const shareUrl = typeof window !== 'undefined' ? window.location.origin : '';
    if (isMr) {
      return `🚨 *तातडीची रक्त गरज (SOS)* | Sahyadri BloodLink\nरुग्ण: ${item.patientName}\nरक्तगट: *${item.requiredBloodGroup}* (${item.requiredUnits} युनिट)\nहॉस्पिटल: ${item.hospitalName}, ${item.city}\nपत्ता: ${item.hospitalAddress}\nसंपर्क: ${item.contactNumber}\nकृपया त्वरित मदत करा किंवा ही माहिती पुढे शेअर करा!${shareUrl ? `\n${shareUrl}` : ''}`;
    }
    return `🚨 *URGENT BLOOD SOS* | Sahyadri BloodLink\nPatient: ${item.patientName}\nBlood Group: *${item.requiredBloodGroup}* (${item.requiredUnits} unit${item.requiredUnits > 1 ? 's' : ''})\nHospital: ${item.hospitalName}, ${item.city}\nAddress: ${item.hospitalAddress}\nContact: ${item.contactNumber}\nPlease share or reach out immediately!${shareUrl ? `\n${shareUrl}` : ''}`;
  };

  const handleCopyRequest = (item: EmergencyRequest) => {
    const text = buildSosMessage(item);
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedId(item.id);
      window.setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 2000);
    }).catch(() => {});
  };

  const activeList = useMemo(() => {
    const source = emergencies.length > 0 ? emergencies : previewSample ? SAMPLE_EMERGENCIES : [];
    return source.filter((item) => {
      if (filterBloodGroup && item.requiredBloodGroup !== filterBloodGroup) return false;
      if (filterCity && !item.city.toLowerCase().includes(filterCity.trim().toLowerCase())) {
        return false;
      }
      return true;
    });
  }, [emergencies, previewSample, filterBloodGroup, filterCity]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!user) {
      openAuthModal('signin');
      return;
    }

    const units = Number(requiredUnits);
    if (!Number.isInteger(units) || units < FIELD_LIMITS.UNITS_MIN || units > FIELD_LIMITS.UNITS_MAX) {
      setError(
        isMr
          ? `आवश्यक युनिट्स ${FIELD_LIMITS.UNITS_MIN} ते ${FIELD_LIMITS.UNITS_MAX} दरम्यान असावीत.`
          : `Required units must be between ${FIELD_LIMITS.UNITS_MIN} and ${FIELD_LIMITS.UNITS_MAX}.`
      );
      return;
    }

    if (
      patientName.trim().length < 2 ||
      hospitalName.trim().length < 2 ||
      city.trim().length < 2 ||
      hospitalAddress.trim().length < 4 ||
      contactNumber.trim().length < 7 ||
      emergencyDescription.trim().length < 5
    ) {
      setError(
        isMr
          ? 'कृपया रुग्ण आणि हॉस्पिटलची सर्व आवश्यक माहिती भरा.'
          : 'Please complete all emergency hospital and patient fields.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const id = await createEmergencyRequest(user.uid, {
        patientName,
        requiredBloodGroup,
        hospitalName,
        city,
        hospitalAddress,
        contactNumber,
        requiredUnits: units,
        emergencyDescription,
      });
      setSubmittedId(id);
      setPatientName('');
      setHospitalName('');
      setCity('');
      setHospitalAddress('');
      setContactNumber('');
      setRequiredUnits('2');
      setEmergencyDescription('');
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : isMr
            ? 'तातडीची विनंती नोंदवता आली नाही.'
            : 'Unable to submit emergency request.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-transparent min-h-[calc(100vh-4rem)] py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Red-Themed Emergency Alert Banner */}
        <div className="rounded-2xl bg-gradient-to-r from-[#E63946] to-[#B91C1C] text-white p-6 sm:p-8 mb-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-red-100 mb-2">
                <Siren className="w-4 h-4" />
                {isMr ? 'तातडीचे रक्त समन्वय' : 'Urgent Blood Coordination'}
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                {isMr ? 'तातडीची रक्त विनंती (Emergency)' : 'Emergency Blood Request'}
              </h1>
              <p className="mt-2 text-sm text-red-50 leading-relaxed">
                {isMr
                  ? 'तातडीच्या रक्तासाठी हॉस्पिटलशी संबंधित विनंती नोंदवा. महत्त्वाचे: विनंती नोंदवल्याने Sahyadri BloodLink नेटवर्कला सूचना मिळते, परंतु नेहमी अधिकृत ब्लड बँक व आपत्कालीन वैद्यकीय सेवेशी संपर्क सुरू ठेवा.'
                  : 'Submit a hospital-anchored request for urgent blood units. Important: submitting a request alerts the Sahyadri BloodLink network and does not guarantee immediate blood availability. Always coordinate simultaneously with licensed hospital blood banks and emergency medical services.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 self-start lg:self-center">
              <button
                type="button"
                onClick={() => openNearby('all')}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-[#111827] text-white text-sm font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                <Building2 className="w-4 h-4 text-[#E63946]" />
                {isMr ? 'जवळचे हॉस्पिटल (10 km)' : 'Near Your Hospital (10 km)'}
              </button>
              <button
                type="button"
                onClick={() => openNearby('Blood Bank')}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white/15 border border-white/30 text-white text-sm font-semibold hover:bg-white/25 transition-colors whitespace-nowrap shrink-0"
              >
                <Droplets className="w-4 h-4" />
                {isMr ? 'जवळचे ब्लड बँक्स' : 'Near Blood Banks'}
              </button>
              <button
                type="button"
                onClick={() => setHealthGuideOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white/15 border border-white/30 text-white text-sm font-semibold hover:bg-white/25 transition-colors whitespace-nowrap shrink-0"
              >
                <HeartPulse className="w-4 h-4" />
                {isMr ? 'आजार उपचार व व्यायाम' : 'Disease Care & Exercises'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('find-donors', requiredBloodGroup)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-[#111827] text-sm font-semibold hover:bg-red-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Search className="w-4 h-4 text-[#E63946]" />
                {isMr ? `${requiredBloodGroup} रक्तदाता शोधा` : `Search ${requiredBloodGroup} Donors Now`}
              </button>
            </div>
          </div>
        </div>

        {/* 108 / 104 / 102 / 112 Emergency Helplines */}
        <div className="mb-6">
          <EmergencyHelplinesStrip />
        </div>

        {/* Mandatory HIV / TTI Lab Screening Warning for Hospitals */}
        <BloodScreeningWarningBanner variant="hospital" className="mb-8" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Emergency Form */}
          <div className="lg:col-span-5 bg-white border border-red-200 rounded-2xl p-6 sm:p-7">
            <h2 className="font-display text-xl font-bold text-[#111827]">
              {isMr ? 'हॉस्पिटल रक्त विनंती नोंदवा' : 'Submit Hospital Request'}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {isMr
                ? 'हॉस्पिटल ब्लड बँक डेस्क किंवा कुटुंबातील संपर्क क्रमांक द्या.'
                : 'Use a hospital blood bank desk or family coordinator contact line.'}
            </p>

            {!user && (
              <div className="mt-4 p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-center justify-between gap-3">
                <span className="text-xs text-[#111827]">
                  {isMr
                    ? 'पडताळणीकृत तातडीची विनंती नोंदवण्यासाठी साइन इन आवश्यक आहे.'
                    : 'Sign in required to submit verified emergency requests.'}
                </span>
                <button
                  type="button"
                  onClick={() => openAuthModal('signin')}
                  className="px-3 py-1.5 rounded-lg bg-[#E63946] text-white text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  {isMr ? 'साइन इन' : 'Sign In'}
                </button>
              </div>
            )}

            {submittedId && (
              <div className="mt-4 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">
                    {isMr ? 'तातडीची रक्त विनंती बोर्डवर प्रसिद्ध झाली!' : 'Emergency request published to the board.'}
                  </p>
                  <p className="mt-1 text-emerald-800">
                    {isMr
                      ? 'तुम्ही थेट जुळणारे रक्तदाते शोधू शकता किंवा रक्त मिळाल्यावर युजर डॅशबोर्डवरून ही विनंती पूर्ण झाली म्हणून नोंदवू शकता.'
                      : 'You can also search matching donors directly or mark this request fulfilled in your User Dashboard once units are secured.'}
                  </p>
                </div>
              </div>
            )}

            {error && (
              <div className="mt-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isMr ? 'रुग्णाचे नाव *' : 'Patient Name *'}
                </label>
                <input
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.NAME_MAX}
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  placeholder={isMr ? 'रुग्णाचे पूर्ण नाव' : 'Patient full name'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {isMr ? 'आवश्यक रक्तगट *' : 'Required Blood Group *'}
                  </label>
                  <select
                    value={requiredBloodGroup}
                    onChange={(e) => setRequiredBloodGroup(e.target.value as BloodGroup)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-mono font-bold text-[#E63946] bg-white focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                  >
                    {BLOOD_GROUPS.map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {isMr ? 'आवश्यक युनिट्स *' : 'Required Units *'}
                  </label>
                  <input
                    type="number"
                    required
                    min={FIELD_LIMITS.UNITS_MIN}
                    max={FIELD_LIMITS.UNITS_MAX}
                    value={requiredUnits}
                    onChange={(e) => setRequiredUnits(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {isMr ? 'हॉस्पिटलचे नाव *' : 'Hospital Name *'}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.HOSPITAL_MAX}
                    value={hospitalName}
                    onChange={(e) => setHospitalName(e.target.value)}
                    placeholder={isMr ? 'उदा. दीनानाथ मंगेशकर हॉस्पिटल' : 'e.g., Jehangir Hospital'}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {isMr ? 'शहर *' : 'City *'}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.CITY_MAX}
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder={isMr ? 'उदा. पुणे' : 'e.g., Pune'}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <span className="text-[11px] text-slate-500">
                  {isMr
                    ? '१० किमीमधील सरकारी / खाजगी हॉस्पिटल्स तपासायची का?'
                    : 'Need to check Government / Private hospitals within 10 km?'}
                </span>
                <button
                  type="button"
                  onClick={() => setNearbyHospitalsOpen(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E63946] hover:underline whitespace-nowrap shrink-0"
                >
                  <Building2 className="w-3.5 h-3.5" />
                  {isMr ? 'जवळची हॉस्पिटल्स' : 'Near Hospitals'}
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isMr ? 'हॉस्पिटलचा पत्ता *' : 'Hospital Address *'}
                </label>
                <input
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.ADDRESS_MAX}
                  value={hospitalAddress}
                  onChange={(e) => setHospitalAddress(e.target.value)}
                  placeholder={isMr ? 'रस्ता, वॉर्ड / ब्लड बँक विभाग' : 'Hospital street, ward / blood bank floor'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isMr ? 'हॉस्पिटल / समन्वयक संपर्क क्रमांक *' : 'Hospital / Coordinator Contact Number *'}
                </label>
                <input
                  type="tel"
                  required
                  maxLength={FIELD_LIMITS.MOBILE_MAX}
                  value={contactNumber}
                  onChange={(e) => setContactNumber(e.target.value)}
                  placeholder="+91 20 1234 5678"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isMr ? 'तातडीची अधिक माहिती *' : 'Emergency Description *'}
                </label>
                <textarea
                  required
                  rows={3}
                  maxLength={FIELD_LIMITS.DESCRIPTION_MAX}
                  value={emergencyDescription}
                  onChange={(e) => setEmergencyDescription(e.target.value)}
                  placeholder={
                    isMr
                      ? 'रक्ताचा घटक (संपूर्ण रक्त, प्लेटलेट्स इ.), शस्त्रक्रियेची वेळ आणि ब्लड बँक सूचना लिहा.'
                      : 'Specify blood component (whole blood, packed RBC, platelets), surgery window, and blood bank counter instructions.'
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#E63946] text-white text-sm font-semibold hover:bg-[#d32f3c] disabled:opacity-60 transition-colors"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {isMr ? 'विनंती पाठवत आहे...' : 'Submitting Request...'}
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-4 h-4" />
                    {isMr ? 'तातडीची विनंती नोंदवा' : 'Submit Emergency Request'}
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Live Emergency Requests Feed */}
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-white border border-slate-200 rounded-2xl p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#111827]">
                    {isMr ? 'सक्रिय तातडीच्या विनंत्या' : 'Active Emergency Requests'}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {isMr
                      ? 'तातडीने रक्तदात्यांच्या मदतीची आवश्यकता असलेल्या हॉस्पिटल विनंत्या'
                      : 'Hospital blood requests requiring cross-matched donor support'}
                  </p>
                </div>

                {!loading && emergencies.length === 0 && (
                  <button
                    type="button"
                    onClick={() => setPreviewSample((prev) => !prev)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                      previewSample
                        ? 'bg-[#111827] text-white border-[#111827]'
                        : 'bg-slate-50 text-[#111827] border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    {previewSample
                      ? isMr
                        ? 'नमुना विनंत्या लपवा'
                        : 'Hide Sample Cases'
                      : isMr
                        ? 'नमुना विनंत्या पहा (Demo)'
                        : 'Preview Sample Cases (Demo)'}
                  </button>
                )}
              </div>

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={filterBloodGroup}
                  onChange={(e) => setFilterBloodGroup(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                >
                  <option value="">{isMr ? 'सर्व रक्तगट' : 'All Blood Groups'}</option>
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={filterCity}
                  onChange={(e) => setFilterCity(e.target.value)}
                  placeholder={isMr ? 'शहरानुसार शोधा...' : 'Filter by city...'}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                />
              </div>
            </div>

            {loading ? (
              <div className="space-y-4">
                {Array.from({ length: 3 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="bg-white border border-slate-200 rounded-2xl p-6 h-40 animate-pulse"
                  />
                ))}
              </div>
            ) : activeList.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
                <Info className="w-6 h-6 text-slate-400 mx-auto mb-2" />
                <h3 className="font-display text-base font-bold text-[#111827]">
                  {isMr
                    ? 'फिल्टरनुसार कोणतीही तातडीची विनंती आढळली नाही'
                    : 'No active emergency requests match your filters'}
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  {isMr
                    ? 'डावीकडून नवीन तातडीची विनंती नोंदवा किंवा वरील बटणावरून नमुना विनंत्या पहा.'
                    : 'Submit a hospital emergency request on the left or preview clearly marked sample cases.'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {activeList.map((item) => (
                  <article
                    key={item.id}
                    className="bg-white border border-slate-200 rounded-2xl p-6"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="font-display text-lg font-bold text-[#111827]">
                          {item.patientName}
                        </h3>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                          <span className="font-semibold text-[#E63946] capitalize">
                            {isMr && item.status === 'active' ? 'सक्रिय' : item.status}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {item.requiredUnits}{' '}
                            {isMr
                              ? 'युनिट आवश्यक'
                              : `${item.requiredUnits === 1 ? 'unit' : 'units'} needed`}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {item.verified
                              ? isMr
                                ? 'पडताळणी पूर्ण'
                                : 'Verified Request'
                              : isMr
                                ? 'पडताळणी प्रलंबित'
                                : 'Pending Verification'}
                          </span>
                          {item.isSample && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-medium text-slate-600">
                                {isMr ? 'नमुना माहिती' : 'Sample Data'}
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="w-12 h-12 rounded-xl bg-red-50 border border-red-100 flex items-center justify-center shrink-0">
                        <span className="font-mono text-base font-bold text-[#E63946]">
                          {item.requiredBloodGroup}
                        </span>
                      </div>
                    </div>

                    <p className="mt-3 text-sm text-slate-700 leading-relaxed">
                      {item.emergencyDescription}
                    </p>

                    <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600">
                      <div className="flex items-start gap-2">
                        <Building2 className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                        <div>
                          <div className="font-semibold text-[#111827]">{item.hospitalName}</div>
                          <div>{item.hospitalAddress}</div>
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                          <span className="font-medium text-[#111827]">{item.city}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                          <span className="font-mono text-[#111827] tabular-nums">
                            {item.contactNumber}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-end gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleCopyRequest(item)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:border-slate-300 transition-colors whitespace-nowrap shrink-0"
                      >
                        {copiedId === item.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            {isMr ? 'SOS कॉपी झाले' : 'SOS Copied'}
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            {isMr ? 'SOS संदेश कॉपी करा' : 'Copy SOS Card'}
                          </>
                        )}
                      </button>

                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(buildSosMessage(item))}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        {isMr ? 'WhatsApp SOS शेअर' : 'Share SOS on WhatsApp'}
                      </a>

                      <button
                        type="button"
                        onClick={() => onNavigate('find-donors', item.requiredBloodGroup)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#111827] text-white text-xs font-semibold hover:bg-[#E63946] transition-colors whitespace-nowrap shrink-0"
                      >
                        <Search className="w-3.5 h-3.5" />
                        {isMr
                          ? `${item.requiredBloodGroup} रक्तदाते शोधा`
                          : `Find ${item.requiredBloodGroup} Donors`}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <NearbyHospitalsModal
        open={nearbyHospitalsOpen}
        onClose={() => setNearbyHospitalsOpen(false)}
        initialFacilityFilter={nearbyFacilityFilter}
        initialLocation={{
          city: city || filterCity,
          area: hospitalAddress,
        }}
        onSelectHospital={(hospital: NearbyHospital) => {
          setHospitalName(hospital.name);
          setHospitalAddress(hospital.address);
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
