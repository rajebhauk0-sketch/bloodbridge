import { PhoneCall } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface HelplineItem {
  number: string;
  enTitle: string;
  mrTitle: string;
  enDesc: string;
  mrDesc: string;
}

const HELPLINES: HelplineItem[] = [
  {
    number: '108',
    enTitle: 'Emergency Ambulance',
    mrTitle: 'तातडीची रुग्णवाहिका',
    enDesc: '24x7 medical & trauma dispatch',
    mrDesc: '२४ तास मोफत रुग्णवाहिका सेवा',
  },
  {
    number: '104',
    enTitle: 'Health & Blood Helpline',
    mrTitle: 'आरोग्य व रक्तपेढी सेवा',
    enDesc: 'Medical advice & blood bank info',
    mrDesc: 'वैद्यकीय सल्ला व रक्तपेढी माहिती',
  },
  {
    number: '102',
    enTitle: 'Maternal Ambulance',
    mrTitle: 'जननी शिशु रुग्णवाहिका',
    enDesc: 'Maternity & infant transport',
    mrDesc: 'गरोदर माता व बालकांसाठी सेवा',
  },
  {
    number: '112',
    enTitle: 'National Emergency',
    mrTitle: 'राष्ट्रीय आपत्कालीन मदत',
    enDesc: 'Unified police, fire & medical',
    mrDesc: 'त्वरित पोलीस व आपत्कालीन मदत',
  },
];

export function EmergencyHelplinesStrip({ compact = false }: { compact?: boolean }) {
  const { isMr } = useLanguage();

  return (
    <section
      aria-label="Emergency helplines"
      className={`bg-white border border-slate-200 rounded-2xl ${compact ? 'p-4' : 'p-5 sm:p-6'}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
        <div>
          <p className="text-xs font-semibold text-[#E63946]">
            {isMr ? '२४x७ तातडीचे हेल्पलाईन नंबर' : '24x7 Emergency Helplines [तातडीचे हेल्पलाईन]'}
          </p>
          {!compact && (
            <h2 className="font-display text-base sm:text-lg font-bold text-[#111827]">
              {isMr
                ? 'रुग्णवाहिका व वैद्यकीय मदतीसाठी थेट कॉल करा'
                : 'Tap to Call Ambulance & Health Helplines'}
            </h2>
          )}
        </div>
        <span className="text-[11px] text-slate-500">
          {isMr ? 'टोल-फ्री सेवा (भारत)' : 'Toll-Free (India)'}
        </span>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {HELPLINES.map((item) => (
          <a
            key={item.number}
            href={`tel:${item.number}`}
            className="group rounded-xl bg-[#F8FAFC] border border-slate-200 hover:border-[#E63946] p-3.5 transition-colors flex flex-col justify-between"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xl font-bold text-[#E63946] tabular-nums">
                {item.number}
              </span>
              <PhoneCall className="w-4 h-4 text-slate-400 group-hover:text-[#E63946] transition-colors shrink-0" />
            </div>
            <div className="mt-2">
              <div className="text-xs font-bold text-[#111827]">
                {isMr ? item.mrTitle : item.enTitle}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {isMr ? item.mrDesc : `${item.enDesc} [${item.mrTitle}]`}
              </div>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}
