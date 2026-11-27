import type {
  HouseholdProfile,
  ImpactSummary,
  RecommendationItem,
  SmogSeverity,
} from '../types/airQuality';
import { clampAqi, getSeverityFromAqi } from './airQualityLogic';

export interface SharedActionSummary {
  title: string;
  timeframe: string;
  pm25Pct: number;
  co2Kg: number;
}

export interface SharedPlanPayload {
  v: 1;
  planCode: string;
  city: string;
  aqi: number;
  severity: SmogSeverity;
  familySize: number;
  pm25DropPct: number;
  indoorAqi: number;
  co2SavedKg: number;
  weeklyCo2Kg: number;
  actions: SharedActionSummary[];
  createdAt: string;
}

function toBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 = btoa(binary);
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(encoded: string): string {
  const normalized = encoded.replace(/-/g, '+').replace(/_/g, '/');
  const padLength = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + '='.repeat(padLength);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function generatePlanCode(
  cityName: string,
  aqi: number,
  selectedIds: string[],
  nonce?: string,
): string {
  const seed = `${cityName}|${aqi}|${selectedIds.join(',')}|${nonce ?? ''}`;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const code = (hash >>> 0).toString(36).toUpperCase().padStart(6, '0').slice(0, 6);
  return `CB-${code}`;
}

export function createSharedPlanPayload(params: {
  cityName: string;
  aqi: number;
  profile: HouseholdProfile;
  items: RecommendationItem[];
  selectedIds: string[];
  impact: ImpactSummary;
  nonce?: string;
  createdAt?: string;
}): SharedPlanPayload {
  const aqi = clampAqi(params.aqi);
  const selectedSet = new Set(params.selectedIds);
  const selectedItems = params.items.filter((item) => selectedSet.has(item.id));

  return {
    v: 1,
    planCode: generatePlanCode(
      params.cityName,
      aqi,
      params.selectedIds,
      params.nonce,
    ),
    city: params.cityName.trim() || 'Delhi NCR',
    aqi,
    severity: getSeverityFromAqi(aqi),
    familySize: params.profile.familySize,
    pm25DropPct: params.impact.pm25ExposureReductionPct,
    indoorAqi: params.impact.effectiveIndoorAqi,
    co2SavedKg: params.impact.co2SavedKgDaily,
    weeklyCo2Kg: params.impact.weeklyCo2SavedKg,
    actions: selectedItems.slice(0, 8).map((item) => ({
      title: item.title,
      timeframe: item.timeframe,
      pm25Pct: item.pm25ReductionPct,
      co2Kg: item.co2SavedKgPerDay,
    })),
    createdAt: params.createdAt ?? new Date().toISOString().slice(0, 10),
  };
}

export function encodeSharedPlanPayload(payload: SharedPlanPayload): string {
  return toBase64Url(JSON.stringify(payload));
}

export function decodeSharedPlanPayload(encoded: string): SharedPlanPayload | null {
  if (!encoded || typeof encoded !== 'string') return null;
  try {
    const json = fromBase64Url(encoded.trim());
    const parsed = JSON.parse(json) as Partial<SharedPlanPayload>;
    if (
      parsed.v !== 1 ||
      typeof parsed.city !== 'string' ||
      typeof parsed.aqi !== 'number' ||
      !Array.isArray(parsed.actions)
    ) {
      return null;
    }
    const safeAqi = clampAqi(parsed.aqi);
    return {
      v: 1,
      planCode: typeof parsed.planCode === 'string' ? parsed.planCode : 'CB-PLAN',
      city: parsed.city.slice(0, 80),
      aqi: safeAqi,
      severity: getSeverityFromAqi(safeAqi),
      familySize: Math.max(1, Math.min(12, Number(parsed.familySize) || 4)),
      pm25DropPct: Math.max(0, Math.min(100, Number(parsed.pm25DropPct) || 0)),
      indoorAqi: Math.max(10, Math.min(500, Number(parsed.indoorAqi) || safeAqi)),
      co2SavedKg: Math.max(0, Number(parsed.co2SavedKg) || 0),
      weeklyCo2Kg: Math.max(0, Number(parsed.weeklyCo2Kg) || 0),
      actions: parsed.actions
        .filter((a) => a && typeof a.title === 'string')
        .slice(0, 8)
        .map((a) => ({
          title: String(a.title).slice(0, 140),
          timeframe: String(a.timeframe ?? 'Daily').slice(0, 60),
          pm25Pct: Math.max(0, Math.min(100, Number(a.pm25Pct) || 0)),
          co2Kg: Math.max(0, Number(a.co2Kg) || 0),
        })),
      createdAt:
        typeof parsed.createdAt === 'string'
          ? parsed.createdAt.slice(0, 20)
          : new Date().toISOString().slice(0, 10),
    };
  } catch {
    return null;
  }
}

export function buildShareUrl(
  origin: string,
  pathname: string,
  payload: SharedPlanPayload,
): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const cleanPath = pathname.startsWith('/') ? pathname : `/${pathname}`;
  const encoded = encodeSharedPlanPayload(payload);
  return `${cleanOrigin}${cleanPath}?plan=${encoded}`;
}

export function formatSocialPostCaption(
  payload: SharedPlanPayload,
  shareUrl: string,
): string {
  const topActions = payload.actions
    .slice(0, 3)
    .map((a) => `• ${a.title}`)
    .join('\n');

  const actionBlock = topActions ? `\n\nTop habits today:\n${topActions}` : '';

  return (
    `Our Family Clean Air Plan (${payload.city} · AQI ${payload.aqi} ${payload.severity}):\n` +
    `-${payload.pm25DropPct}% indoor PM2.5 exposure (Est. indoor AQI ~${payload.indoorAqi}) and ${payload.co2SavedKg} kg CO2/day saved.` +
    `${actionBlock}\n\nView or customize plan (${payload.planCode}): ${shareUrl}`
  );
}
