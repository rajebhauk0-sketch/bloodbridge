import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

interface BloodSummaryRow {
  bloodGroup: string;
  availableCount: number;
  totalCount: number;
}

interface CitySummaryRow {
  city: string;
  availableDonors: number;
  totalDonors: number;
  activeRequestUnits: number;
  activeRequestsCount: number;
}

interface PredictorRequestBody {
  bloodSummary?: BloodSummaryRow[];
  citySummary?: CitySummaryRow[];
  focusCity?: string;
  focusBloodGroup?: string;
  totalDonors?: number;
  activeRequests?: number;
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

function formatGeminiError(err: unknown): { status: number; message: string } {
  const rawMsg = err instanceof Error ? err.message : String(err ?? 'Failed to run AI availability analysis.');
  let parsedMessage = rawMsg;

  try {
    const outer = JSON.parse(rawMsg) as { error?: { code?: number; message?: string; status?: string } | string };
    if (typeof outer?.error === 'object' && outer.error?.message) {
      parsedMessage = outer.error.message;
    } else if (typeof outer?.error === 'string') {
      const inner = JSON.parse(outer.error) as { error?: { message?: string } };
      parsedMessage = inner?.error?.message || outer.error;
    }
  } catch {
    // Keep rawMsg if not JSON
  }

  if (rawMsg.includes('RESOURCE_EXHAUSTED') || rawMsg.includes('"code":429')) {
    return {
      status: 429,
      message: 'Gemini AI quota limit reached for availability analysis. Please check your plan or try again shortly.',
    };
  }
  if (rawMsg.includes('UNAVAILABLE') || rawMsg.includes('"code":503') || /high demand/i.test(parsedMessage)) {
    return {
      status: 503,
      message: 'Gemini AI is temporarily experiencing high demand. Live statistical alerts below remain active — please try AI analysis again in a moment.',
    };
  }
  if (rawMsg.includes('API_KEY_INVALID') || rawMsg.includes('API key not valid')) {
    return {
      status: 500,
      message: 'GEMINI_API_KEY is invalid. Please check your secret configuration.',
    };
  }
  return { status: 500, message: parsedMessage || 'Failed to run AI availability analysis.' };
}

app.post('/api/predictor/analyze', async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        error: 'AI availability analysis is unavailable because GEMINI_API_KEY is not configured in Secrets / Environment Variables.',
      });
    }

    const body = (req.body ?? {}) as PredictorRequestBody;
    const bloodSummary = Array.isArray(body.bloodSummary) ? body.bloodSummary.slice(0, 16) : [];
    const citySummary = Array.isArray(body.citySummary) ? body.citySummary.slice(0, 30) : [];
    const focusCity = typeof body.focusCity === 'string' ? body.focusCity.slice(0, 60) : '';
    const focusBloodGroup = typeof body.focusBloodGroup === 'string' ? body.focusBloodGroup.slice(0, 10) : '';
    const totalDonors = typeof body.totalDonors === 'number' ? body.totalDonors : 0;
    const activeRequests = typeof body.activeRequests === 'number' ? body.activeRequests : 0;

    const prompt = `Analyze this anonymized blood donation network dataset for Sahyadri BloodLink and provide clear, practical operational insights.
Do NOT invent statistics or claim medical guarantees. Frame every insight as an estimated availability observation based solely on registered platform counts.

Summary Totals:
- Total Registered Donors: ${totalDonors}
- Active Emergency Requests: ${activeRequests}
- Focus Filter City: ${focusCity || 'All Cities'}
- Focus Filter Blood Group: ${focusBloodGroup || 'All Groups'}

Donor Availability by Blood Group:
${JSON.stringify(bloodSummary, null, 2)}

City Supply & Demand Breakdown:
${JSON.stringify(citySummary, null, 2)}

Provide:
1. A concise 1-2 sentence executive summary.
2. Up to 4 low-availability alerts highlighting blood groups and cities with tight donor ratios.
3. Up to 4 high-demand city observations comparing requested units vs available donors.
4. 3 to 5 practical suggestions for coordinators and families searching for donors (e.g., expanding city radius, checking compatible donor groups per medical guidance, contacting nearby regional hubs).`;

    const candidateModels = [
      { name: 'gemini-4-hydrogen', timeoutMs: 7500 },
      { name: 'gemini-3.5-flash-lite', timeoutMs: 12000 },
    ] as const;
    let responseText = '';
    let lastError: unknown = null;

    for (const candidate of candidateModels) {
      try {
        const response = await ai.models.generateContent({
          model: candidate.name,
          contents: prompt,
          config: {
            abortSignal: AbortSignal.timeout(candidate.timeoutMs),
            systemInstruction:
              'You are a healthcare blood-network availability analyst for Sahyadri BloodLink. Provide concise, sober, non-alarmist operational availability estimates based strictly on the supplied counts. Never claim medical certainty or guarantee blood availability.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                headlineSummary: {
                  type: Type.STRING,
                  description: 'Concise 1-2 sentence summary of estimated donor availability.',
                },
                lowAvailabilityAlerts: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      bloodGroup: { type: Type.STRING },
                      city: { type: Type.STRING },
                      severity: { type: Type.STRING },
                      reason: { type: Type.STRING },
                      recommendation: { type: Type.STRING },
                    },
                    required: ['bloodGroup', 'city', 'severity', 'reason', 'recommendation'],
                  },
                },
                highDemandCities: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      city: { type: Type.STRING },
                      riskLevel: { type: Type.STRING },
                      note: { type: Type.STRING },
                    },
                    required: ['city', 'riskLevel', 'note'],
                  },
                },
                smartSuggestions: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                disclaimer: {
                  type: Type.STRING,
                },
              },
              required: [
                'headlineSummary',
                'lowAvailabilityAlerts',
                'highDemandCities',
                'smartSuggestions',
                'disclaimer',
              ],
            },
          },
        });

        responseText = (response.text ?? '').trim();
        if (responseText) {
          break;
        }
      } catch (modelErr: unknown) {
        lastError = modelErr;
        const msg = modelErr instanceof Error ? modelErr.message : String(modelErr ?? '');
        const errName = modelErr instanceof Error ? modelErr.name : '';
        const isTransient =
          msg.includes('503') ||
          msg.includes('UNAVAILABLE') ||
          msg.includes('429') ||
          errName === 'TimeoutError' ||
          errName === 'AbortError' ||
          /timeout|aborted/i.test(msg);
        if (!isTransient) {
          throw modelErr;
        }
      }
    }

    if (!responseText) {
      if (lastError) throw lastError;
      return res.status(502).json({ error: 'Empty response received from Gemini availability model.' });
    }

    const parsed = JSON.parse(responseText);
    return res.json(parsed);
  } catch (err: unknown) {
    console.error('Predictor AI analysis failed:', err);
    const formatted = formatGeminiError(err);
    return res.status(formatted.status).json({ error: formatted.message });
  }
});

interface NearbyHospitalsBody {
  state?: string;
  city?: string;
  area?: string;
  pincode?: string;
  latitude?: number;
  longitude?: number;
}

interface NominatimPlace {
  lat: string;
  lon: string;
  display_name?: string;
}

interface PhotonFeature {
  geometry?: {
    coordinates?: [number, number];
  };
  properties?: {
    name?: string;
    city?: string;
    state?: string;
    country?: string;
  };
}

interface OverpassElement {
  id: number;
  type: 'node' | 'way' | 'relation';
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

interface GeoResult {
  lat: number;
  lon: number;
  label: string;
}

const CACHE_TTL_MS = 15 * 60 * 1000;
const geocodeCache = new Map<string, { expiresAt: number; value: GeoResult }>();
const nearbyFacilitiesCache = new Map<string, { expiresAt: number; value: OverpassElement[] }>();

function haversineDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

async function geocodeWithPhoton(queryText: string): Promise<GeoResult | null> {
  try {
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(queryText)}&limit=1`;
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'BloodBridge-Healthcare-Network/1.0 (contact@bloodbridge.org)',
      },
      signal: AbortSignal.timeout(4500),
    });
    if (!response.ok) return null;
    const json = (await response.json()) as { features?: PhotonFeature[] };
    const first = json.features?.[0];
    const coords = first?.geometry?.coordinates;
    if (!coords || coords.length < 2) return null;
    const lon = Number(coords[0]);
    const lat = Number(coords[1]);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
    const props = first?.properties;
    const label = [props?.name, props?.city, props?.state, props?.country].filter(Boolean).join(', ');
    return { lat, lon, label: label || queryText };
  } catch {
    return null;
  }
}

async function geocodeLocation(candidates: string[], preferIndia: boolean): Promise<GeoResult | null> {
  const uniqueCandidates: string[] = [];
  const seen = new Set<string>();
  for (const raw of candidates) {
    const trimmed = raw.trim();
    const key = trimmed.toLowerCase();
    if (!trimmed || seen.has(key)) continue;
    seen.add(key);
    uniqueCandidates.push(trimmed);
    if (uniqueCandidates.length >= 4) break;
  }

  for (const queryText of uniqueCandidates) {
    const cacheKey = `${preferIndia ? 'in:' : 'gl:'}${queryText.toLowerCase()}`;
    const cached = geocodeCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.value;
    }

    // 1. Try Nominatim (biased to India for Indian pincodes/states when appropriate)
    try {
      const countryParam = preferIndia ? '&countrycodes=in' : '';
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&addressdetails=1${countryParam}&q=${encodeURIComponent(queryText)}`;
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'BloodBridge-Healthcare-Network/1.0 (contact@bloodbridge.org)',
          'Accept-Language': 'en',
        },
        signal: AbortSignal.timeout(4500),
      });
      if (response.ok) {
        const data = (await response.json()) as NominatimPlace[];
        if (Array.isArray(data) && data.length > 0) {
          const lat = Number(data[0].lat);
          const lon = Number(data[0].lon);
          if (Number.isFinite(lat) && Number.isFinite(lon)) {
            const value = { lat, lon, label: data[0].display_name || queryText };
            geocodeCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, value });
            return value;
          }
        }
      }
    } catch {
      // Fall through to Photon geocoder
    }

    // 2. Fallback to Photon (handles Nominatim 429 rate-limits reliably)
    const photonQuery = preferIndia && !/india/i.test(queryText) ? `${queryText}, India` : queryText;
    const photonHit = await geocodeWithPhoton(photonQuery);
    if (photonHit) {
      geocodeCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, value: photonHit });
      return photonHit;
    }

    // 3. Global retry without India restriction if preferIndia returned nothing
    if (preferIndia) {
      const globalPhotonHit = await geocodeWithPhoton(queryText);
      if (globalPhotonHit) {
        geocodeCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, value: globalPhotonHit });
        return globalPhotonHit;
      }
    }
  }
  return null;
}

interface NominatimHospitalHit {
  lat: string;
  lon: string;
  name?: string;
  display_name?: string;
  category?: string;
  type?: string;
  address?: Record<string, string>;
  extratags?: Record<string, string>;
}

async function queryNominatimHospitals(lat: number, lon: number, radiusKm = 10): Promise<OverpassElement[]> {
  const dLat = radiusKm / 111.32;
  const dLon = radiusKm / (111.32 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)));
  const viewbox = `${(lon - dLon).toFixed(5)},${(lat + dLat).toFixed(5)},${(lon + dLon).toFixed(5)},${(lat - dLat).toFixed(5)}`;

  const queries = ['hospital', 'blood bank'];
  const collected: OverpassElement[] = [];

  const responses = await Promise.allSettled(
    queries.map(async (q) => {
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(q)}&bounded=1&viewbox=${viewbox}&limit=35&addressdetails=1&extratags=1`;
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'BloodBridge-Healthcare-Network/1.0 (contact@bloodbridge.org)',
          'Accept-Language': 'en',
        },
        signal: AbortSignal.timeout(6000),
      });
      if (!response.ok) return [] as NominatimHospitalHit[];
      const json = (await response.json()) as NominatimHospitalHit[];
      return Array.isArray(json) ? json : [];
    })
  );

  for (const res of responses) {
    if (res.status !== 'fulfilled') continue;
    const hits = res.value;
    for (let i = 0; i < hits.length; i++) {
      const hit = hits[i];
      const hitLat = Number(hit.lat);
      const hitLon = Number(hit.lon);
      const rawName = (hit.name || hit.display_name?.split(',')[0] || '').trim();
      if (!rawName || !Number.isFinite(hitLat) || !Number.isFinite(hitLon)) continue;

      const isHospitalHit =
        hit.category === 'amenity' ||
        hit.category === 'healthcare' ||
        hit.type === 'hospital' ||
        hit.type === 'clinic' ||
        hit.type === 'blood_bank' ||
        /\b(hospital|medical|clinic|nursing home|health centre|health center|dispensary|infirmary|sanatorium|care|blood bank|blood center|blood centre|rakta|transfusion)\b/i.test(
          rawName
        );
      if (!isHospitalHit) continue;

      const addr = hit.address ?? {};
      const extra = hit.extratags ?? {};
      const addrLine = [
        addr.road,
        addr.suburb || addr.neighbourhood || addr.quarter,
        addr.city || addr.town || addr.village || addr.state_district,
        addr.postcode,
      ]
        .filter(Boolean)
        .join(', ');

      collected.push({
        id: i + 1,
        type: 'node',
        lat: hitLat,
        lon: hitLon,
        tags: {
          ...extra,
          name: rawName,
          ...(addrLine ? { 'addr:street': addrLine } : {}),
        },
      });
    }
  }

  return collected;
}

async function queryOverpassHospitals(lat: number, lon: number, radiusMeters = 10000): Promise<OverpassElement[]> {
  const ql = `[out:json][timeout:6];(nwr["amenity"="hospital"](around:${radiusMeters},${lat},${lon});nwr["healthcare"="blood_bank"](around:${radiusMeters},${lat},${lon});nwr["amenity"="blood_bank"](around:${radiusMeters},${lat},${lon}););out center tags 45;`;
  const endpoints = [
    'https://overpass-api.de/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter',
  ];

  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
          'User-Agent': 'BloodBridge-Healthcare-Network/1.0',
        },
        body: `data=${encodeURIComponent(ql)}`,
        signal: AbortSignal.timeout(6500),
      });
      if (!response.ok) continue;
      const json = (await response.json()) as { elements?: OverpassElement[] };
      if (Array.isArray(json.elements) && json.elements.length > 0) {
        return json.elements;
      }
    } catch {
      // Try next mirror
    }
  }
  return [];
}

function classifyHospital(name: string, tags: Record<string, string>) {
  const operator = (tags.operator || '').toLowerCase();
  const operatorType = (tags['operator:type'] || tags.ownership || '').toLowerCase();
  const fee = (tags.fee || '').toLowerCase();
  const combined = `${name} ${operator}`.toLowerCase();

  const isGovernment =
    operatorType === 'government' ||
    operatorType === 'public' ||
    operatorType === 'state' ||
    operatorType === 'municipal' ||
    operatorType === 'local_authority' ||
    /\b(govt|government|civil|district hospital|municipal|corporation|medical college|aiims|esic|cghs|esi |phc|chc|primary health|community health|public hospital|cantonment|general hospital|sassoon|kem|jj hospital|sion hospital|naidu|va medical|nhs)\b/i.test(
      combined
    );

  const sector: 'Government' | 'Private' = isGovernment ? 'Government' : 'Private';

  let costTier: 'Cheap' | 'Moderate' | 'Expensive';
  let costLabel: string;

  if (isGovernment || fee === 'no') {
    costTier = 'Cheap';
    costLabel = isGovernment
      ? 'Government · Free / Low-Cost Subsidized Care'
      : 'Low-Cost / Subsidized Hospital Care';
  } else if (
    /\b(trust|charitable|charity|mission|red cross|seva|foundation|society|samiti|memorial|ramakrishna|bharati|kamala nehru)\b/i.test(
      combined
    )
  ) {
    costTier = 'Moderate';
    costLabel = 'Charitable / Trust Hospital · Moderate Fees';
  } else if (
    /\b(apollo|fortis|max |manipal|medanta|narayana|sahyadri|jupiter|kokilaben|lilavati|nanavati|aster|yashoda|ruby hall|jehangir|deenanath|multi.?specialty|super.?specialty|corporate|medicity|institute of medical|cloudnine|motherhood|rainbow|care hospital|kims|wockhardt|hiranandani)\b/i.test(
      combined
    )
  ) {
    costTier = 'Expensive';
    costLabel = 'Private Multi-Specialty · Higher-Cost Tier';
  } else {
    costTier = 'Moderate';
    costLabel = 'Private Hospital · Moderate Pricing';
  }

  const isBloodBankFacility =
    tags.healthcare === 'blood_bank' ||
    tags.amenity === 'blood_bank' ||
    /\b(blood bank|blood center|blood centre|blood transfusion|rakta pedhi|raktapedhi|blood storage)\b/i.test(
      combined
    );

  const facilityCategory: 'Hospital' | 'Blood Bank' = isBloodBankFacility ? 'Blood Bank' : 'Hospital';

  const hasBloodBank =
    isBloodBankFacility ||
    tags['blood_bank'] === 'yes' ||
    tags['healthcare:speciality']?.toLowerCase().includes('blood') ||
    tags['healthcare:speciality']?.toLowerCase().includes('hematology') ||
    /\b(medical college|general hospital|civil|multispecialty|multi-specialty|super|ruby|jehangir|sahyadri|apollo|fortis|max|manipal|aiims|sassoon)\b/i.test(
      combined
    );

  const emergency24x7 =
    tags.emergency === 'yes' ||
    (tags.opening_hours || '').includes('24/7') ||
    /\b(trauma|emergency|general hospital|medical college|multi|super|blood bank)\b/i.test(combined);

  const addressParts = [
    tags['addr:housenumber'],
    tags['addr:street'],
    tags['addr:suburb'] || tags['addr:neighbourhood'] || tags['addr:locality'],
    tags['addr:city'] || tags['addr:town'] || tags['addr:district'],
    tags['addr:postcode'],
  ].filter(Boolean);

  return {
    facilityCategory,
    sector,
    costTier,
    costLabel,
    hasBloodBank,
    emergency24x7,
    address: addressParts.join(', '),
    specialtyNote: isBloodBankFacility
      ? 'Dedicated Blood Bank & Component Center'
      : tags['healthcare:speciality']
        ? tags['healthcare:speciality'].replace(/;/g, ', ').slice(0, 60)
        : emergency24x7
          ? '24x7 Emergency & Inpatient Care'
          : 'Inpatient & Outpatient Care',
  };
}

app.post('/api/hospitals/nearby', async (req, res) => {
  try {
    const body = (req.body ?? {}) as NearbyHospitalsBody;
    const state = typeof body.state === 'string' ? body.state.trim().slice(0, 80) : '';
    const city = typeof body.city === 'string' ? body.city.trim().slice(0, 80) : '';
    const area = typeof body.area === 'string' ? body.area.trim().slice(0, 100) : '';
    const pincode = typeof body.pincode === 'string' ? body.pincode.trim().slice(0, 16) : '';
    const latitude =
      typeof body.latitude === 'number' && Number.isFinite(body.latitude) ? body.latitude : undefined;
    const longitude =
      typeof body.longitude === 'number' && Number.isFinite(body.longitude) ? body.longitude : undefined;

    const textParts = [area, city, state, pincode].filter(Boolean);
    const hasCoords = latitude !== undefined && longitude !== undefined;

    if (textParts.length === 0 && !hasCoords) {
      return res.status(400).json({
        error: 'Please enter a city, area, or pincode, or allow GPS location access.',
      });
    }

    let targetLat = latitude;
    let targetLon = longitude;
    let locationLabel = textParts.join(', ');

    if (targetLat === undefined || targetLon === undefined) {
      const preferIndia =
        /^\d{6}$/.test(pincode) ||
        /\b(maharashtra|karnataka|delhi|telangana|tamil nadu|gujarat|west bengal|uttar pradesh|pune|mumbai|nagpur|nashik|thane|bengaluru|hyderabad|chennai|kolkata|india)\b/i.test(
          `${area} ${city} ${state}`
        );

      const geocodeCandidates = [
        [area, city, state, pincode].filter(Boolean).join(', '),
        [city, state, pincode].filter(Boolean).join(', '),
        [city, state].filter(Boolean).join(', '),
        pincode || city || area || state,
      ];

      const geocoded = await geocodeLocation(geocodeCandidates, preferIndia);
      if (!geocoded) {
        return res.status(404).json({
          error: `Could not locate "${locationLabel}". Please enter a clearer city name or 6-digit pincode, or tap Use My GPS.`,
        });
      }
      targetLat = geocoded.lat;
      targetLon = geocoded.lon;
      locationLabel = textParts.length > 0 ? textParts.join(', ') : geocoded.label;
    } else if (!locationLabel) {
      locationLabel = `${targetLat.toFixed(4)}, ${targetLon.toFixed(4)}`;
    }

    const facilityCacheKey = `${targetLat.toFixed(2)},${targetLon.toFixed(2)}`;
    const cachedFacilities = nearbyFacilitiesCache.get(facilityCacheKey);
    let elements: OverpassElement[];

    if (cachedFacilities && cachedFacilities.expiresAt > Date.now()) {
      elements = cachedFacilities.value;
    } else {
      const [nominatimRes, overpassRes] = await Promise.allSettled([
        queryNominatimHospitals(targetLat, targetLon, 10),
        queryOverpassHospitals(targetLat, targetLon, 10000),
      ]);
      const nomEls = nominatimRes.status === 'fulfilled' ? nominatimRes.value : [];
      const ovEls = overpassRes.status === 'fulfilled' ? overpassRes.value : [];
      elements = [...nomEls, ...ovEls];
      if (elements.length > 0) {
        nearbyFacilitiesCache.set(facilityCacheKey, {
          expiresAt: Date.now() + CACHE_TTL_MS,
          value: elements,
        });
      }
    }

    const seenNames = new Set<string>();
    const hospitals = elements
      .map((el) => {
        const tags = el.tags ?? {};
        const name = (tags.name || tags['name:en'] || '').trim();
        if (!name) return null;

        const elLat = el.lat ?? el.center?.lat;
        const elLon = el.lon ?? el.center?.lon;
        if (elLat === undefined || elLon === undefined) return null;

        const distKm = Math.round(haversineDistanceKm(targetLat!, targetLon!, elLat, elLon) * 10) / 10;
        if (distKm > 10) return null;

        const normKey = name.toLowerCase();
        if (seenNames.has(normKey)) return null;
        seenNames.add(normKey);

        const classified = classifyHospital(name, tags);

        return {
          name,
          facilityCategory: classified.facilityCategory,
          sector: classified.sector,
          costTier: classified.costTier,
          costLabel: classified.costLabel,
          distanceKm: Math.max(0.1, distKm),
          address: classified.address || `${locationLabel}`,
          hasBloodBank: classified.hasBloodBank,
          emergency24x7: classified.emergency24x7,
          specialtyNote: classified.specialtyNote,
          latitude: elLat,
          longitude: elLon,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => a.distanceKm - b.distanceKm);

    const bloodBanks = hospitals.filter((h) => h.facilityCategory === 'Blood Bank').slice(0, 20);
    const generalHospitals = hospitals.filter((h) => h.facilityCategory !== 'Blood Bank').slice(0, 24);
    const combinedResults = [...bloodBanks, ...generalHospitals].sort(
      (a, b) => a.distanceKm - b.distanceKm
    );

    return res.json({
      locationLabel,
      centerLat: targetLat,
      centerLon: targetLon,
      hospitals: combinedResults,
      sources: [
        {
          title: 'OpenStreetMap Hospital Directory',
          uri: `https://www.openstreetmap.org/#map=13/${targetLat.toFixed(5)}/${targetLon.toFixed(5)}`,
        },
      ],
      disclaimer:
        'Hospital listings and distances (≤ 10 km) come from live OpenStreetMap geospatial records. Cost tiers are estimated from facility ownership/type; please verify blood bank stock and exact treatment fees directly with the hospital desk.',
    });
  } catch (err: unknown) {
    console.error('Nearby hospitals lookup failed:', err);
    const message = err instanceof Error ? err.message : 'Failed to look up nearby hospitals.';
    return res.status(500).json({ error: message });
  }
});

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BloodBridge server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
