import { useEffect, useState } from 'react';
import {
  Award,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  CreditCard,
  Download,
  Loader2,
  LogOut,
  MessageCircle,
  Phone,
  Shield,
  Siren,
  Trash2,
  UserPlus,
  XCircle,
} from 'lucide-react';
import {
  AVAILABILITY_STATUSES,
  AvailabilityStatus,
  ContactRequest,
  DonorContactPreference,
  DonorPublic,
  EmergencyRequest,
  PageRoute,
} from '../types/bloodbridge';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  downloadDonationReminderIcs,
  downloadDonorCertificate,
  downloadDonorIdCard,
  getDonationEligibilityWindow,
} from '../lib/donorCertificate';
import {
  deleteDonorRegistration,
  getDonorPrivateRecord,
  markContactConnected,
  respondToContactRequest,
  subscribeIncomingContactRequests,
  subscribeMyDonors,
  subscribeMyEmergencies,
  subscribeOutgoingContactRequests,
  updateDonorAvailability,
  updateDonorContactDetails,
  updateEmergencyStatus,
} from '../lib/firestoreService';
import {
  buildHospitalDonorWhatsAppMessage,
  buildWhatsAppDirectUrl,
  extractTelHref,
  extractWhatsAppPhone,
} from '../lib/whatsapp';

interface UserDashboardPageProps {
  onNavigate: (page: PageRoute) => void;
}

export function UserDashboardPage({ onNavigate }: UserDashboardPageProps) {
  const { user, userProfile, isAdmin, openAuthModal, signOutUser } = useAuth();
  const { isMr } = useLanguage();
  const [myDonors, setMyDonors] = useState<DonorPublic[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<ContactRequest[]>([]);
  const [outgoingRequests, setOutgoingRequests] = useState<ContactRequest[]>([]);
  const [myEmergencies, setMyEmergencies] = useState<EmergencyRequest[]>([]);
  const [contactInputs, setContactInputs] = useState<Record<string, string>>({});
  const [donorContactDrafts, setDonorContactDrafts] = useState<
    Record<string, { number: string; preference: DonorContactPreference }>
  >({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const translateAvailability = (status: AvailabilityStatus) => {
    if (!isMr) return status;
    if (status === 'Available') return 'रक्तदानास उपलब्ध';
    if (status === 'Recently Donated') return 'अलीकडेच रक्तदान केले';
    return 'सध्या अनुपलब्ध';
  };

  useEffect(() => {
    if (!user) return;
    const u1 = subscribeMyDonors(user.uid, setMyDonors);
    const u2 = subscribeIncomingContactRequests(user.uid, setIncomingRequests);
    const u3 = subscribeOutgoingContactRequests(user.uid, setOutgoingRequests);
    const u4 = subscribeMyEmergencies(user.uid, setMyEmergencies);

    return () => {
      u1();
      u2();
      u3();
      u4();
    };
  }, [user]);

  useEffect(() => {
    if (!user || myDonors.length === 0) return;

    Promise.all(
      myDonors.map(async (d) => {
        try {
          const priv = await getDonorPrivateRecord(d.id);
          return { donorId: d.id, priv };
        } catch {
          return { donorId: d.id, priv: null };
        }
      })
    ).then((results) => {
      const firstValid = results.find((r) => r.priv)?.priv;
      const defaultContact = firstValid?.donationContactNumber || firstValid?.mobileNumber;

      if (defaultContact) {
        setContactInputs((prev) => {
          const next = { ...prev };
          for (const req of incomingRequests) {
            if (!next[req.id]) {
              next[req.id] = defaultContact;
            }
          }
          return next;
        });
      }

      setDonorContactDrafts((prev) => {
        const next = { ...prev };
        for (const { donorId, priv } of results) {
          if (priv && !next[donorId]) {
            next[donorId] = {
              number: priv.donationContactNumber || priv.mobileNumber || '',
              preference: priv.contactPreference || 'whatsapp_and_call',
            };
          }
        }
        return next;
      });
    });
  }, [user, myDonors, incomingRequests]);

  if (!user) {
    return (
      <div className="bg-transparent min-h-[calc(100vh-4rem)] py-16 px-4 flex items-center justify-center">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center">
          <h1 className="font-display text-2xl font-bold text-[#111827]">
            {isMr ? 'युजर डॅशबोर्ड' : 'User Dashboard'}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {isMr
              ? 'तुमचे रक्तदाता प्रोफाइल पाहण्यासाठी, हॉस्पिटल संपर्क विनंत्या स्वीकारण्यासाठी आणि तुमच्या तातडीच्या विनंत्या तपासण्यासाठी साइन इन करा.'
              : 'Sign in to view your donor profile, approve or decline incoming hospital contact requests, and track your emergency requests.'}
          </p>
          <button
            type="button"
            onClick={() => openAuthModal('signin')}
            className="mt-6 w-full px-5 py-3 rounded-xl bg-[#E63946] text-white text-sm font-semibold hover:bg-[#d32f3c] transition-colors"
          >
            {isMr ? 'डॅशबोर्डमध्ये साइन इन करा' : 'Sign In to Dashboard'}
          </button>
        </div>
      </div>
    );
  }

  const handleAvailabilityChange = async (donorId: string, status: AvailabilityStatus) => {
    setBusyId(donorId);
    setFeedback(null);
    try {
      await updateDonorAvailability(donorId, { availabilityStatus: status });
      setFeedback(isMr ? 'रक्तदाता उपलब्धता स्थिती अद्ययावत झाली.' : 'Donor availability updated.');
    } finally {
      setBusyId(null);
    }
  };

  const handleConsentToggle = async (donor: DonorPublic) => {
    setBusyId(donor.id);
    setFeedback(null);
    try {
      await updateDonorAvailability(donor.id, { consentToContact: !donor.consentToContact });
      setFeedback(isMr ? 'डायरेक्टरी दृश्यमानता अद्ययावत झाली.' : 'Directory visibility updated.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteDonor = async (donorId: string) => {
    setBusyId(donorId);
    try {
      await deleteDonorRegistration(donorId);
      setFeedback(isMr ? 'रक्तदाता प्रोफाइल हटवले गेले.' : 'Donor profile deleted.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveDonationContact = async (donorId: string) => {
    const draft = donorContactDrafts[donorId];
    if (!draft) return;
    const cleanNum = draft.number.trim();
    if (cleanNum.length < 7 || !/^[+\d\s()-]{7,20}$/.test(cleanNum)) {
      setFeedback(
        isMr
          ? 'कृपया रक्तदानासाठी ७ ते २० अंकांचा वैध संपर्क क्रमांक भरा.'
          : 'Please enter a valid 7 to 20 character blood donation contact number.'
      );
      return;
    }

    setBusyId(donorId);
    setFeedback(null);
    try {
      await updateDonorContactDetails(donorId, cleanNum, draft.preference);
      setFeedback(
        isMr
          ? 'रक्तदानाचा संपर्क क्रमांक व माध्यम अद्ययावत झाले.'
          : 'Blood donation contact number and preference updated.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleRespond = async (
    req: ContactRequest,
    decision: 'approved' | 'declined'
  ) => {
    const shared = (contactInputs[req.id] || user.email || '').trim();
    if (decision === 'approved' && shared.length < 4) {
      setFeedback(
        isMr
          ? 'कृपया या विनंतीकर्त्यासोबत शेअर करण्यासाठी फोन नंबर किंवा ईमेल लिहा.'
          : 'Please enter a phone number or email to share with this requester.'
      );
      return;
    }

    setBusyId(req.id);
    setFeedback(null);
    try {
      await respondToContactRequest(
        req.id,
        req.status,
        decision,
        decision === 'approved' ? shared : ''
      );
      setFeedback(
        decision === 'approved'
          ? isMr
            ? 'संपर्क तपशील विनंतीकर्त्यासोबत शेअर केले गेले.'
            : 'Contact details shared with requester.'
          : isMr
            ? 'संपर्क विनंती नाकारली गेली.'
            : 'Contact request declined.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const urgencyWeight = (u: ContactRequest['urgency']) =>
    u === 'critical' ? 0 : u === 'urgent' ? 1 : 2;

  const sortedIncomingRequests = [...incomingRequests].sort((a, b) => {
    const aPending = a.status === 'pending' ? 0 : 1;
    const bPending = b.status === 'pending' ? 0 : 1;
    if (aPending !== bPending) return aPending - bPending;
    return urgencyWeight(a.urgency) - urgencyWeight(b.urgency);
  });

  const translateUrgency = (u: ContactRequest['urgency']) => {
    if (!isMr) {
      if (u === 'critical') return 'CRITICAL (Fast)';
      if (u === 'urgent') return 'Urgent';
      return 'Planned';
    }
    if (u === 'critical') return 'अति तातडीचे (Fast)';
    if (u === 'urgent') return 'तातडीचे';
    return 'नियोजित';
  };

  return (
    <div className="bg-transparent min-h-[calc(100vh-4rem)] py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header Bar */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#E63946]">
              {isMr ? 'सदस्य कार्यक्षेत्र' : 'Member Workspace'}
            </p>
            <h1 className="font-display text-2xl font-bold text-[#111827] mt-0.5">
              {userProfile?.displayName || user.displayName || (isMr ? 'Sahyadri BloodLink सदस्य' : 'Sahyadri BloodLink Member')}
            </h1>
            <p className="text-xs text-slate-500 mt-1">{user.email}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
              >
                <Shield className="w-3.5 h-3.5 text-[#E63946]" />
                {isMr ? 'अ‍ॅडमिन कन्सोल' : 'Admin Console'}
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('register-donor')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-[#111827] hover:bg-slate-50 transition-colors"
            >
              <UserPlus className="w-3.5 h-3.5 text-[#E63946]" />
              {isMr ? 'नवीन रक्तदाता प्रोफाइल जोडा' : 'Add Donor Profile'}
            </button>
            <button
              type="button"
              onClick={signOutUser}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:text-[#E63946] transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              {isMr ? 'साइन आउट' : 'Sign Out'}
            </button>
          </div>
        </div>

        {feedback && (
          <div className="p-4 rounded-xl bg-white border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            {feedback}
          </div>
        )}

        {/* My Donor Profiles */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6">
          <h2 className="font-display text-lg font-bold text-[#111827] mb-4">
            {isMr ? 'माझे नोंदणीकृत रक्तदाता प्रोफाइल' : 'My Registered Donor Profiles'}
          </h2>
          {myDonors.length === 0 ? (
            <div className="text-sm text-slate-600 py-4">
              {isMr
                ? 'तुम्ही अद्याप रक्तदाता म्हणून नोंदणी केलेली नाही. '
                : 'You have not registered as a blood donor yet. '}
              <button
                type="button"
                onClick={() => onNavigate('register-donor')}
                className="font-semibold text-[#E63946] hover:underline"
              >
                {isMr ? 'आता नोंदणी करा' : 'Register now'}
              </button>
              .
            </div>
          ) : (
            <div className="space-y-4">
              {myDonors.map((d) => {
                const eligibility = getDonationEligibilityWindow(d.lastDonationDate);
                return (
                  <div
                    key={d.id}
                    className="p-4 sm:p-5 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-4"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-base font-bold text-[#E63946]">
                            {d.bloodGroup}
                          </span>
                          <span className="font-semibold text-[#111827]">{d.displayName}</span>
                          <span className="text-xs text-slate-500">
                            ·{' '}
                            {d.verified
                              ? isMr
                                ? 'पडताळणी पूर्ण'
                                : 'Verified'
                              : isMr
                                ? 'पडताळणी प्रलंबित'
                                : 'Pending Verification'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          {d.city}, {d.state} · {d.areaLabel} ·{' '}
                          {isMr ? 'शेवटचे रक्तदान:' : 'Last donated:'} {d.lastDonationDate}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <select
                          value={d.availabilityStatus}
                          disabled={busyId === d.id}
                          onChange={(e) =>
                            handleAvailabilityChange(d.id, e.target.value as AvailabilityStatus)
                          }
                          className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium"
                        >
                          {AVAILABILITY_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {translateAvailability(st)}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          disabled={busyId === d.id}
                          onClick={() => handleConsentToggle(d)}
                          className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:border-slate-300"
                        >
                          {d.consentToContact
                            ? isMr
                              ? 'डायरेक्टरीमध्ये दृश्यमान'
                              : 'Listed in Directory'
                            : isMr
                              ? 'डायरेक्टरीतून लपवलेले'
                              : 'Hidden from Directory'}
                        </button>

                        <button
                          type="button"
                          onClick={() => downloadDonorIdCard(d)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white text-[#111827] text-xs font-semibold hover:border-[#E63946] hover:text-[#E63946] transition-colors whitespace-nowrap shrink-0"
                        >
                          <CreditCard className="w-3.5 h-3.5 text-[#E63946]" />
                          {isMr ? 'आयडी कार्ड' : 'Donor ID Card'}
                        </button>

                        <button
                          type="button"
                          onClick={() => downloadDonorCertificate(d)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#111827] text-white text-xs font-semibold hover:bg-[#E63946] transition-colors whitespace-nowrap shrink-0"
                        >
                          <Download className="w-3.5 h-3.5" />
                          {isMr ? 'प्रमाणपत्र डाउनलोड' : 'Donor Certificate'}
                        </button>

                        <button
                          type="button"
                          disabled={busyId === d.id}
                          onClick={() => handleDeleteDonor(d.id)}
                          aria-label={isMr ? 'रक्तदाता प्रोफाइल हटवा' : 'Delete donor profile'}
                          className="p-2 rounded-xl border border-slate-200 bg-white text-slate-500 hover:text-[#E63946] hover:border-red-200"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Blood Donation Contact Number & Channel Editor */}
                    {donorContactDrafts[d.id] && (
                      <div className="pt-3 border-t border-slate-200/80 flex flex-col md:flex-row md:items-end justify-between gap-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 flex-1">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              {isMr
                                ? 'रक्तदानासाठी संपर्क क्रमांक (WhatsApp/कॉल)'
                                : 'Blood Donation Contact Number'}
                            </label>
                            <input
                              type="tel"
                              maxLength={20}
                              value={donorContactDrafts[d.id].number}
                              onChange={(e) =>
                                setDonorContactDrafts((prev) => ({
                                  ...prev,
                                  [d.id]: {
                                    ...prev[d.id],
                                    number: e.target.value,
                                  },
                                }))
                              }
                              className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-mono"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              {isMr ? 'संपर्क माध्यम' : 'Preferred Channel'}
                            </label>
                            <select
                              value={donorContactDrafts[d.id].preference}
                              onChange={(e) =>
                                setDonorContactDrafts((prev) => ({
                                  ...prev,
                                  [d.id]: {
                                    ...prev[d.id],
                                    preference: e.target.value as DonorContactPreference,
                                  },
                                }))
                              }
                              className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                            >
                              <option value="whatsapp_and_call">
                                {isMr ? 'WhatsApp + कॉल दोन्ही' : 'WhatsApp & Call'}
                              </option>
                              <option value="whatsapp_only">
                                {isMr ? 'फक्त WhatsApp' : 'WhatsApp Only'}
                              </option>
                              <option value="call_only">
                                {isMr ? 'फक्त फोन कॉल' : 'Phone Call Only'}
                              </option>
                            </select>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={busyId === d.id}
                          onClick={() => handleSaveDonationContact(d.id)}
                          className="px-3.5 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-[#E63946] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
                        >
                          {isMr ? 'संपर्क नंबर जतन करा' : 'Save Donation Contact'}
                        </button>
                      </div>
                    )}

                    {/* 90-Day Safe Donation Countdown + Calendar Reminder */}
                    <div className="pt-3 border-t border-slate-200/80 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-xs">
                        <CalendarClock className="w-4 h-4 text-[#E63946] shrink-0" />
                        {eligibility.isEligibleNow ? (
                          <span className="font-semibold text-emerald-700">
                            {isMr
                              ? `तुम्ही आता रक्तदानासाठी पात्र आहात (${eligibility.daysSince} दिवस पूर्ण)`
                              : `Eligible to donate now (${eligibility.daysSince} days since last donation)`}
                          </span>
                        ) : (
                          <span className="text-slate-700">
                            {isMr ? 'पुढील सुरक्षित रक्तदानास ' : 'Next safe donation in '}
                            <strong className="font-mono text-[#111827] tabular-nums">
                              {eligibility.daysRemaining}
                            </strong>{' '}
                            {isMr ? 'दिवस बाकी' : 'days'} ({eligibility.nextEligibleDate})
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <div className="flex items-center gap-2.5 w-44 sm:w-52">
                          <div className="flex-1 h-2 rounded-full bg-slate-200 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                eligibility.isEligibleNow ? 'bg-emerald-600' : 'bg-[#E63946]'
                              }`}
                              style={{ width: `${eligibility.progressPercent}%` }}
                            />
                          </div>
                          <span className="font-mono text-[11px] text-slate-600 tabular-nums shrink-0 flex items-center gap-1">
                            <Award className="w-3 h-3 text-[#E63946]" />
                            {eligibility.progressPercent}%
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            downloadDonationReminderIcs(d, isMr);
                            setFeedback(
                              isMr
                                ? 'पुढील रक्तदान तारखेचा कॅलेंडर रिमाइंडर (.ics) डाउनलोड झाला.'
                                : 'Donation reminder calendar event (.ics) downloaded.'
                            );
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-[11px] font-semibold text-[#111827] hover:border-[#E63946] hover:text-[#E63946] transition-colors whitespace-nowrap shrink-0"
                        >
                          <CalendarPlus className="w-3.5 h-3.5 text-[#E63946]" />
                          {isMr ? 'कॅलेंडर रिमाइंडर (.ics)' : 'Add Calendar Reminder (.ics)'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Incoming & Outgoing Contact Requests */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-white border border-slate-200 rounded-2xl p-6">
            <h2 className="font-display text-lg font-bold text-[#111827] mb-1">
              {isMr ? 'आलेल्या संपर्क विनंत्या' : 'Incoming Contact Requests'}
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              {isMr
                ? 'तुम्ही स्पष्टपणे मंजुरी दिल्यावरच तुमचा संपर्क क्रमांक शेअर केला जातो.'
                : 'Your contact details are only shared when you explicitly click Approve.'}
            </p>

            {sortedIncomingRequests.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">
                {isMr ? 'सध्या कोणत्याही नवीन विनंत्या नाहीत.' : 'No incoming requests yet.'}
              </p>
            ) : (
              <div className="space-y-4">
                {sortedIncomingRequests.map((req) => {
                  const isHighUrgency =
                    req.status === 'pending' &&
                    (req.urgency === 'critical' || req.urgency === 'urgent');
                  return (
                    <div
                      key={req.id}
                      className={`p-4 rounded-xl border space-y-3 ${
                        isHighUrgency
                          ? 'bg-red-50/60 border-red-200'
                          : 'bg-[#F8FAFC] border-slate-200'
                      }`}
                    >
                      {isHighUrgency && (
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#E63946] text-white text-[11px] font-bold">
                          <Siren className="w-3.5 h-3.5" />
                          {translateUrgency(req.urgency)}
                        </div>
                      )}

                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-semibold text-[#111827]">
                            {req.requesterName} · {req.hospitalName}
                          </div>
                          <div className="text-xs text-slate-500">
                            {req.city} · {isMr ? 'तातडी:' : 'Urgency:'}{' '}
                            <span>{translateUrgency(req.urgency)}</span> ·{' '}
                            {isMr ? 'स्थिती:' : 'Status:'}{' '}
                            <strong className="capitalize">{req.status}</strong>
                          </div>
                        </div>
                        <span className="font-mono text-sm font-bold text-[#E63946]">
                          {req.donorBloodGroup}
                        </span>
                      </div>

                      <p className="text-xs text-slate-700">{req.message}</p>

                      {req.status === 'pending' && (
                        <div className="space-y-2.5 pt-2 border-t border-slate-200">
                          <input
                            type="text"
                            value={contactInputs[req.id] || ''}
                            onChange={(e) =>
                              setContactInputs((prev) => ({ ...prev, [req.id]: e.target.value }))
                            }
                            placeholder={
                              isMr
                                ? 'या विनंतीकर्त्याला देण्यासाठी फोन नंबर किंवा ईमेल'
                                : 'Phone or email to share with this requester'
                            }
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
                          />
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={busyId === req.id}
                              onClick={() => handleRespond(req, 'approved')}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                            >
                              {busyId === req.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              )}
                              {isMr ? 'मंजूर करा व संपर्क शेअर करा' : 'Approve & Share Contact'}
                            </button>
                            <button
                              type="button"
                              disabled={busyId === req.id}
                              onClick={() => handleRespond(req, 'declined')}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              {isMr ? 'नाकारा' : 'Decline'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="bg-white border border-slate-200 rounded-2xl p-6">
            <h2 className="font-display text-lg font-bold text-[#111827] mb-1">
              {isMr ? 'पाठवलेल्या संपर्क विनंत्या' : 'Outgoing Contact Requests'}
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              {isMr
                ? 'रक्तदात्याने संमती दिल्यावर त्यांचा संपर्क क्रमांक येथे दिसेल.'
                : 'Approved donor contact details appear here once the donor consents.'}
            </p>

            {outgoingRequests.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">
                {isMr ? 'अद्याप कोणतीही विनंती पाठवलेली नाही.' : 'No outgoing requests yet.'}
              </p>
            ) : (
              <div className="space-y-4">
                {outgoingRequests.map((req) => {
                  const waDigits = extractWhatsAppPhone(req.sharedContact);
                  const telHref = extractTelHref(req.sharedContact);
                  const waText = buildHospitalDonorWhatsAppMessage({
                    donorName: req.donorDisplayName,
                    bloodGroup: req.donorBloodGroup,
                    hospitalName: req.hospitalName,
                    city: req.city,
                    urgency: req.urgency,
                    message: req.message,
                    isMr,
                  });

                  return (
                    <div
                      key={req.id}
                      className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-semibold text-[#111827]">
                            {isMr ? 'रक्तदाता:' : 'Donor:'} {req.donorDisplayName}
                          </div>
                          <div className="text-xs text-slate-500">
                            {req.hospitalName} · {req.city} · {translateUrgency(req.urgency)} ·{' '}
                            {isMr ? 'स्थिती:' : 'Status:'}{' '}
                            <strong className="capitalize">{req.status}</strong>
                          </div>
                        </div>
                        <span className="font-mono text-sm font-bold text-[#E63946]">
                          {req.donorBloodGroup}
                        </span>
                      </div>

                      {req.status === 'pending' &&
                        (req.urgency === 'critical' || req.urgency === 'urgent') && (
                          <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                            {isMr
                              ? 'तातडीचा अलर्ट रक्तदात्याच्या डॅशबोर्डवर पाठवला आहे — मंजुरीनंतर थेट WhatsApp बटण येथे दिसेल.'
                              : 'Urgent alert sent to donor dashboard — direct WhatsApp button unlocks here as soon as they approve.'}
                          </div>
                        )}

                      {(req.status === 'approved' || req.status === 'connected') && req.sharedContact && (
                        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <span className="font-semibold">
                                {isMr ? 'शेअर केलेला संपर्क: ' : 'Shared Contact: '}
                              </span>
                              <span className="font-mono">{req.sharedContact}</span>
                            </div>
                            {req.status === 'approved' && (
                              <button
                                type="button"
                                onClick={() => markContactConnected(req.id)}
                                className="px-2.5 py-1 rounded-md bg-emerald-700 text-white text-[11px] font-semibold hover:bg-emerald-800"
                              >
                                {isMr ? 'संपर्क झाला म्हणून नोंदवा' : 'Mark Connected'}
                              </button>
                            )}
                          </div>

                          {(waDigits || telHref) && (
                            <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-emerald-200/80">
                              {waDigits && (
                                <a
                                  href={buildWhatsAppDirectUrl(waDigits, waText)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold hover:bg-emerald-700 transition-colors"
                                >
                                  <MessageCircle className="w-3.5 h-3.5" />
                                  {isMr ? 'रक्तदात्याला WhatsApp करा' : 'WhatsApp Donor'}
                                </a>
                              )}
                              {telHref && (
                                <a
                                  href={telHref}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-emerald-300 text-emerald-900 text-[11px] font-semibold hover:bg-emerald-100/50 transition-colors"
                                >
                                  <Phone className="w-3.5 h-3.5" />
                                  {isMr ? 'थेट कॉल' : 'Call'}
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* My Emergency Requests */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6">
          <h2 className="font-display text-lg font-bold text-[#111827] mb-4">
            {isMr ? 'माझ्या तातडीच्या रक्त विनंत्या' : 'My Submitted Emergency Requests'}
          </h2>
          {myEmergencies.length === 0 ? (
            <p className="text-sm text-slate-500">
              {isMr
                ? 'तुम्ही अद्याप कोणतीही तातडीची विनंती नोंदवलेली नाही.'
                : 'You have not submitted any emergency requests.'}
            </p>
          ) : (
            <div className="space-y-3">
              {myEmergencies.map((emg) => (
                <div
                  key={emg.id}
                  className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[#E63946]">
                        {emg.requiredBloodGroup}
                      </span>
                      <span className="font-semibold text-sm text-[#111827]">
                        {emg.patientName} — {emg.hospitalName}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {emg.city} · {emg.requiredUnits} {isMr ? 'युनिट्स' : 'units'} ·{' '}
                      {isMr ? 'स्थिती:' : 'Status:'}{' '}
                      <strong className="capitalize">{emg.status}</strong>
                    </p>
                  </div>

                  {emg.status === 'active' && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateEmergencyStatus(emg.id, 'fulfilled')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                      >
                        {isMr ? 'पूर्ण झाले' : 'Mark Fulfilled'}
                      </button>
                      <button
                        type="button"
                        onClick={() => updateEmergencyStatus(emg.id, 'closed')}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700"
                      >
                        {isMr ? 'बंद करा' : 'Close'}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

