import { useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Info,
  Loader2,
  MapPin,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  BLOOD_GROUPS,
  BloodGroup,
  DonorPublic,
  EmergencyRequest,
  PageRoute,
  PredictorAnalysis,
} from '../types/bloodbridge';
import { SAMPLE_DONORS, SAMPLE_EMERGENCIES } from '../data/sampleSeed';

interface PredictorPageProps {
  donors: DonorPublic[];
  emergencies: EmergencyRequest[];
  onNavigate: (page: PageRoute, presetBloodGroup?: BloodGroup) => void;
}

export function PredictorPage({ donors, emergencies, onNavigate }: PredictorPageProps) {
  const [previewSample, setPreviewSample] = useState(false);
  const [focusCity, setFocusCity] = useState('');
  const [focusBloodGroup, setFocusBloodGroup] = useState('');
  const [aiAnalysis, setAiAnalysis] = useState<PredictorAnalysis | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const activeDonors = useMemo(() => {
    if (donors.length > 0) return donors;
    return previewSample ? SAMPLE_DONORS : [];
  }, [donors, previewSample]);

  const activeEmergencies = useMemo(() => {
    if (emergencies.length > 0) return emergencies.filter((e) => e.status === 'active');
    return previewSample ? SAMPLE_EMERGENCIES : [];
  }, [emergencies, previewSample]);

  const bloodSummary = useMemo(() => {
    return BLOOD_GROUPS.map((bg) => {
      const matchingDonors = activeDonors.filter((d) => d.bloodGroup === bg);
      const availableCount = matchingDonors.filter(
        (d) => d.availabilityStatus === 'Available'
      ).length;
      const demandUnits = activeEmergencies
        .filter((e) => e.requiredBloodGroup === bg)
        .reduce((sum, item) => sum + item.requiredUnits, 0);

      let statusLabel: 'Critical Shortage' | 'Low Availability' | 'Moderate Supply' | 'Adequate Supply' =
        'Adequate Supply';
      if (availableCount === 0 && (demandUnits > 0 || activeDonors.length > 0)) {
        statusLabel = 'Critical Shortage';
      } else if (availableCount <= 1 || demandUnits > availableCount) {
        statusLabel = 'Low Availability';
      } else if (availableCount <= 3) {
        statusLabel = 'Moderate Supply';
      }

      return {
        bloodGroup: bg,
        availableCount,
        totalCount: matchingDonors.length,
        demandUnits,
        statusLabel,
      };
    });
  }, [activeDonors, activeEmergencies]);

  const citySummary = useMemo(() => {
    const cityMap = new Map<
      string,
      { city: string; availableDonors: number; totalDonors: number; activeRequestUnits: number; activeRequestsCount: number }
    >();

    for (const d of activeDonors) {
      const key = d.city.trim();
      const entry = cityMap.get(key) || {
        city: key,
        availableDonors: 0,
        totalDonors: 0,
        activeRequestUnits: 0,
        activeRequestsCount: 0,
      };
      entry.totalDonors += 1;
      if (d.availabilityStatus === 'Available') entry.availableDonors += 1;
      cityMap.set(key, entry);
    }

    for (const e of activeEmergencies) {
      const key = e.city.trim();
      const entry = cityMap.get(key) || {
        city: key,
        availableDonors: 0,
        totalDonors: 0,
        activeRequestUnits: 0,
        activeRequestsCount: 0,
      };
      entry.activeRequestUnits += e.requiredUnits;
      entry.activeRequestsCount += 1;
      cityMap.set(key, entry);
    }

    return Array.from(cityMap.values()).sort(
      (a, b) => b.activeRequestUnits - a.activeRequestUnits || a.availableDonors - b.availableDonors
    );
  }, [activeDonors, activeEmergencies]);

  const deterministicAlerts = useMemo(() => {
    const alerts: string[] = [];
    for (const row of bloodSummary) {
      if (row.availableCount === 0 && activeDonors.length > 0) {
        alerts.push(
          `${row.bloodGroup} donor availability is currently critical (0 available donors in network). Try expanding your search area or checking adjacent cities.`
        );
      } else if (row.demandUnits > row.availableCount) {
        alerts.push(
          `${row.bloodGroup} demand (${row.demandUnits} units) exceeds currently available donors (${row.availableCount}). Broaden search radius or coordinate with regional blood centers.`
        );
      }
    }
    for (const c of citySummary) {
      if (c.activeRequestUnits > 0 && c.availableDonors <= 1) {
        alerts.push(
          `High demand vs. tight supply detected in ${c.city} (${c.activeRequestUnits} units requested, ${c.availableDonors} available donors).`
        );
      }
    }
    return alerts.slice(0, 5);
  }, [bloodSummary, citySummary, activeDonors.length]);

  const handleRunAiAnalysis = async () => {
    setAiLoading(true);
    setAiError(null);

    try {
      const res = await fetch('/api/predictor/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bloodSummary: bloodSummary.map(({ bloodGroup, availableCount, totalCount }) => ({
            bloodGroup,
            availableCount,
            totalCount,
          })),
          citySummary,
          focusCity,
          focusBloodGroup,
          totalDonors: activeDonors.length,
          activeRequests: activeEmergencies.length,
        }),
      });

      const rawText = await res.text();
      let data: ({ error?: string } & Partial<PredictorAnalysis>) | null = null;
      if (rawText) {
        try {
          data = JSON.parse(rawText) as { error?: string } & Partial<PredictorAnalysis>;
        } catch {
          data = null;
        }
      }
      if (!res.ok || !data) {
        throw new Error(
          data?.error ||
            'AI analysis endpoint requires the full-stack server; live statistical alerts below remain active.'
        );
      }
      setAiAnalysis(data as PredictorAnalysis);
    } catch (err: unknown) {
      setAiError(err instanceof Error ? err.message : 'Unable to reach AI availability analyzer.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="bg-transparent min-h-[calc(100vh-4rem)] py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E63946] mb-2">
              <Sparkles className="w-4 h-4" />
              Estimated Availability Feature
            </div>
            <h1 className="font-display text-3xl font-bold text-[#111827] tracking-tight">
              Blood Availability Predictor
            </h1>
            <p className="mt-2 text-sm text-slate-600 max-w-2xl">
              Analyzes registered Sahyadri BloodLink donor availability and active hospital requests to
              surface low-supply blood groups, high-demand cities, and smart search suggestions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {donors.length === 0 && (
              <button
                type="button"
                onClick={() => setPreviewSample((prev) => !prev)}
                className={`px-4 py-2.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                  previewSample
                    ? 'bg-[#111827] text-white border-[#111827]'
                    : 'bg-white text-[#111827] border-slate-300 hover:bg-slate-50'
                }`}
              >
                {previewSample ? 'Using Sample Dataset (Demo)' : 'Load Sample Preview (Demo)'}
              </button>
            )}
            <button
              type="button"
              onClick={handleRunAiAnalysis}
              disabled={aiLoading || activeDonors.length === 0}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E63946] text-white text-sm font-semibold hover:bg-[#d32f3c] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              {aiLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Analyzing Network...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Generate AI Insights
                </>
              )}
            </button>
          </div>
        </div>

        {/* Explicit Non-Medical Disclaimer */}
        <div className="mb-8 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex items-start gap-3">
          <Info className="w-5 h-5 text-[#E63946] shrink-0 mt-0.5" />
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            <strong className="text-[#111827]">Important Notice:</strong> This is an estimated
            network availability tool based on registered donor counts—not a medical prediction or
            hospital blood bank inventory guarantee. Eligibility and blood compatibility must be
            confirmed by qualified medical professionals.
          </p>
        </div>

        {activeDonors.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
            <Activity className="w-8 h-8 text-slate-400 mx-auto mb-3" />
            <h2 className="font-display text-lg font-bold text-[#111827]">
              No donor records available for analysis yet
            </h2>
            <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
              Register live donors or click <strong>Load Sample Preview (Demo)</strong> above to
              inspect availability predictions on clearly marked sample data.
            </p>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Focus Filters for AI Analysis */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Focus City (Optional)
                </label>
                <input
                  type="text"
                  value={focusCity}
                  onChange={(e) => setFocusCity(e.target.value)}
                  placeholder="e.g., Pune"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Focus Blood Group (Optional)
                </label>
                <select
                  value={focusBloodGroup}
                  onChange={(e) => setFocusBloodGroup(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                >
                  <option value="">All Blood Groups</option>
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>
              <div className="text-xs text-slate-500 pb-2">
                Analyzing <strong className="font-mono text-[#111827]">{activeDonors.length}</strong>{' '}
                donors and{' '}
                <strong className="font-mono text-[#111827]">{activeEmergencies.length}</strong>{' '}
                active emergency requests
                {donors.length === 0 && previewSample ? ' (Sample Data)' : ''}.
              </div>
            </div>

            {/* AI Response Panel */}
            {aiError && (
              <div className="bg-red-50 border border-red-200 rounded-2xl p-5 flex items-start gap-3 text-sm text-red-800">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">AI Analysis Request Issue</div>
                  <div className="mt-1 text-xs">{aiError}</div>
                </div>
              </div>
            )}

            {aiAnalysis && (
              <section className="bg-[#111827] text-white rounded-2xl p-6 sm:p-8 border border-slate-800">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#E63946] mb-2">
                  <Sparkles className="w-4 h-4" />
                  AI Estimated Availability Summary
                </div>
                <p className="text-base sm:text-lg font-medium leading-relaxed text-slate-100">
                  {aiAnalysis.headlineSummary}
                </p>

                <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5">
                    <h3 className="font-display text-sm font-bold text-white mb-3">
                      Low Availability Alerts
                    </h3>
                    <div className="space-y-3">
                      {aiAnalysis.lowAvailabilityAlerts.map((alert, idx) => (
                        <div key={idx} className="pb-3 border-b border-slate-800 last:border-0 last:pb-0">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-mono font-bold text-[#E63946]">
                              {alert.bloodGroup} · {alert.city}
                            </span>
                            <span className="text-amber-300 font-medium">{alert.severity}</span>
                          </div>
                          <p className="mt-1 text-xs text-slate-300">{alert.reason}</p>
                          <p className="mt-1 text-xs text-slate-400">{alert.recommendation}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5">
                    <h3 className="font-display text-sm font-bold text-white mb-3">
                      Smart Suggestions
                    </h3>
                    <ul className="space-y-2.5 text-xs text-slate-300">
                      {aiAnalysis.smartSuggestions.map((tip, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="font-mono text-[#E63946] font-bold">
                            0{idx + 1}.
                          </span>
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-4 pt-3 border-t border-slate-800 text-[11px] text-slate-400">
                      {aiAnalysis.disclaimer}
                    </p>
                  </div>
                </div>
              </section>
            )}

            {/* Blood Group Availability Matrix */}
            <section>
              <h2 className="font-display text-xl font-bold text-[#111827] mb-4">
                Blood Group Availability Status
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {bloodSummary.map((row) => {
                  const isCritical = row.statusLabel === 'Critical Shortage';
                  const isLow = row.statusLabel === 'Low Availability';
                  const statusClass = isCritical
                    ? 'text-[#E63946]'
                    : isLow
                      ? 'text-amber-700'
                      : 'text-emerald-700';

                  return (
                    <div
                      key={row.bloodGroup}
                      className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-2xl font-bold text-[#E63946]">
                          {row.bloodGroup}
                        </span>
                        <span className={`text-xs font-semibold ${statusClass}`}>
                          {row.statusLabel}
                        </span>
                      </div>

                      <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                        <div className="flex justify-between">
                          <span>Available donors</span>
                          <span className="font-mono font-semibold text-[#111827] tabular-nums">
                            {row.availableCount} / {row.totalCount}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Active units requested</span>
                          <span className="font-mono font-semibold text-[#111827] tabular-nums">
                            {row.demandUnits}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onNavigate('find-donors', row.bloodGroup)}
                        className="mt-4 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-[#111827] hover:border-[#E63946] hover:text-[#E63946] transition-colors"
                      >
                        <Search className="w-3.5 h-3.5" />
                        Search {row.bloodGroup} Donors
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Cities with High Demand & Live Heuristic Suggestions */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6">
                <h2 className="font-display text-lg font-bold text-[#111827] mb-4">
                  Cities by Demand & Donor Supply
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs text-slate-500">
                        <th className="py-2.5 pr-4 font-semibold">City</th>
                        <th className="py-2.5 px-4 font-semibold text-right">Available Donors</th>
                        <th className="py-2.5 px-4 font-semibold text-right">Units Requested</th>
                        <th className="py-2.5 pl-4 font-semibold text-right">Pressure</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {citySummary.map((c) => {
                        const highPressure = c.activeRequestUnits > c.availableDonors;
                        return (
                          <tr key={c.city} className="hover:bg-slate-50/80">
                            <td className="py-3 pr-4 font-medium text-[#111827] flex items-center gap-2">
                              <MapPin className="w-3.5 h-3.5 text-slate-400" />
                              {c.city}
                            </td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                              {c.availableDonors}
                            </td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                              {c.activeRequestUnits}
                            </td>
                            <td className="py-3 pl-4 text-right text-xs font-semibold">
                              <span
                                className={
                                  highPressure
                                    ? 'text-[#E63946]'
                                    : c.activeRequestUnits > 0
                                      ? 'text-amber-700'
                                      : 'text-emerald-700'
                                }
                              >
                                {highPressure
                                  ? 'High Demand'
                                  : c.activeRequestUnits > 0
                                    ? 'Moderate'
                                    : 'Balanced'}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6">
                <h2 className="font-display text-lg font-bold text-[#111827] mb-4">
                  Live Network Observations
                </h2>
                {deterministicAlerts.length === 0 ? (
                  <p className="text-sm text-slate-600">
                    All represented blood groups currently have baseline donor coverage across
                    active cities. Click <strong>Generate AI Insights</strong> for deeper regional
                    recommendations.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {deterministicAlerts.map((msg, idx) => (
                      <li
                        key={idx}
                        className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs text-slate-700 flex items-start gap-2.5 leading-relaxed"
                      >
                        <AlertTriangle className="w-4 h-4 text-[#E63946] shrink-0 mt-0.5" />
                        <span>{msg}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
