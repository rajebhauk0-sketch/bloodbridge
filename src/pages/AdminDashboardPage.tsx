import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { BloodCamp, ContactMessage, DonorPublic, EmergencyRequest } from '../types/bloodbridge';
import { useAuth } from '../context/AuthContext';
import {
  adminClearSampleDataset,
  adminDeleteBloodCamp,
  adminDeleteEmergency,
  adminListAllBloodCamps,
  adminListAllContactMessages,
  adminListAllDonors,
  adminListAllEmergencies,
  adminMarkMessageReviewed,
  adminSeedSampleDataset,
  adminVerifyBloodCamp,
  adminVerifyDonor,
  adminVerifyEmergency,
  deleteDonorRegistration,
} from '../lib/firestoreService';

export function AdminDashboardPage() {
  const { user, isAdmin, openAuthModal } = useAuth();
  const [tab, setTab] = useState<'donors' | 'emergencies' | 'camps' | 'messages'>('donors');
  const [donors, setDonors] = useState<DonorPublic[]>([]);
  const [emergencies, setEmergencies] = useState<EmergencyRequest[]>([]);
  const [camps, setCamps] = useState<BloodCamp[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadAll = async () => {
    if (!user || !isAdmin) return;
    setLoading(true);
    try {
      const [d, e, c, m] = await Promise.all([
        adminListAllDonors(),
        adminListAllEmergencies(),
        adminListAllBloodCamps(),
        adminListAllContactMessages(),
      ]);
      setDonors(d);
      setEmergencies(e);
      setCamps(c);
      setMessages(m);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [user, isAdmin]);

  if (!user) {
    return (
      <div className="bg-transparent min-h-[calc(100vh-4rem)] py-16 px-4 flex items-center justify-center">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center">
          <h1 className="font-display text-2xl font-bold text-[#111827]">Admin Console</h1>
          <p className="mt-2 text-sm text-slate-600">
            Sign in with an authorized administrator account to verify donor registrations and
            manage emergency requests.
          </p>
          <button
            type="button"
            onClick={() => openAuthModal('signin')}
            className="mt-6 px-5 py-3 rounded-xl bg-[#111827] text-white text-sm font-semibold"
          >
            Sign In
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="bg-transparent min-h-[calc(100vh-4rem)] py-16 px-4 flex items-center justify-center">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center">
          <h1 className="font-display text-xl font-bold text-[#111827]">
            Administrator Access Required
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Your account ({user.email}) does not currently have administrator privileges.
          </p>
        </div>
      </div>
    );
  }

  const handleSeedSample = async () => {
    setBusyAction('seed');
    setNotice(null);
    try {
      await adminSeedSampleDataset(user.uid);
      await loadAll();
      setNotice('Sample donor and emergency records added to Firestore (tagged as Sample Data).');
    } finally {
      setBusyAction(null);
    }
  };

  const handleClearSample = async () => {
    setBusyAction('clear');
    setNotice(null);
    try {
      await adminClearSampleDataset();
      await loadAll();
      setNotice('Sample dataset records removed from Firestore.');
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="bg-transparent min-h-[calc(100vh-4rem)] py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E63946]">
              <ShieldCheck className="w-4 h-4" />
              Sahyadri BloodLink Verification & Operations
            </div>
            <h1 className="font-display text-2xl font-bold text-[#111827] mt-1">
              Admin Console
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={handleSeedSample}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-60"
            >
              {busyAction === 'seed' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Database className="w-3.5 h-3.5" />
              )}
              Load Sample Dataset
            </button>
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={handleClearSample}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Clear Sample Data
            </button>
            <button
              type="button"
              onClick={loadAll}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        {notice && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            {notice}
          </div>
        )}

        {/* Tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl w-fit">
          {(
            [
              { id: 'donors', label: `Donors (${donors.length})` },
              { id: 'emergencies', label: `Emergencies (${emergencies.length})` },
              { id: 'camps', label: `Blood Camps (${camps.length})` },
              { id: 'messages', label: `Inquiries (${messages.length})` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                tab === item.id
                  ? 'bg-white text-[#111827] shadow-sm'
                  : 'text-slate-600 hover:text-[#111827]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Table Content */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 overflow-x-auto">
          {tab === 'donors' && (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2.5 pr-4">Donor</th>
                  <th className="py-2.5 px-4">Blood</th>
                  <th className="py-2.5 px-4">Location</th>
                  <th className="py-2.5 px-4">Verification</th>
                  <th className="py-2.5 pl-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {donors.map((d) => (
                  <tr key={d.id}>
                    <td className="py-3 pr-4">
                      <div className="font-semibold text-[#111827]">{d.displayName}</div>
                      <div className="text-xs text-slate-500">
                        {d.availabilityStatus} {d.isSample ? '· Sample Data' : ''}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-[#E63946]">{d.bloodGroup}</td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {d.city}, {d.state} ({d.areaLabel})
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold">
                      <span className={d.verified ? 'text-emerald-700' : 'text-amber-700'}>
                        {d.verified ? 'Verified' : 'Pending'}
                      </span>
                    </td>
                    <td className="py-3 pl-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={async () => {
                          await adminVerifyDonor(d.id, !d.verified);
                          await loadAll();
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800"
                      >
                        {d.verified ? 'Unverify' : 'Verify Donor'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteDonorRegistration(d.id);
                          await loadAll();
                        }}
                        aria-label="Delete donor"
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-[#E63946]"
                      >
                        <Trash2 className="w-3.5 h-3.5 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {tab === 'emergencies' && (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2.5 pr-4">Patient & Hospital</th>
                  <th className="py-2.5 px-4">Blood / Units</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 pl-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {emergencies.map((e) => (
                  <tr key={e.id}>
                    <td className="py-3 pr-4">
                      <div className="font-semibold text-[#111827]">{e.patientName}</div>
                      <div className="text-xs text-slate-500">
                        {e.hospitalName}, {e.city} {e.isSample ? '· Sample Data' : ''}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs">
                      <span className="font-bold text-[#E63946]">{e.requiredBloodGroup}</span> ·{' '}
                      {e.requiredUnits}u
                    </td>
                    <td className="py-3 px-4 text-xs capitalize">
                      {e.status} · {e.verified ? 'Verified' : 'Unverified'}
                    </td>
                    <td className="py-3 pl-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={async () => {
                          await adminVerifyEmergency(e.id, !e.verified);
                          await loadAll();
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#111827] text-white text-xs font-semibold"
                      >
                        {e.verified ? 'Unverify' : 'Verify'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await adminDeleteEmergency(e.id);
                          await loadAll();
                        }}
                        aria-label="Delete emergency request"
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-[#E63946]"
                      >
                        <Trash2 className="w-3.5 h-3.5 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {tab === 'camps' && (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2.5 pr-4">Camp Title</th>
                  <th className="py-2.5 px-4">Date & City</th>
                  <th className="py-2.5 px-4">Verification</th>
                  <th className="py-2.5 pl-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {camps.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3 pr-4">
                      <div className="font-semibold text-[#111827]">{c.title}</div>
                      <div className="text-xs text-slate-500">
                        {c.organizerName} {c.isSample ? '· Sample Data' : ''}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      <span className="font-mono font-semibold text-[#111827]">{c.campDate}</span> ·{' '}
                      {c.city}
                    </td>
                    <td className="py-3 px-4 text-xs capitalize">
                      {c.status} · {c.verified ? 'Verified' : 'Unverified'}
                    </td>
                    <td className="py-3 pl-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={async () => {
                          await adminVerifyBloodCamp(c.id, !c.verified);
                          await loadAll();
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#111827] text-white text-xs font-semibold"
                      >
                        {c.verified ? 'Unverify' : 'Verify Camp'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await adminDeleteBloodCamp(c.id);
                          await loadAll();
                        }}
                        aria-label="Delete blood camp"
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-[#E63946]"
                      >
                        <Trash2 className="w-3.5 h-3.5 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {tab === 'messages' && (
            <div className="space-y-4">
              {messages.length === 0 ? (
                <p className="text-sm text-slate-500">No contact inquiries yet.</p>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="text-sm font-semibold text-[#111827]">{m.subject}</div>
                      <div className="text-xs text-slate-500">
                        {m.name} ({m.email}) · Status: {m.status}
                      </div>
                      <p className="mt-2 text-xs text-slate-700">{m.message}</p>
                    </div>
                    {m.status === 'new' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await adminMarkMessageReviewed(m.id);
                          await loadAll();
                        }}
                        className="px-3.5 py-2 rounded-xl bg-[#111827] text-white text-xs font-semibold whitespace-nowrap shrink-0"
                      >
                        Mark Reviewed
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
