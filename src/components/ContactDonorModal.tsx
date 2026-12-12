import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Loader2,
  Lock,
  MessageCircle,
  Phone,
  Send,
  ShieldAlert,
  Siren,
  X,
} from 'lucide-react';
import { ContactUrgency, DonorContactPreference, DonorPublic } from '../types/bloodbridge';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  createContactRequest,
  getApprovedSharedContactForDonor,
  getDonorPrivateRecord,
} from '../lib/firestoreService';
import {
  buildHospitalDonorWhatsAppMessage,
  buildWhatsAppDirectUrl,
  buildWhatsAppShareUrl,
  extractTelHref,
  extractWhatsAppPhone,
} from '../lib/whatsapp';

interface ContactDonorModalProps {
  donor: DonorPublic | null;
  onClose: () => void;
}

export function ContactDonorModal({ donor, onClose }: ContactDonorModalProps) {
  const { user, userProfile, isAdmin, openAuthModal } = useAuth();
  const { isMr } = useLanguage();
  const [hospitalName, setHospitalName] = useState('');
  const [city, setCity] = useState(donor?.city || '');
  const [urgency, setUrgency] = useState<ContactUrgency>('critical');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentId, setSentId] = useState<string | null>(null);
  const [directWhatsAppDigits, setDirectWhatsAppDigits] = useState<string | null>(null);
  const [directPhoneDisplay, setDirectPhoneDisplay] = useState<string | null>(null);
  const [directTelHref, setDirectTelHref] = useState<string | null>(null);
  const [directContactPref, setDirectContactPref] = useState<DonorContactPreference>('whatsapp_and_call');
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [hospitalScreeningAck, setHospitalScreeningAck] = useState(false);
  const waDirectLinkRef = useRef<HTMLAnchorElement | null>(null);

  const hasAdminPrivilege =
    isAdmin || Boolean(user?.emailVerified && user?.email === 'rajebhauk0@gmail.com');

  useEffect(() => {
    let active = true;
    setCity(donor?.city || '');
    setHospitalName('');
    setUrgency('critical');
    setMessage('');
    setError(null);
    setSentId(null);
    setDirectWhatsAppDigits(null);
    setDirectPhoneDisplay(null);
    setDirectTelHref(null);
    setDirectContactPref('whatsapp_and_call');
    setCopiedMsg(false);
    setHospitalScreeningAck(false);

    if (!donor || !user || donor.isSample) {
      return () => {
        active = false;
      };
    }

    const preloadContact = async () => {
      if (hasAdminPrivilege || donor.ownerUid === user.uid) {
        try {
          const priv = await getDonorPrivateRecord(donor.id);
          const chosenContact = priv?.donationContactNumber || priv?.mobileNumber;
          if (active && chosenContact) {
            setDirectPhoneDisplay(chosenContact);
            setDirectWhatsAppDigits(extractWhatsAppPhone(chosenContact));
            setDirectTelHref(extractTelHref(chosenContact));
            setDirectContactPref(priv?.contactPreference || 'whatsapp_and_call');
            return;
          }
        } catch {
          // Fallback to checking prior approved requests
        }
      }

      const approvedContact = await getApprovedSharedContactForDonor(user.uid, donor.id);
      if (active && approvedContact) {
        setDirectPhoneDisplay(approvedContact);
        setDirectWhatsAppDigits(extractWhatsAppPhone(approvedContact));
        setDirectTelHref(extractTelHref(approvedContact));
      }
    };

    preloadContact();

    return () => {
      active = false;
    };
  }, [donor?.id, donor?.city, donor?.isSample, donor?.ownerUid, user?.uid, hasAdminPrivilege]);

  if (!donor) return null;

  const isSampleDonor = Boolean(donor.isSample && donor.ownerUid === 'sample_system_owner');
  const isFastEmergency = urgency === 'critical' || urgency === 'urgent';

  const urgencyLabel = (level: ContactUrgency) => {
    if (!isMr) {
      if (level === 'critical') return 'Critical (Fast)';
      if (level === 'urgent') return 'Urgent';
      return 'Planned';
    }
    if (level === 'critical') return 'अति तातडीचे (Fast)';
    if (level === 'urgent') return 'तातडीचे';
    return 'नियोजित';
  };

  const whatsappAlertText = buildHospitalDonorWhatsAppMessage({
    donorName: donor.displayName,
    bloodGroup: donor.bloodGroup,
    hospitalName: hospitalName.trim() || (isMr ? 'रुग्णालय रक्तपेढी' : 'Hospital Blood Bank'),
    city: city.trim() || donor.city,
    urgency,
    message:
      message.trim() ||
      (isMr ? 'तातडीच्या रक्ताची आवश्यकता आहे.' : 'Urgent blood requirement at hospital.'),
    isMr,
  });

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(whatsappAlertText);
      setCopiedMsg(true);
      setTimeout(() => setCopiedMsg(false), 2000);
    } catch {
      // Clipboard might be blocked in non-HTTPS contexts
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!user) {
      openAuthModal('signin');
      return;
    }

    if (hospitalName.trim().length < 2 || city.trim().length < 2 || message.trim().length < 5) {
      setError(
        isMr
          ? 'कृपया हॉस्पिटलचे नाव, शहर आणि थोडक्यात संदेश भरा.'
          : 'Please enter the hospital name, city, and a brief coordination note.'
      );
      return;
    }

    if (!hospitalScreeningAck) {
      setError(
        isMr
          ? 'रक्त वापरण्यापूर्वी हॉस्पिटलमध्ये HIV व सर्व रक्त तपासण्या केल्या जातील याची पुष्टी करणे आवश्यक आहे.'
          : 'Please confirm that mandatory HIV & TTI blood screening will be performed at the hospital before transfusion.'
      );
      return;
    }

    if (isSampleDonor) {
      setSubmitting(true);
      setTimeout(() => {
        setSubmitting(false);
        setSentId('sample_preview_request');
      }, 300);
      return;
    }

    // If direct donor WhatsApp digits are already resolved, launch the donor's WhatsApp
    // chat box synchronously inside the user's submit click gesture so popup blockers allow it.
    if (directWhatsAppDigits && waDirectLinkRef.current) {
      waDirectLinkRef.current.click();
    }

    setSubmitting(true);
    try {
      const id = await createContactRequest(
        user.uid,
        userProfile?.displayName || user.displayName || 'Sahyadri BloodLink Member',
        user.email || 'member@bloodbridge.local',
        donor,
        {
          hospitalName,
          city: city || donor.city,
          urgency,
          message,
        }
      );

      // Refresh private donor number if not already preloaded
      if (!directWhatsAppDigits && !donor.isSample && (hasAdminPrivilege || donor.ownerUid === user.uid)) {
        try {
          const priv = await getDonorPrivateRecord(donor.id);
          const chosenContact = priv?.donationContactNumber || priv?.mobileNumber;
          if (chosenContact) {
            setDirectPhoneDisplay(chosenContact);
            setDirectWhatsAppDigits(extractWhatsAppPhone(chosenContact));
            setDirectTelHref(extractTelHref(chosenContact));
            setDirectContactPref(priv?.contactPreference || 'whatsapp_and_call');
          }
        } catch {
          // Non-fatal: standard consent dashboard flow still works
        }
      }

      setSentId(id);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : isMr
            ? 'संपर्क विनंती पाठवता आली नाही.'
            : 'Unable to send contact request.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-donor-title"
    >
      <div className="relative w-full max-w-lg bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xl max-h-[90vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close contact dialog"
          className="absolute top-4 right-4 p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-11 h-11 rounded-xl bg-red-50 border border-red-100 flex items-center justify-center shrink-0">
            <span className="font-mono text-base font-bold text-[#E63946]">{donor.bloodGroup}</span>
          </div>
          <div>
            <h2 id="contact-donor-title" className="font-display text-xl font-bold text-[#111827]">
              {isMr
                ? `${donor.displayName} यांच्याशी संपर्क विनंती`
                : `Request Contact with ${donor.displayName}`}
            </h2>
            <p className="text-xs text-slate-500">
              {donor.city}, {donor.state} · {donor.areaLabel}
            </p>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-start gap-2.5 mb-5">
          <Lock className="w-4 h-4 text-[#E63946] shrink-0 mt-0.5" />
          <span>
            {isMr
              ? 'रक्तदात्यांचा फोन नंबर सार्वजनिकरीत्या दिसत नाही. विनंती रक्तदात्याच्या डॅशबोर्डवर जाते व त्यांनी संमती दिल्यावर (किंवा अधिकृत अ‍ॅडमिन हॉस्पिटल डेस्कसाठी) थेट WhatsApp/कॉल संपर्क उपलब्ध होतो.'
              : 'Donor phone numbers stay private until consent. Requests go straight to the donor dashboard; once approved (or for verified admin hospital desks), direct WhatsApp messaging unlocks.'}
          </span>
        </div>

        {sentId ? (
          <div className="py-4 text-center space-y-4">
            <div className="mx-auto w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-700">
              <CheckCircle2 className="w-6 h-6" />
            </div>

            <div>
              <h3 className="font-display text-lg font-bold text-[#111827]">
                {isSampleDonor
                  ? isMr
                    ? 'नमुना संपर्क विनंती पाहिली गेली'
                    : 'Demo Contact Request Previewed'
                  : isMr
                    ? 'हॉस्पिटल विनंती यशस्वीरीत्या पाठवली गेली'
                    : 'Hospital Request Sent'}
              </h3>
              <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">
                {donor.isSample
                  ? isMr
                    ? 'ही नमुना (Demo) रक्तदात्याची नोंद असल्याने यामध्ये खरा मोबाईल नंबर नसतो. खऱ्या नोंदणीकृत रक्तदात्याला विनंती पाठवल्यास (अ‍ॅडमिन खात्यासाठी लगेच किंवा दात्याच्या मंजुरीनंतर) थेट त्यांच्या नंबरवर WhatsApp उघडतो.'
                    : 'This is a demo sample donor record and has no real phone number. With a live registered donor, WhatsApp opens directly to their number once approved (or immediately for authorized admin accounts).'
                  : directWhatsAppDigits
                    ? isMr
                      ? 'रक्तदात्याचा संपर्क क्रमांक उपलब्ध आहे. खालील बटणावर क्लिक करताच थेट त्यांच्या नंबरवर WhatsApp चॅट उघडेल.'
                      : 'Direct donor contact is available for your authorized account. Tap below to open WhatsApp directly to this donor’s number.'
                    : isMr
                      ? 'प्रायव्हसी नियमांनुसार रक्तदात्याचा मोबाईल नंबर गोपनीय ठेवला आहे. तुमची विनंती त्यांच्या डॅशबोर्डवर गेली आहे — त्यांनी मंजुरी देताच तुमच्या डॅशबोर्ड → पाठवलेल्या संपर्क विनंत्या मध्ये त्यांच्या नंबरसह थेट WhatsApp बटण दिसेल.'
                      : 'To protect donor privacy, their phone number stays hidden until they click Approve in their Dashboard. Once approved, the direct WhatsApp Donor button unlocks in your Dashboard → Outgoing Requests.'}
              </p>
            </div>

            {/* WhatsApp Emergency Action Box */}
            <div
              className={`p-4 rounded-xl border text-left space-y-3 ${
                directWhatsAppDigits
                  ? 'bg-emerald-50/70 border-emerald-200'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div
                className={`flex items-center gap-2 text-xs font-semibold ${
                  directWhatsAppDigits ? 'text-emerald-900' : 'text-slate-800'
                }`}
              >
                <MessageCircle
                  className={`w-4 h-4 shrink-0 ${
                    directWhatsAppDigits ? 'text-emerald-700' : 'text-slate-600'
                  }`}
                />
                {directWhatsAppDigits ? (
                  <span>
                    {isMr
                      ? `रक्तदानाचा संपर्क क्रमांक: ${directPhoneDisplay || `+${directWhatsAppDigits}`}`
                      : `Donation Contact: ${directPhoneDisplay || `+${directWhatsAppDigits}`}`}
                    {directContactPref === 'whatsapp_only'
                      ? isMr
                        ? ' · (फक्त WhatsApp प्राधान्य)'
                        : ' · (WhatsApp Only preferred)'
                      : directContactPref === 'call_only'
                        ? isMr
                          ? ' · (कॉल प्राधान्य)'
                          : ' · (Call preferred)'
                        : ''}
                  </span>
                ) : (
                  <span>
                    {isMr
                      ? 'रक्तदात्याचा नंबर अद्याप उपलब्ध नाही — ग्रुप/सहकाऱ्यांसाठी संदेश शेअर करा'
                      : 'Donor number pending consent — forward alert to a group or coordinator'}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {directWhatsAppDigits ? (
                  <a
                    href={buildWhatsAppDirectUrl(directWhatsAppDigits, whatsappAlertText)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    {isMr
                      ? `${donor.displayName} यांना थेट WhatsApp करा`
                      : `Message ${donor.displayName} on WhatsApp`}
                  </a>
                ) : (
                  <a
                    href={buildWhatsAppShareUrl(whatsappAlertText)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-800 text-xs font-semibold hover:border-emerald-500 hover:text-emerald-700 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 text-emerald-600" />
                    {isMr ? 'WhatsApp ग्रुप / सहकाऱ्याला शेअर करा' : 'Forward to WhatsApp Group'}
                  </a>
                )}

                {directTelHref && (
                  <a
                    href={directTelHref}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-emerald-300 text-emerald-900 text-xs font-semibold hover:bg-emerald-50 transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    {isMr ? 'थेट कॉल' : 'Call Now'}
                  </a>
                )}

                <button
                  type="button"
                  onClick={handleCopyMessage}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-medium hover:bg-slate-50 transition-colors"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copiedMsg
                    ? isMr
                      ? 'कॉपी झाले!'
                      : 'Copied!'
                    : isMr
                      ? 'संदेश कॉपी करा'
                      : 'Copy Text'}
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-[#111827] text-white text-sm font-medium hover:bg-slate-800 transition-colors"
            >
              {isMr ? 'पूर्ण' : 'Done'}
            </button>
          </div>
        ) : !user ? (
          <div className="py-4">
            <p className="text-sm text-slate-600 mb-5">
              {isMr
                ? 'रक्तदात्यांच्या सुरक्षिततेसाठी संपर्क विनंती पाठवण्यापूर्वी कृपया साइन इन करा.'
                : 'To protect donor safety and prevent spam, please sign in with your verified account before sending a contact request.'}
            </p>
            <button
              type="button"
              onClick={() => openAuthModal('signin')}
              className="w-full px-5 py-3 rounded-xl bg-[#E63946] text-white text-sm font-semibold hover:bg-[#d32f3c] transition-colors"
            >
              {isMr ? 'संपर्क विनंतीसाठी साइन इन करा' : 'Sign In to Request Contact'}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {isMr ? 'हॉस्पिटलचे नाव' : 'Hospital Name'}
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={hospitalName}
                  onChange={(e) => setHospitalName(e.target.value)}
                  placeholder={isMr ? 'उदा. रुबी हॉल क्लिनिक' : 'e.g., Ruby Hall Clinic'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {isMr ? 'शहर' : 'City'}
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder={donor.city}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {isMr ? 'तातडीची पातळी' : 'Urgency Level'}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['critical', 'urgent', 'planned'] as ContactUrgency[]).map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setUrgency(level)}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                      urgency === level
                        ? 'bg-[#E63946] text-white border-[#E63946]'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {urgencyLabel(level)}
                  </button>
                ))}
              </div>
            </div>

            {isFastEmergency && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900 flex items-start gap-2.5">
                <Siren className="w-4 h-4 text-[#E63946] shrink-0 mt-0.5" />
                <span>
                  {isMr
                    ? 'फास्ट इमर्जन्सी मोड: सबमिट केल्यावर रक्तदात्याला डॅशबोर्डवर सर्वोच्च प्राधान्याचा अलर्ट जाईल आणि थेट WhatsApp संदेश पाठवण्याचा पर्याय तयार होईल.'
                    : 'Fast Emergency Mode: Submitting flags this as top-priority on the donor’s Dashboard and prepares an immediate WhatsApp alert message.'}
                </span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {isMr ? 'रक्तदात्यासाठी संदेश' : 'Message for Donor'}
              </label>
              <textarea
                required
                rows={3}
                maxLength={500}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={
                  isMr
                    ? 'ब्लड बँक वेळ, आवश्यक घटक (संपूर्ण रक्त/प्लेटलेट्स) आणि हॉस्पिटल वॉर्ड माहिती लिहा.'
                    : 'Share blood bank desk hours, required component (whole blood/platelets), and hospital wing.'
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#E63946]"
              />
            </div>

            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 space-y-2.5">
              <div className="flex items-start gap-2 text-xs text-amber-950">
                <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>
                  <strong className="block">
                    {isMr
                      ? 'रक्त तपासणी इशारा (HIV / संक्रमण संरक्षण):'
                      : 'Pre-Transfusion Screening Warning (HIV / TTI Safety):'}
                  </strong>
                  {isMr
                    ? 'रक्तदात्याला HIV, Hepatitis B/C किंवा इतर संसर्ग असू शकतो याची तपासणी प्लॅटफॉर्म करत नाही. रुग्णाला रक्त देण्यापूर्वी परवानाधारक ब्लड बँकेत सर्व रक्त तपासण्या करणे बंधनकारक आहे.'
                    : 'Sahyadri BloodLink does not test donors for HIV or infections. Licensed hospital lab testing is mandatory before transfusion.'}
                </span>
              </div>

              <label className="flex items-start gap-2.5 text-xs text-amber-950 font-medium cursor-pointer">
                <input
                  type="checkbox"
                  required
                  checked={hospitalScreeningAck}
                  onChange={(e) => setHospitalScreeningAck(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-amber-400 text-[#E63946] focus:ring-[#E63946]"
                />
                <span>
                  {isMr
                    ? 'मी पुष्टी करतो/करते की रक्त स्वीकारण्यापूर्वी हॉस्पिटल/ब्लड बँकेत HIV (1 & 2), Hepatitis B/C, Malaria, Syphilis आणि Cross-Match तपासणी केली जाईल.'
                    : 'I confirm that HIV (1 & 2), Hepatitis B/C, Malaria, Syphilis & Cross-Match screening will be done at a licensed blood bank before transfusion.'}
                </span>
              </label>
            </div>

            {directWhatsAppDigits && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2.5">
                <MessageCircle className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>
                  {isMr
                    ? `रक्तदात्याचा WhatsApp क्रमांक तयार (${directPhoneDisplay || `+${directWhatsAppDigits}`}): विनंती पाठवताच थेट त्यांचा WhatsApp चॅट बॉक्स उघडेल.`
                    : `Donor WhatsApp ready (${directPhoneDisplay || `+${directWhatsAppDigits}`}): Submitting will immediately open their direct WhatsApp chat box.`}
                </span>
              </div>
            )}

            {directWhatsAppDigits && (
              <a
                ref={waDirectLinkRef}
                href={buildWhatsAppDirectUrl(directWhatsAppDigits, whatsappAlertText)}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden"
                aria-hidden="true"
              >
                Open Donor WhatsApp
              </a>
            )}

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
              >
                {isMr ? 'रद्द करा' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E63946] text-white text-sm font-semibold hover:bg-[#d32f3c] disabled:opacity-60 transition-colors"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {isMr ? 'पाठवत आहे...' : 'Sending...'}
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    {isMr
                      ? directWhatsAppDigits
                        ? 'विनंती पाठवा व WhatsApp चॅट उघडा'
                        : isFastEmergency
                          ? 'तातडीची विनंती व WhatsApp तयार करा'
                          : 'संपर्क विनंती पाठवा'
                      : directWhatsAppDigits
                        ? 'Send Request & Open WhatsApp Chat'
                        : isFastEmergency
                          ? 'Send Urgent Request & Prepare WhatsApp'
                          : 'Send Contact Request'}
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
