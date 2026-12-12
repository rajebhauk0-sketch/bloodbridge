import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    q: 'Are donor phone numbers visible publicly on Sahyadri BloodLink?',
    a: 'No. Donor phone numbers, email addresses, and exact pincodes are stored in an isolated private collection and are never returned in public search queries. Requesters send a structured hospital contact request, and contact details are shared only if the donor explicitly approves.',
  },
  {
    q: 'Does submitting an emergency request guarantee blood availability?',
    a: 'No. Submitting an emergency request notifies the Sahyadri BloodLink network and surfaces your hospital need, but it does not guarantee blood availability or donor response time. Always coordinate directly with licensed hospital blood banks and emergency medical services.',
  },
  {
    q: 'Who confirms donor eligibility and blood compatibility?',
    a: 'Qualified medical professionals at a licensed hospital or blood center must always perform hemoglobin checks, health history screening, infectious disease testing, and blood cross-matching before any donation or transfusion.',
  },
  {
    q: 'How does the Blood Availability Predictor work?',
    a: 'It aggregates anonymous donor counts by blood group and city alongside open emergency unit requests to highlight potential shortages and suggest broader search regions. It is an estimated availability tool, not a medical prediction.',
  },
  {
    q: 'How often can a healthy volunteer donate whole blood?',
    a: 'Most national blood transfusion guidelines require at least 90 days (3 months) between whole blood donations for men and 120 days for women, subject to medical officer evaluation at the donation center.',
  },
  {
    q: 'How can I update my availability or remove my donor profile?',
    a: 'Sign in and open your User Dashboard. You can switch your status between Available, Recently Donated, and Unavailable, hide yourself from the public directory, or permanently delete your donor registration at any time.',
  },
];

export function FaqPage() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="bg-transparent min-h-[calc(100vh-4rem)] py-12">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <p className="text-xs font-semibold text-[#E63946] mb-2">Frequently Asked Questions</p>
        <h1 className="font-display text-3xl font-bold text-[#111827] tracking-tight">
          Safety, privacy, and how Sahyadri BloodLink works
        </h1>
        <p className="mt-2 text-sm text-slate-600 mb-8">
          Clear answers on donor verification, consent-based contact sharing, and clinical
          procedures.
        </p>

        <div className="space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={item.q}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
                >
                  <span className="font-display text-sm sm:text-base font-semibold text-[#111827]">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 pt-1 text-sm text-slate-600 leading-relaxed border-t border-slate-100">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
