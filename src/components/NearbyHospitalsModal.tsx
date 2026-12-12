import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Droplets,
  Building2,
  CheckCircle2,
  Crosshair,
  ExternalLink,
  Landmark,
  List,
  Loader2,
  Map as MapIcon,
  MapPin,
  Navigation,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import {
  FacilityCategory,
  HospitalCostTier,
  HospitalSector,
  NearbyHospital,
  NearbyHospitalLocationInput,
  NearbyHospitalsResponse,
} from '../types/bloodbridge';
import { EmergencyHelplinesStrip } from './EmergencyHelplinesStrip';
import {
  detectApproximateLocationByIp,
  lookupNearbyHospitalsDirect,
  reverseGeocodeCoords,
} from '../lib/nearbyHospitals';
import { useLanguage } from '../context/LanguageContext';
import { lazyWithRetry } from '../lib/lazyRetry';

const NearbyHospitalsMap = lazyWithRetry(() =>
  import('./NearbyHospitalsMap').then((m) => ({ default: m.NearbyHospitalsMap }))
);

interface NearbyHospitalsModalProps {
  open: boolean;
  onClose: () => void;
  initialLocation?: NearbyHospitalLocationInput;
  initialFacilityFilter?: 'all' | FacilityCategory;
  onSelectHospital?: (hospital: NearbyHospital) => void;
}

export function NearbyHospitalsModal({
  open,
  onClose,
  initialLocation,
  initialFacilityFilter = 'all',
  onSelectHospital,
}: NearbyHospitalsModalProps) {
  const { isMr } = useLanguage();
  const [city, setCity] = useState(initialLocation?.city || '');
  const [area, setArea] = useState(initialLocation?.area || '');
  const [pincode, setPincode] = useState(initialLocation?.pincode || '');
  const [stateName, setStateName] = useState(initialLocation?.state || '');
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(
    initialLocation?.latitude !== undefined && initialLocation?.longitude !== undefined
      ? { latitude: initialLocation.latitude, longitude: initialLocation.longitude }
      : null
  );

  const [facilityFilter, setFacilityFilter] = useState<'all' | FacilityCategory>(initialFacilityFilter);
  const [sectorFilter, setSectorFilter] = useState<'all' | HospitalSector>('all');
  const [costFilter, setCostFilter] = useState<'all' | HospitalCostTier>('all');
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');

  const [loading, setLoading] = useState(false);
  const [locatingGps, setLocatingGps] = useState(false);
  const [gpsNotice, setGpsNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<NearbyHospitalsResponse | null>(null);

  const fetchNearbyHospitals = useCallback(
    async (payload: NearbyHospitalLocationInput) => {
      setError(null);
      setLoading(true);
      try {
        let shouldFallbackToDirect = false;

        try {
          const res = await fetch('/api/hospitals/nearby', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          const rawText = await res.text();
          let data: ({ error?: string } & Partial<NearbyHospitalsResponse>) | null = null;

          if (rawText) {
            try {
              data = JSON.parse(rawText) as { error?: string } & Partial<NearbyHospitalsResponse>;
            } catch {
              data = null;
            }
          }

          if (res.ok && data && Array.isArray(data.hospitals)) {
            setResult(data as NearbyHospitalsResponse);
            return;
          }

          // Static deployments (e.g. Vercel SPA) return HTML/plain-text 404 ("The page could not be found")
          if (!data || res.status === 405 || res.status >= 500 || (res.status === 404 && !data.error)) {
            shouldFallbackToDirect = true;
          } else {
            throw new Error(data.error || 'Unable to fetch nearby hospitals.');
          }
        } catch (apiErr: unknown) {
          if (
            apiErr instanceof TypeError ||
            (apiErr instanceof Error && /json|fetch|network/i.test(apiErr.message))
          ) {
            shouldFallbackToDirect = true;
          } else if (!shouldFallbackToDirect) {
            throw apiErr;
          }
        }

        if (shouldFallbackToDirect) {
          const directResult = await lookupNearbyHospitalsDirect(payload);
          setResult(directResult);
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Unable to fetch nearby hospitals.');
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!open) return;

    const nextCity = initialLocation?.city?.trim() || '';
    const nextArea = initialLocation?.area?.trim() || '';
    const nextPincode = initialLocation?.pincode?.trim() || '';
    const nextState = initialLocation?.state?.trim() || '';
    const hasCoords =
      initialLocation?.latitude !== undefined && initialLocation?.longitude !== undefined;

    setCity(nextCity);
    setArea(nextArea);
    setPincode(nextPincode);
    setStateName(nextState);
    setCoords(
      hasCoords
        ? { latitude: initialLocation!.latitude!, longitude: initialLocation!.longitude! }
        : null
    );
    setFacilityFilter(initialFacilityFilter);
    setSectorFilter('all');
    setCostFilter('all');
    setGpsNotice(null);
    setError(null);

    if (nextCity || nextArea || nextPincode || hasCoords) {
      fetchNearbyHospitals({
        city: nextCity,
        area: nextArea,
        pincode: nextPincode,
        state: nextState,
        latitude: initialLocation?.latitude,
        longitude: initialLocation?.longitude,
      });
    } else {
      setResult(null);
    }
  }, [
    open,
    initialLocation?.city,
    initialLocation?.area,
    initialLocation?.pincode,
    initialLocation?.state,
    initialLocation?.latitude,
    initialLocation?.longitude,
    initialFacilityFilter,
    fetchNearbyHospitals,
  ]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setGpsNotice(null);
    if (!city.trim() && !area.trim() && !pincode.trim() && !coords) {
      setError('Please enter your city, area, or pincode, or tap Use My GPS.');
      return;
    }
    fetchNearbyHospitals({
      city: city.trim(),
      area: area.trim(),
      pincode: pincode.trim(),
      state: stateName.trim(),
      latitude: coords?.latitude,
      longitude: coords?.longitude,
    });
  };

  const fallbackToNetworkLocation = async (reasonMessage: string) => {
    const approx = await detectApproximateLocationByIp();
    setLocatingGps(false);
    if (approx) {
      setArea(approx.area);
      setCity(approx.city);
      setStateName(approx.state);
      setPincode(approx.pincode);
      setCoords({ latitude: approx.latitude, longitude: approx.longitude });
      setGpsNotice(
        `${reasonMessage} Using approximate network location: ${approx.label}. You can refine Area or Pincode if needed.`
      );
      fetchNearbyHospitals({
        area: approx.area,
        city: approx.city,
        state: approx.state,
        pincode: approx.pincode,
        latitude: approx.latitude,
        longitude: approx.longitude,
      });
      return;
    }
    setError(
      `${reasonMessage} Please enter your City, Area, or 6-digit Pincode below, or tap a Quick City button.`
    );
  };

  const handleUseGps = () => {
    setError(null);
    setGpsNotice(null);
    setLocatingGps(true);

    if (!navigator.geolocation) {
      void fallbackToNetworkLocation('Browser GPS is unavailable on this device.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const nextCoords = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        };
        setCoords(nextCoords);

        const resolved = await reverseGeocodeCoords(nextCoords.latitude, nextCoords.longitude);
        const nextArea = resolved?.area || '';
        const nextCity = resolved?.city || '';
        const nextState = resolved?.state || '';
        const nextPincode = resolved?.pincode || '';

        setArea(nextArea);
        setCity(nextCity);
        setStateName(nextState);
        setPincode(nextPincode);
        setLocatingGps(false);

        if (resolved?.label) {
          setGpsNotice(`GPS detected: ${resolved.label}`);
        }

        fetchNearbyHospitals({
          area: nextArea,
          city: nextCity,
          state: nextState,
          pincode: nextPincode,
          latitude: nextCoords.latitude,
          longitude: nextCoords.longitude,
        });
      },
      (geoErr) => {
        const reason =
          geoErr.code === geoErr.PERMISSION_DENIED
            ? 'Device GPS permission is blocked here.'
            : geoErr.code === geoErr.TIMEOUT
              ? 'Device GPS timed out.'
              : 'Device GPS signal is unavailable.';
        void fallbackToNetworkLocation(reason);
      },
      { enableHighAccuracy: false, timeout: 6000, maximumAge: 300000 }
    );
  };

  const filteredHospitals = useMemo(() => {
    const list = result?.hospitals ?? [];
    return list.filter((h) => {
      if (facilityFilter !== 'all' && (h.facilityCategory || 'Hospital') !== facilityFilter) {
        return false;
      }
      if (sectorFilter !== 'all' && h.sector !== sectorFilter) return false;
      if (costFilter !== 'all' && h.costTier !== costFilter) return false;
      return true;
    });
  }, [result, facilityFilter, sectorFilter, costFilter]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="nearby-hospitals-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white w-full max-w-4xl max-h-[90vh] rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 bg-white">
          <div>
            <p className="text-xs font-semibold tracking-wide text-[#E63946]">
              {facilityFilter === 'Blood Bank'
                ? isMr
                  ? '१० किमीमधील ब्लड बँक शोध'
                  : '10 km Radius Blood Bank Finder'
                : isMr
                  ? '१० किमीमधील हॉस्पिटल व ब्लड बँक शोध'
                  : '10 km Radius Hospital & Blood Bank Finder'}
            </p>
            <h2
              id="nearby-hospitals-title"
              className="font-display text-xl font-bold text-[#111827] tracking-tight"
            >
              {facilityFilter === 'Blood Bank'
                ? isMr
                  ? '१० किमीमधील जवळील ब्लड बँक्स'
                  : 'Nearby Blood Banks Within 10 km'
                : isMr
                  ? '१० किमीमधील जवळील हॉस्पिटल्स व ब्लड बँक्स'
                  : 'Nearby Hospitals & Blood Banks Within 10 km'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close nearby hospitals modal"
            className="p-2 rounded-xl text-slate-500 hover:text-[#111827] hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-[#F8FAFC]">
          {/* Location Search Form */}
          <form
            onSubmit={handleSubmit}
            className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-semibold text-slate-700">
                {isMr
                  ? '१० किमीमधील सरकारी व खाजगी हॉस्पिटल्स शोधण्यासाठी तुमचा परिसर किंवा GPS वापरा'
                  : 'Enter your location details to find Government & Private hospitals within 10 km'}
              </p>
              <button
                type="button"
                onClick={handleUseGps}
                disabled={locatingGps || loading}
                className="group inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E63946]/30 bg-red-50/70 text-xs font-semibold text-[#111827] hover:bg-[#E63946] hover:text-white hover:border-[#E63946] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
              >
                {locatingGps ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Crosshair className="w-3.5 h-3.5 text-[#E63946] group-hover:text-white" />
                )}
                {locatingGps
                  ? isMr
                    ? 'लोकेशन शोधत आहे...'
                    : 'Detecting Location...'
                  : isMr
                    ? 'माझे GPS वापरा'
                    : 'Use My GPS'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  {isMr ? 'परिसर / विभाग' : 'Area / Locality'}
                </label>
                <input
                  type="text"
                  value={area}
                  onChange={(e) => {
                    setArea(e.target.value);
                    setCoords(null);
                  }}
                  placeholder={isMr ? 'उदा. कोथरूड' : 'e.g., Kothrud'}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  {isMr ? 'शहर' : 'City'}
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => {
                    setCity(e.target.value);
                    setCoords(null);
                  }}
                  placeholder={isMr ? 'उदा. पुणे' : 'e.g., Pune'}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  {isMr ? 'पिनकोड' : 'Pincode'}
                </label>
                <input
                  type="text"
                  value={pincode}
                  onChange={(e) => {
                    setPincode(e.target.value);
                    setCoords(null);
                  }}
                  placeholder="e.g., 411038"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  {isMr ? 'राज्य' : 'State'}
                </label>
                <input
                  type="text"
                  value={stateName}
                  onChange={(e) => {
                    setStateName(e.target.value);
                    setCoords(null);
                  }}
                  placeholder={isMr ? 'उदा. Maharashtra' : 'e.g., Maharashtra'}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#E63946]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                <span>{isMr ? 'जलद शहर:' : 'Quick city:'}</span>
                {['Pune', 'Mumbai', 'Nagpur', 'Bengaluru', 'New Delhi'].map((quickCity) => (
                  <button
                    key={quickCity}
                    type="button"
                    onClick={() => {
                      setCity(quickCity);
                      setArea('');
                      setPincode('');
                      setCoords(null);
                      fetchNearbyHospitals({ city: quickCity });
                    }}
                    className="px-2 py-0.5 rounded-md border border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-700 hover:border-[#E63946] hover:text-[#E63946] transition-colors"
                  >
                    {quickCity}
                  </button>
                ))}
              </div>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E63946] text-white text-xs font-semibold hover:bg-[#d32f3c] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    {isMr ? '१० किमीमध्ये शोधत आहे...' : 'Searching Within 10 km...'}
                  </>
                ) : (
                  <>
                    <Search className="w-3.5 h-3.5" />
                    {facilityFilter === 'Blood Bank'
                      ? isMr
                        ? 'जवळचे ब्लड बँक्स पहा (≤ 10 km)'
                        : 'Show Blood Banks (≤ 10 km)'
                      : isMr
                        ? 'हॉस्पिटल्स व ब्लड बँक्स पहा (≤ 10 km)'
                        : 'Show Hospitals & Blood Banks (≤ 10 km)'}
                  </>
                )}
              </button>
            </div>
          </form>

          {gpsNotice && (
            <div className="p-3.5 rounded-xl bg-slate-900 text-slate-100 text-xs flex items-start gap-2.5">
              <Crosshair className="w-4 h-4 text-[#FCA5A5] shrink-0 mt-0.5" />
              <span>{gpsNotice}</span>
            </div>
          )}

          {error && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Results Area */}
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="bg-white border border-slate-200 rounded-2xl p-5 h-28 animate-pulse"
                />
              ))}
            </div>
          ) : result ? (
            <div className="space-y-4">
              {/* Filter Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-4">
                <div className="text-xs text-slate-600">
                  {isMr ? (
                    <>
                      <strong className="text-[#111827]">{result.locationLabel}</strong> जवळच्या १० किमीमधील{' '}
                      <strong className="font-mono text-[#111827] tabular-nums">
                        {result.hospitals.length}
                      </strong>{' '}
                      पैकी{' '}
                      <strong className="font-mono text-[#111827] tabular-nums">
                        {filteredHospitals.length}
                      </strong>{' '}
                      ठिकाणे दिसत आहेत
                    </>
                  ) : (
                    <>
                      Showing{' '}
                      <strong className="font-mono text-[#111827] tabular-nums">
                        {filteredHospitals.length}
                      </strong>{' '}
                      of{' '}
                      <strong className="font-mono text-[#111827] tabular-nums">
                        {result.hospitals.length}
                      </strong>{' '}
                      hospitals within 10 km of{' '}
                      <strong className="text-[#111827]">{result.locationLabel}</strong>
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setViewMode('list')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        viewMode === 'list'
                          ? 'bg-white text-[#111827] shadow-sm'
                          : 'text-slate-600 hover:text-[#111827]'
                      }`}
                    >
                      <List className="w-3.5 h-3.5" />
                      {isMr ? 'यादी' : 'List'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('map')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        viewMode === 'map'
                          ? 'bg-white text-[#E63946] shadow-sm'
                          : 'text-slate-600 hover:text-[#111827]'
                      }`}
                    >
                      <MapIcon className="w-3.5 h-3.5" />
                      {isMr ? 'नकाशा' : 'Map'}
                    </button>
                  </div>

                  <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200">
                    {(
                      [
                        { id: 'all', label: isMr ? 'सर्व' : 'All Facilities' },
                        { id: 'Hospital', label: isMr ? 'हॉस्पिटल्स' : 'Hospitals' },
                        { id: 'Blood Bank', label: isMr ? 'ब्लड बँक्स' : 'Blood Banks' },
                      ] as const
                    ).map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setFacilityFilter(cat.id)}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          facilityFilter === cat.id
                            ? 'bg-white text-[#E63946] shadow-sm'
                            : 'text-slate-600 hover:text-[#111827]'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>

                  <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200">
                    {(['all', 'Government', 'Private'] as const).map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => setSectorFilter(sec)}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          sectorFilter === sec
                            ? 'bg-white text-[#111827] shadow-sm'
                            : 'text-slate-600 hover:text-[#111827]'
                        }`}
                      >
                        {sec === 'all'
                          ? isMr
                            ? 'सर्व प्रकार'
                            : 'All Types'
                          : sec === 'Government' && isMr
                            ? 'सरकारी'
                            : sec === 'Private' && isMr
                              ? 'खाजगी'
                              : sec}
                      </button>
                    ))}
                  </div>

                  <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200">
                    {(
                      [
                        { id: 'all', label: isMr ? 'सर्व दर' : 'All Costs' },
                        { id: 'Cheap', label: isMr ? 'स्वस्त' : 'Cheap' },
                        { id: 'Moderate', label: isMr ? 'मध्यम' : 'Moderate' },
                        { id: 'Expensive', label: isMr ? 'महाग' : 'Expensive' },
                      ] as const
                    ).map((tier) => (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => setCostFilter(tier.id)}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          costFilter === tier.id
                            ? 'bg-white text-[#111827] shadow-sm'
                            : 'text-slate-600 hover:text-[#111827]'
                        }`}
                      >
                        {tier.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {filteredHospitals.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
                  <p className="font-display text-base font-bold text-[#111827]">
                    {isMr ? 'निवडलेल्या फिल्टरनुसार ठिकाणे सापडली नाहीत' : 'No hospitals match the selected filter'}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    {isMr
                      ? 'वरील फिल्टर बदलून पुन्हा पहा किंवा शहराचे नाव टाका.'
                      : 'Try resetting the Government/Private or Cost filters above, or enter a broader city name.'}
                  </p>
                </div>
              ) : viewMode === 'map' ? (
                <Suspense
                  fallback={
                    <div className="bg-white border border-slate-200 rounded-2xl h-[360px] flex items-center justify-center text-xs text-slate-500">
                      <Loader2 className="w-5 h-5 animate-spin text-[#E63946] mr-2" />
                      {isMr ? 'नकाशा लोड होत आहे...' : 'Loading interactive map...'}
                    </div>
                  }
                >
                  <NearbyHospitalsMap
                    hospitals={filteredHospitals}
                    centerLat={result.centerLat}
                    centerLon={result.centerLon}
                    locationLabel={result.locationLabel}
                  />
                </Suspense>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredHospitals.map((hospital, idx) => {
                    const isGov = hospital.sector === 'Government';
                    const isCheap = hospital.costTier === 'Cheap';
                    const isExpensive = hospital.costTier === 'Expensive';

                    const costTextColor = isCheap
                      ? 'text-emerald-700'
                      : isExpensive
                        ? 'text-[#E63946]'
                        : 'text-amber-700';

                    const costReadable = isCheap
                      ? isMr
                        ? 'स्वस्त (कमी खर्च)'
                        : 'Cheap (Low-Cost)'
                      : isExpensive
                        ? isMr
                          ? 'महाग (प्रिमियम)'
                          : 'Expensive (Premium)'
                        : isMr
                          ? 'मध्यम खर्च'
                          : 'Moderate Cost';

                    const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      `${hospital.name}, ${hospital.address}`
                    )}`;

                    return (
                      <article
                        key={`${hospital.name}-${idx}`}
                        className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between hover:border-slate-300 transition-colors"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              {/* Hospital Name */}
                              <h3 className="font-display text-base font-bold text-[#111827]">
                                {hospital.name}
                              </h3>

                              {/* Directly below Hospital Name: Category + Government/Private + Cheap/Expensive + Range */}
                              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                                {hospital.facilityCategory === 'Blood Bank' && (
                                  <>
                                    <span className="inline-flex items-center gap-1 font-semibold text-[#E63946]">
                                      <Droplets className="w-3.5 h-3.5 shrink-0" />
                                      {isMr ? 'ब्लड बँक' : 'Blood Bank'}
                                    </span>
                                    <span aria-hidden="true" className="text-slate-300">
                                      ·
                                    </span>
                                  </>
                                )}
                                <span
                                  className={`inline-flex items-center gap-1 font-semibold ${
                                    isGov ? 'text-blue-700' : 'text-[#111827]'
                                  }`}
                                >
                                  {isGov ? (
                                    <Landmark className="w-3.5 h-3.5 shrink-0" />
                                  ) : (
                                    <Building2 className="w-3.5 h-3.5 shrink-0 text-slate-500" />
                                  )}
                                  {isMr ? (isGov ? 'सरकारी' : 'खाजगी') : hospital.sector}
                                </span>
                                <span aria-hidden="true" className="text-slate-300">
                                  ·
                                </span>
                                <span className={`font-semibold ${costTextColor}`}>
                                  {costReadable}
                                </span>
                                <span aria-hidden="true" className="text-slate-300">
                                  ·
                                </span>
                                <span className="font-mono text-slate-600 tabular-nums">
                                  {hospital.distanceKm.toFixed(1)} {isMr ? 'किमी अंतरावर' : 'km away'}
                                </span>
                              </div>
                            </div>
                          </div>

                          <p className="mt-2.5 text-xs text-slate-500">{hospital.costLabel}</p>

                          <div className="mt-3 flex items-start gap-2 text-xs text-slate-600">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                            <span>{hospital.address}</span>
                          </div>

                          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                            <span className="inline-flex items-center gap-1">
                              <CheckCircle2
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  hospital.hasBloodBank ? 'text-emerald-600' : 'text-slate-400'
                                }`}
                              />
                              {hospital.hasBloodBank
                                ? isMr
                                  ? 'ब्लड बँक उपलब्ध'
                                  : 'Blood Bank Available'
                                : isMr
                                  ? 'रक्त साठा तपासा'
                                  : 'Check Blood Stock'}
                            </span>
                            <span aria-hidden="true" className="text-slate-300">
                              ·
                            </span>
                            <span>
                              {hospital.emergency24x7
                                ? isMr
                                  ? '२४x७ तातडीची सेवा'
                                  : '24x7 Emergency'
                                : hospital.specialtyNote}
                            </span>
                          </div>
                        </div>

                        <div className="mt-4 pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <a
                              href={
                                typeof hospital.latitude === 'number' && typeof hospital.longitude === 'number'
                                  ? `https://www.google.com/maps/dir/?api=1&destination=${hospital.latitude},${hospital.longitude}`
                                  : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${hospital.name}, ${hospital.address}`)}`
                              }
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#E63946] hover:underline"
                            >
                              <Navigation className="w-3.5 h-3.5" />
                              {isMr ? 'दिशानिर्देश' : 'Directions'}
                            </a>
                            <a
                              href={mapsUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-[#111827] transition-colors"
                            >
                              {isMr ? 'मॅप पहा' : 'View on Maps'}
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          </div>

                          {onSelectHospital && (
                            <button
                              type="button"
                              onClick={() => {
                                onSelectHospital(hospital);
                                onClose();
                              }}
                              className="px-3.5 py-1.5 rounded-xl bg-[#111827] text-white text-xs font-semibold hover:bg-[#E63946] transition-colors whitespace-nowrap shrink-0"
                            >
                              {isMr ? 'हे हॉस्पिटल निवडा' : 'Use This Hospital'}
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              {/* Grounded Sources & Disclaimer */}
              <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2 text-xs text-slate-500">
                <p>{result.disclaimer}</p>
                {result.sources.length > 0 && (
                  <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-semibold text-slate-600">
                      {isMr ? 'स्रोत:' : 'Verified Sources:'}
                    </span>
                    {result.sources.map((src) => (
                      <a
                        key={src.uri}
                        href={src.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#E63946] hover:underline truncate max-w-[220px]"
                      >
                        {src.title}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
              <Building2 className="w-7 h-7 text-[#E63946] mx-auto mb-2.5" />
              <p className="font-display text-base font-bold text-[#111827]">
                {isMr ? 'तुमचे लोकेशन टाका किंवा GPS वापरा' : 'Enter your location or use GPS'}
              </p>
              <p className="mt-1 text-xs text-slate-600 max-w-md mx-auto">
                {isMr
                  ? '१० किमीमधील सरकारी आणि खाजगी हॉस्पिटल्स तसेच ब्लड बँक्स आणि त्यांचा अंदाजे खर्च दाखवला जाईल.'
                  : 'We will locate Government and Private hospitals within a 10 km range and show whether each hospital offers affordable (low-cost) or premium pricing.'}
              </p>
            </div>
          )}

          <EmergencyHelplinesStrip compact />
        </div>
      </div>
    </div>
  );
}
