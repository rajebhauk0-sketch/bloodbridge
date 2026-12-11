import {
  FacilityCategory,
  HospitalCostTier,
  HospitalSector,
  NearbyHospital,
  NearbyHospitalLocationInput,
  NearbyHospitalsResponse,
} from '../types/bloodbridge';

interface GeoPoint {
  lat: number;
  lon: number;
  label: string;
}

interface NominatimPlace {
  lat: string;
  lon: string;
  name?: string;
  display_name?: string;
  category?: string;
  type?: string;
  address?: Record<string, string>;
  extratags?: Record<string, string>;
}

interface PhotonFeature {
  geometry?: {
    coordinates?: [number, number];
  };
  properties?: {
    name?: string;
    osm_key?: string;
    osm_value?: string;
    street?: string;
    locality?: string;
    district?: string;
    city?: string;
    state?: string;
    country?: string;
    postcode?: string;
  };
}

interface RawFacility {
  name: string;
  lat: number;
  lon: number;
  tags: Record<string, string>;
}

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

function classifyFacility(name: string, tags: Record<string, string>) {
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

  const sector: HospitalSector = isGovernment ? 'Government' : 'Private';

  let costTier: HospitalCostTier;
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

  const facilityCategory: FacilityCategory = isBloodBankFacility ? 'Blood Bank' : 'Hospital';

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

async function geocodeWithPhoton(queryText: string): Promise<GeoPoint | null> {
  try {
    const res = await fetch(
      `https://photon.komoot.io/api/?q=${encodeURIComponent(queryText)}&limit=1`,
      { signal: AbortSignal.timeout(5000) }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { features?: PhotonFeature[] };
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

async function geocodeDirect(candidates: string[], preferIndia: boolean): Promise<GeoPoint | null> {
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const item of candidates) {
    const trimmed = item.trim();
    const key = trimmed.toLowerCase();
    if (!trimmed || seen.has(key)) continue;
    seen.add(key);
    unique.push(trimmed);
    if (unique.length >= 4) break;
  }

  for (const queryText of unique) {
    try {
      const countryParam = preferIndia ? '&countrycodes=in' : '';
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&addressdetails=1${countryParam}&q=${encodeURIComponent(queryText)}`,
        { signal: AbortSignal.timeout(5000) }
      );
      if (res.ok) {
        const data = (await res.json()) as NominatimPlace[];
        if (Array.isArray(data) && data.length > 0) {
          const lat = Number(data[0].lat);
          const lon = Number(data[0].lon);
          if (Number.isFinite(lat) && Number.isFinite(lon)) {
            return { lat, lon, label: data[0].display_name || queryText };
          }
        }
      }
    } catch {
      // Fallback to Photon
    }

    const photonQuery = preferIndia && !/india/i.test(queryText) ? `${queryText}, India` : queryText;
    const photonHit = await geocodeWithPhoton(photonQuery);
    if (photonHit) return photonHit;

    if (preferIndia) {
      const globalHit = await geocodeWithPhoton(queryText);
      if (globalHit) return globalHit;
    }
  }
  return null;
}

async function queryNominatimFacilities(lat: number, lon: number, radiusKm = 10): Promise<RawFacility[]> {
  const dLat = radiusKm / 111.32;
  const dLon = radiusKm / (111.32 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)));
  const viewbox = `${(lon - dLon).toFixed(5)},${(lat + dLat).toFixed(5)},${(lon + dLon).toFixed(5)},${(lat - dLat).toFixed(5)}`;

  const results = await Promise.allSettled(
    ['hospital', 'blood bank'].map(async (q) => {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(q)}&bounded=1&viewbox=${viewbox}&limit=35&addressdetails=1&extratags=1`,
        { signal: AbortSignal.timeout(6500) }
      );
      if (!res.ok) return [] as NominatimPlace[];
      const json = (await res.json()) as NominatimPlace[];
      return Array.isArray(json) ? json : [];
    })
  );

  const collected: RawFacility[] = [];
  for (const res of results) {
    if (res.status !== 'fulfilled') continue;
    for (const hit of res.value) {
      const hitLat = Number(hit.lat);
      const hitLon = Number(hit.lon);
      const name = (hit.name || hit.display_name?.split(',')[0] || '').trim();
      if (!name || !Number.isFinite(hitLat) || !Number.isFinite(hitLon)) continue;

      const isRelevant =
        hit.category === 'amenity' ||
        hit.category === 'healthcare' ||
        hit.type === 'hospital' ||
        hit.type === 'clinic' ||
        hit.type === 'blood_bank' ||
        /\b(hospital|medical|clinic|nursing home|health centre|health center|dispensary|infirmary|sanatorium|care|blood bank|blood center|blood centre|rakta|transfusion)\b/i.test(
          name
        );
      if (!isRelevant) continue;

      const addr = hit.address ?? {};
      const addrLine = [
        addr.road,
        addr.suburb || addr.neighbourhood || addr.quarter,
        addr.city || addr.town || addr.village || addr.state_district,
        addr.postcode,
      ]
        .filter(Boolean)
        .join(', ');

      collected.push({
        name,
        lat: hitLat,
        lon: hitLon,
        tags: {
          ...(hit.extratags ?? {}),
          ...(addrLine ? { 'addr:street': addrLine } : {}),
        },
      });
    }
  }
  return collected;
}

async function queryPhotonFacilities(lat: number, lon: number): Promise<RawFacility[]> {
  const results = await Promise.allSettled(
    ['hospital', 'blood bank'].map(async (q) => {
      const res = await fetch(
        `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&lat=${lat.toFixed(5)}&lon=${lon.toFixed(5)}&limit=25`,
        { signal: AbortSignal.timeout(6000) }
      );
      if (!res.ok) return [] as PhotonFeature[];
      const json = (await res.json()) as { features?: PhotonFeature[] };
      return Array.isArray(json.features) ? json.features : [];
    })
  );

  const collected: RawFacility[] = [];
  for (const res of results) {
    if (res.status !== 'fulfilled') continue;
    for (const feat of res.value) {
      const coords = feat.geometry?.coordinates;
      const props = feat.properties;
      const name = (props?.name || '').trim();
      if (!name || !coords || coords.length < 2) continue;
      const hitLon = Number(coords[0]);
      const hitLat = Number(coords[1]);
      if (!Number.isFinite(hitLat) || !Number.isFinite(hitLon)) continue;

      const isRelevant =
        props?.osm_key === 'amenity' ||
        props?.osm_key === 'healthcare' ||
        props?.osm_value === 'hospital' ||
        props?.osm_value === 'clinic' ||
        props?.osm_value === 'blood_bank' ||
        /\b(hospital|medical|clinic|nursing home|health centre|health center|dispensary|blood bank|blood center|blood centre|rakta|transfusion)\b/i.test(
          name
        );
      if (!isRelevant) continue;

      const addrLine = [
        props?.street,
        props?.locality || props?.district,
        props?.city,
        props?.postcode,
      ]
        .filter(Boolean)
        .join(', ');

      collected.push({
        name,
        lat: hitLat,
        lon: hitLon,
        tags: {
          ...(props?.osm_value === 'blood_bank' ? { amenity: 'blood_bank' } : {}),
          ...(addrLine ? { 'addr:street': addrLine } : {}),
        },
      });
    }
  }
  return collected;
}

export async function lookupNearbyHospitalsDirect(
  input: NearbyHospitalLocationInput
): Promise<NearbyHospitalsResponse> {
  const state = (input.state || '').trim().slice(0, 80);
  const city = (input.city || '').trim().slice(0, 80);
  const area = (input.area || '').trim().slice(0, 100);
  const pincode = (input.pincode || '').trim().slice(0, 16);
  const hasCoords =
    typeof input.latitude === 'number' &&
    Number.isFinite(input.latitude) &&
    typeof input.longitude === 'number' &&
    Number.isFinite(input.longitude);

  const textParts = [area, city, state, pincode].filter(Boolean);
  if (textParts.length === 0 && !hasCoords) {
    throw new Error('Please enter a city, area, or pincode, or allow GPS location access.');
  }

  let targetLat = input.latitude;
  let targetLon = input.longitude;
  let locationLabel = textParts.join(', ');

  if (targetLat === undefined || targetLon === undefined) {
    const preferIndia =
      /^\d{6}$/.test(pincode) ||
      /\b(maharashtra|karnataka|delhi|telangana|tamil nadu|gujarat|west bengal|uttar pradesh|pune|mumbai|nagpur|nashik|thane|bengaluru|hyderabad|chennai|kolkata|india)\b/i.test(
        `${area} ${city} ${state}`
      );

    const candidates = [
      [area, city, state, pincode].filter(Boolean).join(', '),
      [city, state, pincode].filter(Boolean).join(', '),
      [city, state].filter(Boolean).join(', '),
      pincode || city || area || state,
    ];

    const geocoded = await geocodeDirect(candidates, preferIndia);
    if (!geocoded) {
      throw new Error(
        `Could not locate "${locationLabel}". Please enter a clearer city name or 6-digit pincode, or tap Use My GPS.`
      );
    }
    targetLat = geocoded.lat;
    targetLon = geocoded.lon;
    locationLabel = textParts.length > 0 ? textParts.join(', ') : geocoded.label;
  } else if (!locationLabel) {
    locationLabel = `${targetLat.toFixed(4)}, ${targetLon.toFixed(4)}`;
  }

  const [nomRes, photonRes] = await Promise.allSettled([
    queryNominatimFacilities(targetLat, targetLon, 10),
    queryPhotonFacilities(targetLat, targetLon),
  ]);

  const rawList: RawFacility[] = [
    ...(nomRes.status === 'fulfilled' ? nomRes.value : []),
    ...(photonRes.status === 'fulfilled' ? photonRes.value : []),
  ];

  const seenNames = new Set<string>();
  const facilities: NearbyHospital[] = rawList
    .map((item): NearbyHospital | null => {
      const distKm = Math.round(haversineDistanceKm(targetLat!, targetLon!, item.lat, item.lon) * 10) / 10;
      if (distKm > 10) return null;

      const normKey = item.name.toLowerCase();
      if (seenNames.has(normKey)) return null;
      seenNames.add(normKey);

      const classified = classifyFacility(item.name, item.tags);
      return {
        name: item.name,
        facilityCategory: classified.facilityCategory,
        sector: classified.sector,
        costTier: classified.costTier,
        costLabel: classified.costLabel,
        distanceKm: Math.max(0.1, distKm),
        address: classified.address || locationLabel,
        hasBloodBank: classified.hasBloodBank,
        emergency24x7: classified.emergency24x7,
        specialtyNote: classified.specialtyNote,
        latitude: item.lat,
        longitude: item.lon,
      };
    })
    .filter((h): h is NearbyHospital => h !== null)
    .sort((a, b) => a.distanceKm - b.distanceKm);

  const bloodBanks = facilities.filter((h) => h.facilityCategory === 'Blood Bank').slice(0, 20);
  const generalHospitals = facilities.filter((h) => h.facilityCategory !== 'Blood Bank').slice(0, 24);
  const combined = [...bloodBanks, ...generalHospitals].sort((a, b) => a.distanceKm - b.distanceKm);

  return {
    locationLabel,
    centerLat: targetLat,
    centerLon: targetLon,
    hospitals: combined,
    sources: [
      {
        title: 'OpenStreetMap Hospital Directory',
        uri: `https://www.openstreetmap.org/#map=13/${targetLat.toFixed(5)}/${targetLon.toFixed(5)}`,
      },
    ],
    disclaimer:
      'Hospital listings and distances (≤ 10 km) come from live OpenStreetMap geospatial records. Cost tiers are estimated from facility ownership/type; please verify blood bank stock and exact treatment fees directly with the hospital desk.',
  };
}

export interface ResolvedLocationDetails {
  latitude: number;
  longitude: number;
  area: string;
  city: string;
  state: string;
  pincode: string;
  label: string;
}

export async function reverseGeocodeCoords(
  lat: number,
  lon: number
): Promise<Omit<ResolvedLocationDetails, 'latitude' | 'longitude'> | null> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat.toFixed(6)}&lon=${lon.toFixed(6)}&addressdetails=1`,
      { signal: AbortSignal.timeout(3500) }
    );
    if (res.ok) {
      const data = (await res.json()) as {
        display_name?: string;
        address?: Record<string, string>;
      };
      const addr = data.address ?? {};
      const area = addr.suburb || addr.neighbourhood || addr.quarter || addr.village || '';
      const city = addr.city || addr.town || addr.state_district || addr.county || '';
      const state = addr.state || '';
      const pincode = addr.postcode || '';
      const label = [area, city, state].filter(Boolean).join(', ') || data.display_name || '';
      if (label || city || area) {
        return { area, city, state, pincode, label };
      }
    }
  } catch {
    // Fallback to Photon reverse
  }

  try {
    const res = await fetch(
      `https://photon.komoot.io/reverse?lat=${lat.toFixed(6)}&lon=${lon.toFixed(6)}`,
      { signal: AbortSignal.timeout(3500) }
    );
    if (res.ok) {
      const json = (await res.json()) as { features?: PhotonFeature[] };
      const props = json.features?.[0]?.properties;
      if (props) {
        const area = props.locality || props.district || props.name || '';
        const city = props.city || '';
        const state = props.state || '';
        const pincode = props.postcode || '';
        const label = [area, city, state].filter(Boolean).join(', ');
        if (label) {
          return { area, city, state, pincode, label };
        }
      }
    }
  } catch {
    // Ignore reverse geocode failure
  }

  return null;
}

export async function detectApproximateLocationByIp(): Promise<ResolvedLocationDetails | null> {
  try {
    const res = await fetch('https://ipwho.is/', { signal: AbortSignal.timeout(4500) });
    if (res.ok) {
      const data = (await res.json()) as {
        success?: boolean;
        city?: string;
        region?: string;
        postal?: string;
        latitude?: number;
        longitude?: number;
      };
      if (
        data.success !== false &&
        typeof data.latitude === 'number' &&
        typeof data.longitude === 'number' &&
        Number.isFinite(data.latitude) &&
        Number.isFinite(data.longitude)
      ) {
        const city = (data.city || '').trim();
        const state = (data.region || '').trim();
        const pincode = (data.postal || '').trim();
        const label = [city, state].filter(Boolean).join(', ') || `${data.latitude.toFixed(4)}, ${data.longitude.toFixed(4)}`;
        return {
          latitude: data.latitude,
          longitude: data.longitude,
          area: '',
          city,
          state,
          pincode,
          label,
        };
      }
    }
  } catch {
    // Fallback to GeoJS
  }

  try {
    const res = await fetch('https://get.geojs.io/v1/ip/geo.json', {
      signal: AbortSignal.timeout(4500),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        city?: string;
        region?: string;
        latitude?: string | number;
        longitude?: string | number;
      };
      const lat = Number(data.latitude);
      const lon = Number(data.longitude);
      if (Number.isFinite(lat) && Number.isFinite(lon)) {
        const city = (data.city || '').trim();
        const state = (data.region || '').trim();
        const label = [city, state].filter(Boolean).join(', ') || `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
        return {
          latitude: lat,
          longitude: lon,
          area: '',
          city,
          state,
          pincode: '',
          label,
        };
      }
    }
  } catch {
    // Both IP providers failed
  }

  return null;
}
