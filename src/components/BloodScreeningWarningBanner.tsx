import { ShieldAlert } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface BloodScreeningWarningBannerProps {
  variant?: 'hospital' | 'donor-exclusion';
  className?: string;
}

export function BloodScreeningWarningBanner({
  variant = 'hospital',
  className = '',
}: BloodScreeningWarningBannerProps) {
  const { isMr } = useLanguage();

  if (variant === 'donor-exclusion') {
    return (
      <div
        role="alert"
        className={`rounded-2xl bg-red-50 border border-red-200 p-4 sm:p-5 flex items-start gap-3.5 ${className}`}
      >
        <div className="w-9 h-9 rounded-xl bg-red-100 text-[#B91C1C] flex items-center justify-center shrink-0 mt-0.5">
          <ShieldAlert className="w-5 h-5" />
        </div>
        <div className="text-xs sm:text-sm text-red-950 space-y-1">
          <p className="font-bold text-[#991B1B]">
            {isMr
              ? 'वैद्यकीय अपात्रता इशारा: HIV किंवा रक्तजन्य आजार असल्यास रक्तदान करू नका'
              : 'Medical Safety Warning: Do Not Register if You Have HIV or Blood-Borne Infections'}
          </p>
          <p className="leading-relaxed text-red-900">
            {isMr
              ? 'जर तुम्हाला HIV / AIDS, Hepatitis B (HBV), Hepatitis C (HCV), Syphilis, मलेरिया किंवा इतर कोणताही रक्तजन्य संसर्ग असेल, तर कृपया रक्तदाता म्हणून नोंदणी करू नका किंवा रक्तदान करू नका. हॉस्पिटल ब्लड बँकेत रक्तदानापूर्वी प्रत्येक रक्तदात्याची अनिवार्य HIV व संक्रमण तपासणी (TTI Screening) केली जाते.'
              : 'If you have ever tested positive for HIV/AIDS, Hepatitis B or C, Syphilis, Malaria, or any active transmissible blood infection, do not register or donate blood. All licensed hospitals enforce mandatory HIV & TTI lab screening before accepting any donation.'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      role="alert"
      className={`rounded-2xl bg-amber-50 border border-amber-300 p-4 sm:p-5 flex items-start gap-3.5 ${className}`}
    >
      <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center shrink-0 mt-0.5">
        <ShieldAlert className="w-5 h-5" />
      </div>
      <div className="text-xs sm:text-sm text-amber-950 space-y-1">
        <p className="font-bold text-amber-950">
          {isMr
            ? 'महत्त्वाची सुरक्षा सूचना: रुग्णाला रक्त देण्यापूर्वी HIV व सर्व रक्त तपासण्या अनिवार्य'
            : 'Mandatory Blood Safety Warning: Lab-Test for HIV & Infections Before Transfusion'}
        </p>
        <p className="leading-relaxed text-amber-900">
          {isMr
            ? 'Sahyadri BloodLink केवळ रक्तदात्यांशी संपर्क करून देणारे व्यासपीठ आहे — कोणत्याही दात्याचे रक्त HIV-मुक्त किंवा संसर्ग-मुक्त असल्याची वैद्यकीय हमी येथे दिली जात नाही. जर दात्याला HIV किंवा इतर आजार असतील तर धोका होऊ शकतो; त्यामुळे प्रत्येक हॉस्पिटल व ब्लड बँकेने रक्त घेण्यापूर्वी व वापरण्यापूर्वी HIV (1 & 2), Hepatitis B, Hepatitis C, Syphilis, Malaria आणि Cross-Matching तपासणी करणे कायदेशीररीत्या अनिवार्य आहे.'
            : 'Sahyadri BloodLink only coordinates voluntary contacts and does not medically certify any donor as HIV-free or infection-free. Hospitals and blood banks MUST perform mandatory laboratory screening for HIV (1 & 2), Hepatitis B, Hepatitis C, Syphilis, Malaria, and blood Cross-Matching before collecting or transfusing any unit.'}
        </p>
      </div>
    </div>
  );
}
