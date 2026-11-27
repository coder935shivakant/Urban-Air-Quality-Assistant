import type { SmogSeverity } from '../types/airQuality';
import {
  clampAqi,
  estimatePm25FromAqi,
  getSeverityFromAqi,
} from './airQualityLogic';

export interface CityCoordinates {
  lat: number;
  lng: number;
  label: string;
}

export interface SpatialAqiZone {
  id: string;
  name: string;
  zoneType: 'core' | 'arterial' | 'park' | 'outer';
  lat: number;
  lng: number;
  aqi: number;
  pm25: number;
  severity: SmogSeverity;
  radiusMeters: number;
  fillColor: string;
  strokeColor: string;
  guidanceNote: string;
}

export interface CitySpatialAqiOverlay {
  cityName: string;
  center: CityCoordinates;
  baseAqi: number;
  baseSeverity: SmogSeverity;
  hotspotAqi: number;
  cleanestZoneAqi: number;
  zones: SpatialAqiZone[];
}

const KNOWN_CITY_COORDS: Record<string, CityCoordinates> = {
  'delhi ncr': { lat: 28.6139, lng: 77.209, label: 'Delhi NCR' },
  delhi: { lat: 28.6139, lng: 77.209, label: 'Delhi' },
  noida: { lat: 28.5355, lng: 77.391, label: 'Noida' },
  gurugram: { lat: 28.4595, lng: 77.0266, label: 'Gurugram' },
  lucknow: { lat: 26.8467, lng: 80.9462, label: 'Lucknow' },
  bengaluru: { lat: 12.9716, lng: 77.5946, label: 'Bengaluru' },
  bangalore: { lat: 12.9716, lng: 77.5946, label: 'Bengaluru' },
  kanpur: { lat: 26.4499, lng: 80.3319, label: 'Kanpur' },
  mumbai: { lat: 19.076, lng: 72.8777, label: 'Mumbai' },
  kolkata: { lat: 22.5726, lng: 88.3639, label: 'Kolkata' },
  patna: { lat: 25.5941, lng: 85.1376, label: 'Patna' },
  jaipur: { lat: 26.9124, lng: 75.7873, label: 'Jaipur' },
  chandigarh: { lat: 30.7333, lng: 76.7794, label: 'Chandigarh' },
  pune: { lat: 18.5204, lng: 73.8567, label: 'Pune' },
  hyderabad: { lat: 17.385, lng: 78.4867, label: 'Hyderabad' },
  chennai: { lat: 13.0827, lng: 80.2707, label: 'Chennai' },
  ahmedabad: { lat: 23.0225, lng: 72.5714, label: 'Ahmedabad' },
  lahore: { lat: 31.5204, lng: 74.3587, label: 'Lahore' },
  beijing: { lat: 39.9042, lng: 116.4074, label: 'Beijing' },
  london: { lat: 51.5072, lng: -0.1276, label: 'London' },
};

export function getSeverityColors(severity: SmogSeverity): {
  strokeColor: string;
  fillColor: string;
} {
  switch (severity) {
    case 'Hazardous':
      return { strokeColor: '#881337', fillColor: '#BE123C' };
    case 'Severe':
      return { strokeColor: '#B91C1C', fillColor: '#DC2626' };
    case 'Poor':
      return { strokeColor: '#B45309', fillColor: '#D97706' };
    case 'Moderate':
    default:
      return { strokeColor: '#0F766E', fillColor: '#0D9488' };
  }
}

export function resolveCityCoordinates(cityName: string): CityCoordinates {
  const cleaned = cityName.trim() || 'Delhi NCR';
  const lookup = KNOWN_CITY_COORDS[cleaned.toLowerCase()];
  if (lookup) {
    return { ...lookup, label: cleaned };
  }

  // Deterministic regional coordinate fallback so arbitrary custom cities stay valid
  let hash = 0;
  for (let i = 0; i < cleaned.length; i += 1) {
    hash = (hash * 31 + cleaned.charCodeAt(i)) >>> 0;
  }
  const latOffset = ((hash % 900) / 900 - 0.5) * 10;
  const lngOffset = (((hash >> 5) % 900) / 900 - 0.5) * 10;

  return {
    lat: Number((25.5 + latOffset).toFixed(4)),
    lng: Number((79.0 + lngOffset).toFixed(4)),
    label: cleaned,
  };
}

export function buildCitySpatialAqiOverlay(
  cityName: string,
  rawAqi: number,
): CitySpatialAqiOverlay {
  const safeCity = cityName.trim() || 'Delhi NCR';
  const baseAqi = clampAqi(rawAqi);
  const center = resolveCityCoordinates(safeCity);
  const baseSeverity = getSeverityFromAqi(baseAqi);

  const specs: Array<{
    id: string;
    name: string;
    zoneType: SpatialAqiZone['zoneType'];
    dLat: number;
    dLng: number;
    multiplier: number;
    radiusMeters: number;
    guidanceNote: string;
  }> = [
    {
      id: 'zone-core',
      name: `${safeCity} Central Core`,
      zoneType: 'core',
      dLat: 0,
      dLng: 0,
      multiplier: 1,
      radiusMeters: 3800,
      guidanceNote:
        'Primary city baseline; seal street-facing drafts during morning and evening inversions.',
    },
    {
      id: 'zone-arterial',
      name: 'Main Arterial Road Corridor',
      zoneType: 'arterial',
      dLat: 0.024,
      dLng: -0.028,
      multiplier: 1.13,
      radiusMeters: 2400,
      guidanceNote:
        'Elevated brake/diesel PM2.5 near heavy traffic lanes; wear sealed N95/FFP2 when crossing.',
    },
    {
      id: 'zone-park',
      name: 'Green Belt / Park Buffer',
      zoneType: 'park',
      dLat: -0.022,
      dLng: 0.031,
      multiplier: 0.82,
      radiusMeters: 2300,
      guidanceNote:
        'Lower traffic density and tree canopy buffer; best relative outdoor zone around 13:00–15:30.',
    },
    {
      id: 'zone-outer',
      name: 'Outer Ring & Transit Hub',
      zoneType: 'outer',
      dLat: 0.029,
      dLng: 0.026,
      multiplier: 1.06,
      radiusMeters: 2600,
      guidanceNote:
        'Mixed commuter congestion and regional dust drift; batch errands and switch to metro/carpool.',
    },
  ];

  const zones: SpatialAqiZone[] = specs.map((spec) => {
    const zoneAqi = clampAqi(Math.round(baseAqi * spec.multiplier));
    const severity = getSeverityFromAqi(zoneAqi);
    const { strokeColor, fillColor } = getSeverityColors(severity);
    return {
      id: spec.id,
      name: spec.name,
      zoneType: spec.zoneType,
      lat: Number((center.lat + spec.dLat).toFixed(4)),
      lng: Number((center.lng + spec.dLng).toFixed(4)),
      aqi: zoneAqi,
      pm25: estimatePm25FromAqi(zoneAqi),
      severity,
      radiusMeters: spec.radiusMeters,
      fillColor,
      strokeColor,
      guidanceNote: spec.guidanceNote,
    };
  });

  const hotspotAqi = Math.max(...zones.map((z) => z.aqi));
  const cleanestZoneAqi = Math.min(...zones.map((z) => z.aqi));

  return {
    cityName: safeCity,
    center,
    baseAqi,
    baseSeverity,
    hotspotAqi,
    cleanestZoneAqi,
    zones,
  };
}
