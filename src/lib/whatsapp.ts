import { BloodGroup, ContactUrgency } from '../types/bloodbridge';

/**
 * Extracts a normalized WhatsApp-compatible phone digit string (e.g. 9198XXXXXXXX)
 * from a user-entered mobile number or contact string. Returns null if the input
 * is an email or lacks enough digits.
 */
export function extractWhatsAppPhone(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // If the string looks primarily like an email with no phone-length digits, return null.
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) return null;

  // 10-digit Indian mobile number -> prepend country code 91
  if (digits.length === 10) {
    return `91${digits}`;
  }

  // 11-digit number starting with leading 0 (e.g., 09876543210) -> 91 + 10 digits
  if (digits.length === 11 && digits.startsWith('0')) {
    return `91${digits.slice(1)}`;
  }

  return digits;
}

/**
 * Returns a tel: URI if valid phone digits are present, otherwise null.
 */
export function extractTelHref(raw: string | undefined | null): string | null {
  const waDigits = extractWhatsAppPhone(raw);
  if (!waDigits) return null;
  return `tel:+${waDigits}`;
}

export function buildWhatsAppDirectUrl(phoneDigits: string, text: string): string {
  return `https://wa.me/${phoneDigits}?text=${encodeURIComponent(text)}`;
}

export function buildWhatsAppShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

interface HospitalDonorWhatsAppParams {
  donorName: string;
  bloodGroup: BloodGroup;
  hospitalName: string;
  city: string;
  urgency: ContactUrgency;
  message: string;
  isMr: boolean;
}

export function buildHospitalDonorWhatsAppMessage({
  donorName,
  bloodGroup,
  hospitalName,
  city,
  urgency,
  message,
  isMr,
}: HospitalDonorWhatsAppParams): string {
  if (isMr) {
    const urgencyLabel =
      urgency === 'critical'
        ? 'अति तातडीची (Fast Emergency)'
        : urgency === 'urgent'
          ? 'तातडीची (Urgent)'
          : 'नियोजित (Planned)';

    return [
      `नमस्कार ${donorName},`,
      `Sahyadri BloodLink कडून तातडीचा रक्तदान संदेश:`,
      ``,
      `रक्तगट आवश्यकता: ${bloodGroup}`,
      `तातडीची पातळी: ${urgencyLabel}`,
      `हॉस्पिटल: ${hospitalName}`,
      `शहर: ${city}`,
      `संदेश: ${message.trim()}`,
      ``,
      `तुम्ही उपलब्ध असल्यास कृपया त्वरित उत्तर द्या. तुमचे रक्तदान एखाद्याचा जीव वाचवू शकते.`,
      `महत्त्वाची सुरक्षा सूचना: रक्तदानापूर्वी हॉस्पिटल ब्लड बँकेत HIV, Hepatitis B/C, Malaria व Cross-Match तपासणी अनिवार्य राहील.`,
    ].join('\n');
  }

  const urgencyLabel =
    urgency === 'critical'
      ? 'CRITICAL / FAST EMERGENCY'
      : urgency === 'urgent'
        ? 'URGENT'
        : 'Planned';

  return [
    `Hello ${donorName},`,
    `Urgent Sahyadri BloodLink coordination request:`,
    ``,
    `Blood Group Needed: ${bloodGroup}`,
    `Urgency: ${urgencyLabel}`,
    `Hospital: ${hospitalName}`,
    `City: ${city}`,
    `Details: ${message.trim()}`,
    ``,
    `Please reply if you are available to donate or coordinate at the hospital blood bank.`,
    `Safety Notice: Mandatory hospital HIV, Hepatitis B/C, Malaria & Cross-Match screening applies prior to transfusion.`,
  ].join('\n');
}
