import React, { useState } from 'react';
import { Building2, CheckCircle2, HeartPulse, Loader2, MessageCircle, Phone, ShieldCheck, UserCheck } from 'lucide-react';
import {
  AVAILABILITY_STATUSES,
  AvailabilityStatus,
  BLOOD_GROUPS,
  BloodGroup,
  DonorContactPreference,
  FIELD_LIMITS,
  PageRoute,
} from '../types/bloodbridge';
import { INDIA_STATES_CITIES } from '../data/sampleSeed';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { registerDonor } from '../lib/firestoreService';
import { NearbyHospitalsModal } from '../components/NearbyHospitalsModal';
import { DonationCareGuideModal } from '../components/DonationCareGuideModal';
import { BloodScreeningWarningBanner } from '../components/BloodScreeningWarningBanner';

interface RegisterDonorPageProps {
  onNavigate: (page: PageRoute) => void;
}

export function RegisterDonorPage({ onNavigate }: RegisterDonorPageProps) {
  const { user, openAuthModal } = useAuth();
  const { isMr } = useLanguage();

  const [fullName, setFullName] = useState(user?.displayName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [mobileNumber, setMobileNumber] = useState('');
  const [useSameDonationNumber, setUseSameDonationNumber] = useState(true);
  const [donationContactNumber, setDonationContactNumber] = useState('');
  const [contactPreference, setContactPreference] = useState<DonorContactPreference>('whatsapp_and_call');
  const [age, setAge] = useState('26');
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>('O+');
  const [state, setState] = useState('Maharashtra');
  const [city, setCity] = useState('Pune');
  const [area, setArea] = useState('');
  const [pincode, setPincode] = useState('');
  const [lastDonationDate, setLastDonationDate] = useState('2026-06-01');
  const [availabilityStatus, setAvailabilityStatus] = useState<AvailabilityStatus>('Available');
  const [consentToContact, setConsentToContact] = useState(true);
  const [infectionFreeAck, setInfectionFreeAck] = useState(false);
  const [medicalAck, setMedicalAck] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdId, setCreatedId] = useState<string | null>(null);
  const [nearbyHospitalsOpen, setNearbyHospitalsOpen] = useState(false);
  const [donationCareOpen, setDonationCareOpen] = useState(false);

  const suggestedCities = INDIA_STATES_CITIES[state] || [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!user) {
      openAuthModal('signup');
      return;
    }

    const parsedAge = Number(age);
    if (!Number.isInteger(parsedAge) || parsedAge < FIELD_LIMITS.AGE_MIN || parsedAge > FIELD_LIMITS.AGE_MAX) {
      setError(`Eligible donor age must be between ${FIELD_LIMITS.AGE_MIN} and ${FIELD_LIMITS.AGE_MAX} years.`);
      return;
    }

    const cleanMobile = mobileNumber.trim();
    if (cleanMobile.length < FIELD_LIMITS.MOBILE_MIN || !/^[+\d\s()-]{7,20}$/.test(cleanMobile)) {
      setError(
        isMr
          ? 'कृपया ७ ते २० अंकांचा वैध मोबाईल नंबर लिहा.'
          : 'Please enter a valid 7 to 20 character mobile number.'
      );
      return;
    }

    const cleanDonationContact = (useSameDonationNumber ? cleanMobile : donationContactNumber).trim();
    if (
      cleanDonationContact.length < FIELD_LIMITS.MOBILE_MIN ||
      !/^[+\d\s()-]{7,20}$/.test(cleanDonationContact)
    ) {
      setError(
        isMr
          ? 'कृपया रक्तदानासाठी वैध संपर्क / WhatsApp नंबर लिहा.'
          : 'Please enter a valid 7 to 20 character blood donation contact number.'
      );
      return;
    }

    if (fullName.trim().length < 2 || state.trim().length < 2 || city.trim().length < 2 || area.trim().length < 2) {
      setError('Please complete all required name and regional location fields.');
      return;
    }

    if (pincode.trim().length < FIELD_LIMITS.PINCODE_MIN || pincode.trim().length > FIELD_LIMITS.PINCODE_MAX) {
      setError('Please enter a valid area pincode.');
      return;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(lastDonationDate)) {
      setError('Please select a valid Last Donation Date.');
      return;
    }

    if (!consentToContact) {
      setError(
        isMr
          ? 'रक्तदाता यादीत तुमचा परिसर दाखवण्यासाठी कृपया संमती बॉक्सवर खूण करा.'
          : 'Please check the consent box to list your coarse area in the donor finder.'
      );
      return;
    }

    if (!infectionFreeAck) {
      setError(
        isMr
          ? 'नोंदणीसाठी HIV, Hepatitis B/C किंवा रक्तजन्य संसर्ग नसल्याची व पूर्व-तपासणी संमतीची घोषणा आवश्यक आहे.'
          : 'Please confirm that you do not have HIV, Hepatitis B/C, Syphilis, or other blood-borne infections and consent to pre-donation lab screening.'
      );
      return;
    }

    if (!medicalAck) {
      setError(
        isMr
          ? 'रक्तदानापूर्वी पात्र वैद्यकीय डॉक्टरांकडून अंतिम तपासणी आवश्यक असल्याचे कृपया मान्य करा.'
          : 'Please acknowledge that final medical eligibility is confirmed by qualified healthcare professionals.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const id = await registerDonor(user.uid, {
        fullName,
        email: email || user.email || '',
        mobileNumber: cleanMobile,
        donationContactNumber: cleanDonationContact,
        contactPreference,
        age: parsedAge,
        bloodGroup,
        state,
        city,
        area,
        pincode,
        lastDonationDate,
        availabilityStatus,
        consentToContact,
      });
      setCreatedId(id);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to save donor registration.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-transparent min-h-[calc(100vh-4rem)] py-10">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="font-display text-3xl font-bold text-[#111827] tracking-tight">
            {isMr ? 'रक्तदाता नोंदणी' : 'Donor Registration'}
          </h1>
          <p className="mt-2 text-sm text-slate-600 max-w-2xl">
            {isMr
              ? 'Sahyadri BloodLink स्वयंसेवी रक्तदाता नेटवर्कमध्ये सहभागी व्हा. तुमचा मोबाईल नंबर, ईमेल आणि अचूक पिनकोड खाजगी ठेवले जातात आणि सार्वजनिकरीत्या दिसत नाहीत.'
              : 'Join the voluntary Sahyadri BloodLink donor network. Your mobile number, email, and exact pincode are stored privately and never displayed publicly.'}
          </p>
        </div>

        {createdId ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-700 mb-4">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h2 className="font-display text-2xl font-bold text-[#111827]">
              {isMr ? 'रक्तदाता म्हणून नोंदणी केल्याबद्दल धन्यवाद!' : 'Thank you for registering as a donor'}
            </h2>
            <p className="mt-2 text-sm text-slate-600 max-w-lg mx-auto">
              {isMr ? (
                <>
                  तुमचे रक्तदाता प्रोफाइल जतन झाले असून <strong>पडताळणी प्रलंबित</strong> स्थितीत आहे.
                  तुम्ही युजर डॅशबोर्डवरून कधीही उपलब्धता बदलू शकता किंवा आलेल्या संपर्क विनंत्या स्वीकारू शकता.
                </>
              ) : (
                <>
                  Your donor profile is saved and marked <strong>Pending Verification</strong> for
                  quality review. You can manage your availability status or approve incoming contact
                  requests anytime in your User Dashboard.
                </>
              )}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="px-5 py-2.5 rounded-xl bg-[#111827] text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
              >
                {isMr ? 'युजर डॅशबोर्ड उघडा' : 'Open User Dashboard'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('find-donors')}
                className="px-5 py-2.5 rounded-xl border border-slate-300 text-sm font-medium text-[#111827] hover:bg-slate-50 transition-colors"
              >
                {isMr ? 'रक्तदाता यादी पहा' : 'View Donor Directory'}
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
            {!user && (
              <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-sm text-[#111827]">
                  {isMr
                    ? 'तुमचे रक्तदाता प्रोफाइल डॅशबोर्डशी सुरक्षितपणे जोडण्यासाठी आधी Google खात्याने साइन इन करा.'
                    : 'Sign in with your Google account first so your donor profile is securely linked to your dashboard.'}
                </p>
                <button
                  type="button"
                  onClick={() => openAuthModal('signup')}
                  className="px-4 py-2 rounded-xl bg-[#E63946] text-white text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  {isMr ? 'साइन इन / जॉईन' : 'Sign In / Join'}
                </button>
              </div>
            )}

            {error && (
              <div className="mb-6 p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
                {error}
              </div>
            )}

            <BloodScreeningWarningBanner variant="donor-exclusion" className="mb-6" />

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {isMr ? 'पूर्ण नाव *' : 'Full Name *'}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.NAME_MAX}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={isMr ? 'उदा. आरव कुलकर्णी' : 'e.g., Aarav Kulkarni'}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {isMr ? 'ईमेल पत्ता *' : 'Email Address *'}
                  </label>
                  <input
                    type="email"
                    required
                    maxLength={FIELD_LIMITS.EMAIL_MAX}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="donor@example.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {isMr ? 'मोबाईल नंबर (गोपनीय ठेवला जाईल) *' : 'Mobile Number (Kept Private) *'}
                  </label>
                  <input
                    type="tel"
                    required
                    maxLength={FIELD_LIMITS.MOBILE_MAX}
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {isMr ? 'वय (१८–६५) *' : 'Age (18–65) *'}
                    </label>
                    <input
                      type="number"
                      required
                      min={FIELD_LIMITS.AGE_MIN}
                      max={FIELD_LIMITS.AGE_MAX}
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {isMr ? 'रक्तगट *' : 'Blood Group *'}
                    </label>
                    <select
                      value={bloodGroup}
                      onChange={(e) => setBloodGroup(e.target.value as BloodGroup)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-mono font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                    >
                      {BLOOD_GROUPS.map((bg) => (
                        <option key={bg} value={bg}>
                          {bg}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Blood Donation Contact Number & Preference Option */}
                <div className="sm:col-span-2 rounded-2xl bg-[#F8FAFC] border border-slate-200 p-4 sm:p-5 space-y-4">
                  <div>
                    <p className="text-xs font-bold text-[#111827]">
                      {isMr
                        ? 'रक्तदानासाठी संपर्क क्रमांक (WhatsApp / कॉल) निवडा *'
                        : 'Blood Donation Contact Number Option *'}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {isMr
                        ? 'तातडीच्या रक्तदानासाठी हॉस्पिटलने किंवा अ‍ॅडमिनने तुमच्या कोणत्या नंबरवर संपर्क साधावा ते निवडा.'
                        : 'Choose which number should be used when hospitals or coordinators reach out for blood donation.'}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setUseSameDonationNumber(true)}
                      className={`px-3.5 py-2.5 rounded-xl border text-left text-xs font-semibold transition-colors ${
                        useSameDonationNumber
                          ? 'bg-[#111827] text-white border-[#111827]'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {isMr
                        ? 'वरचाच मोबाईल नंबर रक्तदानासाठी वापरा'
                        : 'Use primary mobile number above'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setUseSameDonationNumber(false)}
                      className={`px-3.5 py-2.5 rounded-xl border text-left text-xs font-semibold transition-colors ${
                        !useSameDonationNumber
                          ? 'bg-[#E63946] text-white border-[#E63946]'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {isMr
                        ? 'रक्तदानासाठी वेगळा WhatsApp / संपर्क नंबर द्या'
                        : 'Use a separate Blood Donation / WhatsApp number'}
                    </button>
                  </div>

                  {!useSameDonationNumber && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        {isMr
                          ? 'रक्तदानाचा संपर्क / WhatsApp नंबर *'
                          : 'Dedicated Blood Donation / WhatsApp Number *'}
                      </label>
                      <input
                        type="tel"
                        required
                        maxLength={FIELD_LIMITS.MOBILE_MAX}
                        value={donationContactNumber}
                        onChange={(e) => setDonationContactNumber(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {isMr ? 'संपर्क करण्याचे प्राधान्य' : 'Preferred Contact Channel'}
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {(
                        [
                          {
                            id: 'whatsapp_and_call',
                            labelEn: 'WhatsApp & Call',
                            labelMr: 'WhatsApp + कॉल दोन्ही',
                            icon: MessageCircle,
                          },
                          {
                            id: 'whatsapp_only',
                            labelEn: 'WhatsApp Only',
                            labelMr: 'फक्त WhatsApp',
                            icon: MessageCircle,
                          },
                          {
                            id: 'call_only',
                            labelEn: 'Phone Call Only',
                            labelMr: 'फक्त फोन कॉल',
                            icon: Phone,
                          },
                        ] as const
                      ).map((opt) => {
                        const Icon = opt.icon;
                        const active = contactPreference === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setContactPreference(opt.id)}
                            className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                              active
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                            {isMr ? opt.labelMr : opt.labelEn}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {isMr ? 'राज्य *' : 'State *'}
                  </label>
                  <input
                    type="text"
                    required
                    list="bb-states-list"
                    maxLength={FIELD_LIMITS.STATE_MAX}
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    placeholder={isMr ? 'उदा. Maharashtra' : 'e.g., Maharashtra'}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                  />
                  <datalist id="bb-states-list">
                    {Object.keys(INDIA_STATES_CITIES).map((st) => (
                      <option key={st} value={st} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {isMr ? 'शहर *' : 'City *'}
                  </label>
                  <input
                    type="text"
                    required
                    list="bb-cities-list"
                    maxLength={FIELD_LIMITS.CITY_MAX}
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder={isMr ? 'उदा. Pune' : 'e.g., Pune'}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                  />
                  <datalist id="bb-cities-list">
                    {suggestedCities.map((ct) => (
                      <option key={ct} value={ct} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {isMr ? 'परिसर / विभाग *' : 'Neighborhood / Broad Area *'}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={60}
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    placeholder={isMr ? 'उदा. कोथरूड (अचूक घरचा पत्ता नको)' : 'e.g., Kothrud (no exact street address)'}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {isMr ? 'पिनकोड *' : 'Pincode *'}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.PINCODE_MAX}
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    placeholder="e.g., 411038"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                  />
                </div>

                <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F8FAFC] border border-slate-200 px-4 py-3">
                  <span className="text-xs text-slate-600">
                    {isMr
                      ? '१० किमी मधील हॉस्पिटल्स/ब्लड बँक्स पहा किंवा रक्तदानापूर्वी व नंतरची काळजी वाचा.'
                      : 'Check hospitals/blood banks within 10 km or review pre & post donation care tips.'}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setDonationCareOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-[#111827] text-xs font-semibold hover:border-[#E63946] hover:text-[#E63946] transition-colors whitespace-nowrap shrink-0"
                    >
                      <HeartPulse className="w-3.5 h-3.5 text-[#E63946]" />
                      {isMr ? 'रक्तदान काळजी व पात्रता' : 'Pre & Post Donation Care'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setNearbyHospitalsOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#111827] text-white text-xs font-semibold hover:bg-[#E63946] transition-colors whitespace-nowrap shrink-0"
                    >
                      <Building2 className="w-3.5 h-3.5" />
                      {isMr ? 'जवळचे हॉस्पिटल (10 km)' : 'Near Your Hospital (10 km)'}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {isMr ? 'शेवटच्या रक्तदानाची तारीख *' : 'Last Donation Date *'}
                  </label>
                  <input
                    type="date"
                    required
                    value={lastDonationDate}
                    onChange={(e) => setLastDonationDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {isMr ? 'उपलब्धता स्थिती *' : 'Availability Status *'}
                  </label>
                  <select
                    value={availabilityStatus}
                    onChange={(e) => setAvailabilityStatus(e.target.value as AvailabilityStatus)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                  >
                    {AVAILABILITY_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {isMr
                          ? st === 'Available'
                            ? 'रक्तदानास उपलब्ध'
                            : st === 'Recently Donated'
                              ? 'अलीकडेच रक्तदान केले'
                              : 'सध्या अनुपलब्ध'
                          : st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 space-y-3">
                <label className="flex items-start gap-3 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={consentToContact}
                    onChange={(e) => setConsentToContact(e.target.checked)}
                    className="mt-1 w-4 h-4 rounded border-slate-300 text-[#E63946] focus:ring-[#E63946]"
                  />
                  <span>
                    {isMr
                      ? 'फक्त माझा शहर आणि परिसर रक्तदाता यादीत दाखवावा जेणेकरून गरजू कुटुंबे संपर्क विनंती पाठवू शकतील. मी स्पष्ट मंजुरी दिल्याशिवाय माझा फोन नंबर कोणालाही दिसणार नाही.'
                      : 'List my coarse area (city + neighborhood only) in the donor finder so hospitals and families can send contact requests. My phone number remains hidden unless I explicitly approve a request.'}
                  </span>
                </label>

                <label className="flex items-start gap-3 text-sm text-red-950 bg-red-50/70 border border-red-200 rounded-xl p-3.5 cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={infectionFreeAck}
                    onChange={(e) => setInfectionFreeAck(e.target.checked)}
                    className="mt-1 w-4 h-4 rounded border-red-300 text-[#E63946] focus:ring-[#E63946]"
                  />
                  <span>
                    {isMr
                      ? 'मी घोषित करतो/करते की मला HIV/AIDS, Hepatitis B/C, Syphilis किंवा कोणताही रक्तजन्य संसर्ग नाही. रक्तदानापूर्वी हॉस्पिटल ब्लड बँकेत होणाऱ्या अनिवार्य HIV व TTI तपासणीस माझी संमती आहे.'
                      : 'I confirm that I do not have HIV/AIDS, Hepatitis B/C, Syphilis, or any known blood-borne infection, and I consent to mandatory hospital HIV & TTI screening before donating.'}
                  </span>
                </label>

                <label className="flex items-start gap-3 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={medicalAck}
                    onChange={(e) => setMedicalAck(e.target.checked)}
                    className="mt-1 w-4 h-4 rounded border-slate-300 text-[#E63946] focus:ring-[#E63946]"
                  />
                  <span>
                    {isMr
                      ? 'रक्तदानापूर्वी पात्रता, वैद्यकीय तपासणी आणि रक्तगट जुळवणी ही नेहमी पात्र वैद्यकीय डॉक्टरांकडूनच तपासली जाईल याची मला जाणीव आहे.'
                      : 'I understand that donor eligibility, medical fitness, and blood compatibility must always be verified by qualified medical professionals prior to donation.'}
                  </span>
                </label>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <ShieldCheck className="w-4 h-4 text-[#E63946] shrink-0" />
                  <span>
                    {isMr ? 'वैयक्तिक माहिती स्वतंत्र सुरक्षित नियमांनी संरक्षित' : 'Protected by split PII isolation rules'}
                  </span>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#E63946] text-white text-sm font-semibold hover:bg-[#d32f3c] disabled:opacity-60 transition-colors"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      {isMr ? 'नोंदणी जतन होत आहे...' : 'Saving Registration...'}
                    </>
                  ) : (
                    <>
                      <UserCheck className="w-4 h-4" />
                      {isMr ? 'रक्तदाता म्हणून नोंदणी करा' : 'Register as Donor'}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      <NearbyHospitalsModal
        open={nearbyHospitalsOpen}
        onClose={() => setNearbyHospitalsOpen(false)}
        initialLocation={{
          state,
          city,
          area,
          pincode,
        }}
      />
      <DonationCareGuideModal
        open={donationCareOpen}
        onClose={() => setDonationCareOpen(false)}
      />
    </div>
  );
}
