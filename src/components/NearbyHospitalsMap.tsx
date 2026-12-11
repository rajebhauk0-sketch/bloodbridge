import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { NearbyHospital } from '../types/bloodbridge';
import { useLanguage } from '../context/LanguageContext';

interface NearbyHospitalsMapProps {
  hospitals: NearbyHospital[];
  centerLat?: number;
  centerLon?: number;
  locationLabel: string;
}

export function NearbyHospitalsMap({
  hospitals,
  centerLat,
  centerLon,
  locationLabel,
}: NearbyHospitalsMapProps) {
  const { isMr } = useLanguage();
  const mapElRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = mapElRef.current;
    if (!container) return;

    const firstWithCoords = hospitals.find(
      (h) => typeof h.latitude === 'number' && typeof h.longitude === 'number'
    );
    const lat = centerLat ?? firstWithCoords?.latitude ?? 18.5204;
    const lon = centerLon ?? firstWithCoords?.longitude ?? 73.8567;

    const map = L.map(container, {
      center: [lat, lon],
      zoom: 12,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    // 10 km search radius boundary
    L.circle([lat, lon], {
      radius: 10000,
      color: '#E63946',
      weight: 1.5,
      opacity: 0.55,
      fillColor: '#E63946',
      fillOpacity: 0.05,
      dashArray: '6 6',
    }).addTo(map);

    // User / search center pin
    const centerMarker = L.circleMarker([lat, lon], {
      radius: 8,
      color: '#FFFFFF',
      weight: 3,
      fillColor: '#111827',
      fillOpacity: 1,
    }).addTo(map);

    const centerPopup = document.createElement('div');
    centerPopup.className = 'text-xs';
    const centerTitle = document.createElement('div');
    centerTitle.className = 'font-bold text-slate-900';
    centerTitle.textContent = isMr ? 'निवडलेले ठिकाण' : 'Search Center';
    const centerSub = document.createElement('div');
    centerSub.className = 'text-slate-600 mt-0.5';
    centerSub.textContent = locationLabel;
    centerPopup.append(centerTitle, centerSub);
    centerMarker.bindPopup(centerPopup);

    const bounds = L.latLngBounds([[lat, lon]]);

    hospitals.forEach((h) => {
      if (typeof h.latitude !== 'number' || typeof h.longitude !== 'number') return;

      const isBloodBank = h.facilityCategory === 'Blood Bank';
      const isGov = h.sector === 'Government';
      const fillColor = isBloodBank ? '#E63946' : isGov ? '#1D4ED8' : '#0F172A';

      const marker = L.circleMarker([h.latitude, h.longitude], {
        radius: isBloodBank ? 9 : 7,
        color: '#FFFFFF',
        weight: 2.5,
        fillColor,
        fillOpacity: 0.95,
      }).addTo(map);

      // Build popup cleanly via DOM APIs (safe against untrusted OSM names)
      const popupEl = document.createElement('div');
      popupEl.style.minWidth = '190px';
      popupEl.style.fontFamily = 'system-ui, -apple-system, sans-serif';

      const badge = document.createElement('div');
      badge.style.fontSize = '11px';
      badge.style.fontWeight = '700';
      badge.style.color = fillColor;
      const badgeCategory = isMr
        ? isBloodBank
          ? 'ब्लड बँक'
          : isGov
            ? 'सरकारी हॉस्पिटल'
            : 'खाजगी हॉस्पिटल'
        : isBloodBank
          ? 'Blood Bank'
          : h.sector;
      badge.textContent = `${badgeCategory} · ${h.distanceKm.toFixed(1)} ${isMr ? 'किमी' : 'km'}`;

      const title = document.createElement('div');
      title.style.fontSize = '13px';
      title.style.fontWeight = '700';
      title.style.color = '#111827';
      title.style.marginTop = '2px';
      title.textContent = h.name;

      const addr = document.createElement('div');
      addr.style.fontSize = '11px';
      addr.style.color = '#475569';
      addr.style.marginTop = '3px';
      addr.textContent = h.address;

      const dirLink = document.createElement('a');
      dirLink.href = `https://www.google.com/maps/dir/?api=1&destination=${h.latitude},${h.longitude}`;
      dirLink.target = '_blank';
      dirLink.rel = 'noopener noreferrer';
      dirLink.style.display = 'inline-block';
      dirLink.style.marginTop = '8px';
      dirLink.style.padding = '5px 10px';
      dirLink.style.borderRadius = '8px';
      dirLink.style.backgroundColor = '#E63946';
      dirLink.style.color = '#FFFFFF';
      dirLink.style.fontSize = '11px';
      dirLink.style.fontWeight = '600';
      dirLink.style.textDecoration = 'none';
      dirLink.textContent = isMr ? 'दिशानिर्देश पहा ↗' : 'Get Directions ↗';

      popupEl.append(badge, title, addr, dirLink);
      marker.bindPopup(popupEl);
      bounds.extend([h.latitude, h.longitude]);
    });

    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [32, 32], maxZoom: 14 });
    }

    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 120);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
    };
  }, [hospitals, centerLat, centerLon, locationLabel, isMr]);

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
      <div className="px-4 py-2.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 bg-slate-50">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#111827]">
            <span className="w-2.5 h-2.5 rounded-full bg-[#E63946] inline-block" />
            {isMr ? 'ब्लड बँक' : 'Blood Bank'}
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#111827]">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-700 inline-block" />
            {isMr ? 'सरकारी हॉस्पिटल' : 'Govt Hospital'}
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#111827]">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-900 inline-block" />
            {isMr ? 'खाजगी हॉस्पिटल' : 'Private Hospital'}
          </span>
        </div>
        <span className="text-slate-500">
          {isMr ? 'पिनवर क्लिक करून दिशानिर्देश पहा' : 'Tap any pin for directions'}
        </span>
      </div>
      <div ref={mapElRef} className="w-full h-[360px] sm:h-[420px] z-0" />
    </div>
  );
}
