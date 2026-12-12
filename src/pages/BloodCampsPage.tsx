import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  MapPin,
  Phone,
  Plus,
  Search,
  Share2,
} from 'lucide-react';
import { BloodCamp, PageRoute } from '../types/bloodbridge';
import { SAMPLE_BLOOD_CAMPS } from '../data/sampleSeed';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { createBloodCamp } from '../lib/firestoreService';

interface BloodCampsPageProps {
  camps: BloodCamp[];
  loading: boolean;
  onNavigate: (page: PageRoute) => void;
}

export function BloodCampsPage({ camps, loading, onNavigate }: BloodCampsPageProps) {
  const { user, openAuthModal } = useAuth();
  const { isMr } = useLanguage();

  const [cityFilter, setCityFilter] = useState('');
  const [previewSample, setPreviewSample] = useState(false);

  const [title, setTitle] = useState('');
  const [organizerName, setOrganizerName] = useState(user?.displayName || '');
  const [city, setCity] = useState('Pune');
  const [venue, setVenue] = useState('');
  const [campDate, setCampDate] = useState('2026-12-21');
  const [timing, setTiming] = useState('09:00 AM - 04:00 PM');
  const [contactNumber, setContactNumber] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const activeCamps = useMemo(() => {
    const source = camps.length > 0 ? camps : previewSample ? SAMPLE_BLOOD_CAMPS : [];
    const q = cityFilter.trim().toLowerCase();
    return source
      .filter((c) => c.status === 'upcoming')
      .filter((c) => (!q ? true : `${c.city} ${c.title} ${c.venue}`.toLowerCase().includes(q)))
      .sort((a, b) => a.campDate.localeCompare(b.campDate));
  }, [camps, previewSample, cityFilter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!user) {
      openAuthModal('signin');
      return;
    }

    if (
      title.trim().length < 3 ||
      organizerName.trim().length < 2 ||
      city.trim().length < 2 ||
      venue.trim().length < 4 ||
      contactNumber.trim().length < 7 ||
      !/^\d{4}-\d{2}-\d{2}$/.test(campDate)
    ) {
      setError(
        isMr
          ? 'कृपया रक्तदान शिबिराची सर्व आवश्यक माहिती भरा.'
          : 'Please complete all required blood donation camp details.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const id = await createBloodCamp(user.uid, {
        organizerName,
        title,
        city,
        venue,
        campDate,
        timing,
        contactNumber,
      });
      setSubmittedId(id);
      setTitle('');
      setVenue('');
      setContactNumber('');
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : isMr
            ? 'रक्तदान शिबिर प्रकाशित करता आले नाही.'
            : 'Unable to post blood donation camp.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-transparent min-h-[calc(100vh-4rem)] py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#E63946] mb-2">
              <CalendarDays className="w-4 h-4" />
              {isMr ? 'आगामी रक्तदान शिबिरे' : 'Upcoming Blood Donation Camps'}
            </div>
            <h1 className="font-display text-3xl font-bold text-[#111827] tracking-tight">
              {isMr ? 'रक्तदान शिबिर माहिती' : 'Blood Donation Camps [रक्तदान शिबिर]'}
            </h1>
            <p className="mt-2 text-sm text-slate-600 max-w-2xl">
              {isMr
                ? 'तुमच्या शहरातील आगामी रक्तदान शिबिरांची तारीख, वेळ व ठिकाण पहा किंवा नवीन शिबिर जोडा.'
                : 'Discover upcoming community and hospital blood donation camps by city, or post an organized drive for donors nearby.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('register-donor')}
            className="px-4 py-2.5 rounded-xl bg-[#111827] text-white text-xs font-semibold hover:bg-[#E63946] transition-colors self-start md:self-auto whitespace-nowrap shrink-0"
          >
            {isMr ? 'रक्तदाता व्हा' : 'Become a Donor'}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Post a Blood Camp */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6">
            <h2 className="font-display text-lg font-bold text-[#111827] mb-1">
              {isMr ? 'नवीन शिबिर जोडा' : 'Post a Blood Donation Camp'}
            </h2>
            <p className="text-xs text-slate-500 mb-5">
              {isMr
                ? 'शिबिर माहिती थेट सर्व युजर्सना दिसेल.'
                : 'Community organizers and hospitals can publish upcoming drive schedules.'}
            </p>

            {submittedId && (
              <div className="mb-5 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>
                  {isMr
                    ? 'रक्तदान शिबिर प्रसिद्ध झाले! तुमच्या शहरातील रक्तदाते आता हे शिबिर पाहू आणि शेअर करू शकतात.'
                    : 'Blood camp published! Donors in your city can now view and share it.'}
                </span>
              </div>
            )}

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isMr ? 'शिबिराचे नाव *' : 'Camp Title *'}
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={isMr ? 'उदा. रविवार भव्य रक्तदान शिबिर' : 'e.g., Sunday Mega Blood Donation Drive'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isMr ? 'आयोजक / ब्लड बँक *' : 'Organizer / Blood Bank *'}
                </label>
                <input
                  type="text"
                  required
                  value={organizerName}
                  onChange={(e) => setOrganizerName(e.target.value)}
                  placeholder={isMr ? 'उदा. रेड क्रॉस सोसायटी पुणे' : 'e.g., Red Cross Society Pune'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {isMr ? 'शहर *' : 'City *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder={isMr ? 'उदा. पुणे' : 'e.g., Pune'}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {isMr ? 'शिबिराची तारीख *' : 'Camp Date *'}
                  </label>
                  <input
                    type="date"
                    required
                    value={campDate}
                    onChange={(e) => setCampDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {isMr ? 'वेळ *' : 'Timing *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={timing}
                    onChange={(e) => setTiming(e.target.value)}
                    placeholder="09:00 AM - 04:00 PM"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {isMr ? 'आयोजक संपर्क *' : 'Organizer Contact *'}
                  </label>
                  <input
                    type="tel"
                    required
                    value={contactNumber}
                    onChange={(e) => setContactNumber(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isMr ? 'ठिकाणाचा पत्ता *' : 'Venue Address *'}
                </label>
                <input
                  type="text"
                  required
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  placeholder={isMr ? 'हॉलचे नाव, रस्ता, परिसर व पिनकोड' : 'Hall name, road, landmark, and pincode'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#E63946] text-white text-sm font-semibold hover:bg-[#d32f3c] disabled:opacity-60 transition-colors"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {isMr ? 'शिबिर जतन होत आहे...' : 'Posting Camp...'}
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" />
                    {user
                      ? isMr
                        ? 'रक्तदान शिबिर प्रकाशित करा'
                        : 'Publish Blood Camp'
                      : isMr
                        ? 'शिबिर जोडण्यासाठी साइन इन करा'
                        : 'Sign In to Post Camp'}
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Right: Upcoming Camps List */}
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row gap-3 items-center justify-between">
              <div className="relative w-full">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={cityFilter}
                  onChange={(e) => setCityFilter(e.target.value)}
                  placeholder={isMr ? 'शहर किंवा ठिकाणानुसार शोधा...' : 'Filter camps by city or venue...'}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                />
              </div>
              {camps.length === 0 && (
                <button
                  type="button"
                  onClick={() => setPreviewSample((prev) => !prev)}
                  className={`px-3.5 py-2 rounded-xl border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    previewSample
                      ? 'bg-[#111827] text-white border-[#111827]'
                      : 'bg-slate-50 text-[#111827] border-slate-200 hover:border-[#E63946]'
                  }`}
                >
                  {previewSample
                    ? isMr
                      ? 'नमुना शिबिरे लपवा'
                      : 'Hide Sample Camps'
                    : isMr
                      ? 'नमुना शिबिरे पहा'
                      : 'Preview Sample Camps'}
                </button>
              )}
            </div>

            {previewSample && camps.length === 0 && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
                <Info className="w-4 h-4 shrink-0" />
                {isMr
                  ? 'प्रदर्शनासाठी नमुना आगामी रक्तदान शिबिरे दाखवली आहेत.'
                  : 'Showing sample upcoming blood donation camps for preview.'}
              </div>
            )}

            {loading ? (
              <div className="space-y-4">
                {[1, 2].map((i) => (
                  <div key={i} className="bg-white border border-slate-200 rounded-2xl p-6 h-36 animate-pulse" />
                ))}
              </div>
            ) : activeCamps.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
                <CalendarDays className="w-8 h-8 text-[#E63946] mx-auto mb-2.5" />
                <h3 className="font-display text-lg font-bold text-[#111827]">
                  {isMr ? 'सध्या कोणतीही आगामी शिबिरे नोंदवलेली नाहीत' : 'No upcoming camps posted yet'}
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">
                  {isMr
                    ? 'डावीकडून नवीन रक्तदान शिबिर जोडा किंवा नमुना शिबिरे पहा.'
                    : 'Publish a community blood drive on the left or preview sample camps above.'}
                </p>
                <button
                  type="button"
                  onClick={() => setPreviewSample(true)}
                  className="mt-4 px-4 py-2 rounded-xl bg-[#111827] text-white text-xs font-semibold hover:bg-[#E63946] transition-colors"
                >
                  {isMr ? 'नमुना शिबिरे पहा' : 'Preview Sample Camps'}
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {activeCamps.map((camp) => {
                  const waText = encodeURIComponent(
                    isMr
                      ? `🩸 *रक्तदान शिबिर* | Sahyadri BloodLink\n${camp.title}\nशहर: ${camp.city}\nतारीख: ${camp.campDate} (${camp.timing})\nठिकाण: ${camp.venue}\nसंपर्क: ${camp.contactNumber}`
                      : `BLOOD DONATION CAMP | Sahyadri BloodLink\n${camp.title}\nCity: ${camp.city}\nDate: ${camp.campDate} (${camp.timing})\nVenue: ${camp.venue}\nContact: ${camp.contactNumber}`
                  );
                  return (
                    <article
                      key={camp.id}
                      className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 text-xs font-semibold text-[#E63946]">
                            <span>{camp.city}</span>
                            <span className="text-slate-300">·</span>
                            <span>
                              {camp.verified
                                ? isMr
                                  ? 'पडताळणी पूर्ण शिबिर'
                                  : 'Verified Camp'
                                : isMr
                                  ? 'समुदाय शिबिर'
                                  : 'Community Submitted'}
                            </span>
                            {camp.isSample && (
                              <>
                                <span className="text-slate-300">·</span>
                                <span className="text-amber-700">{isMr ? 'नमुना' : 'Sample'}</span>
                              </>
                            )}
                          </div>
                          <h3 className="mt-1 font-display text-lg font-bold text-[#111827]">
                            {camp.title}
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5">{camp.organizerName}</p>
                        </div>

                        <div className="font-mono text-xs font-bold px-3 py-1.5 rounded-xl bg-red-50 border border-red-100 text-[#E63946] tabular-nums">
                          {camp.campDate}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600 pt-1">
                        <div className="flex items-start gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                          <span>{camp.timing}</span>
                        </div>
                        <div className="flex items-start gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                          <a href={`tel:${camp.contactNumber}`} className="font-mono hover:text-[#E63946]">
                            {camp.contactNumber}
                          </a>
                        </div>
                        <div className="sm:col-span-2 flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                          <span>{camp.venue}</span>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                            `${camp.venue}, ${camp.city}`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-semibold text-slate-600 hover:text-[#E63946]"
                        >
                          {isMr ? 'मॅपवर ठिकाण पहा' : 'Open Venue on Maps'}
                        </a>
                        <a
                          href={`https://wa.me/?text=${waText}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition-colors"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          {isMr ? 'WhatsApp वर शेअर करा' : 'Share on WhatsApp'}
                        </a>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
