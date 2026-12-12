export function PrivacyPolicyPage() {
  return (
    <div className="bg-transparent min-h-[calc(100vh-4rem)] py-12">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 space-y-6">
        <div>
          <p className="text-xs font-semibold text-[#E63946] mb-2">Privacy & Safety Policy</p>
          <h1 className="font-display text-3xl font-bold text-[#111827] tracking-tight">
            Sahyadri BloodLink Privacy Policy
          </h1>
          <p className="mt-2 text-xs text-slate-500">Last updated: December 2026</p>
        </div>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-[#111827]">
            1. Split Storage & Private Contact Protection
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Sahyadri BloodLink isolates personal contact details (mobile numbers, email addresses, age,
            and exact pincode) in protected private records readable only by the donor and
            authorized platform administrators. Public donor search displays only your chosen
            display name, blood group, state, city, broad neighborhood label, availability status,
            and last donation date.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-[#111827]">
            2. Consent-Based Contact Exchange
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Your phone number or email is never revealed automatically. When a verified member
            submits a hospital contact request, you review the hospital name, city, and urgency
            message inside your User Dashboard and choose whether to approve and share contact
            details or decline.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-[#111827]">
            3. Coarse Location Boundaries
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Sahyadri BloodLink never collects or displays precise GPS coordinates or street-level home
            addresses of donors. Matching operates strictly at the city and broad neighborhood level.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-[#111827]">
            4. Medical & Emergency Disclaimers
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Sahyadri BloodLink is a voluntary donor coordination tool, not a healthcare provider or blood
            bank. Donor medical eligibility, infectious disease screening, and blood group
            compatibility must always be verified by qualified medical professionals. Submitting an
            emergency request does not guarantee blood availability, and the AI availability
            dashboard provides estimated network insights only.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-[#111827]">
            5. Your Control & Deletion Rights
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            You may hide your donor listing from public search, update your availability status, or
            permanently delete both your public and private donor records at any time from your
            User Dashboard.
          </p>
        </section>
      </div>
    </div>
  );
}
