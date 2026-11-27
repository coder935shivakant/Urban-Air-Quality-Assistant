import type {
  AdvisorPlanResponse,
  HouseholdProfile,
  RecommendationItem,
} from '../types/airQuality';

export const CACHED_PLAN_STORAGE_KEY = 'clearbreath.cachedAnalyzedPlan.v1';

export interface CachedAnalyzedPlan {
  version: 1;
  cachedAt: string;
  selectedCityId: string;
  customCityName: string;
  cityName: string;
  aqi: number;
  profile: HouseholdProfile;
  scenarioPrompt: string;
  plan: AdvisorPlanResponse;
  selectedActionIds: string[];
}

export interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}

function getBrowserStorage(storage?: StorageLike): StorageLike | null {
  if (storage) return storage;
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function isValidRecommendation(item: unknown): item is RecommendationItem {
  if (!item || typeof item !== 'object') return false;
  const rec = item as Partial<RecommendationItem>;
  return (
    typeof rec.id === 'string' &&
    rec.id.length > 0 &&
    typeof rec.title === 'string' &&
    typeof rec.summary === 'string' &&
    typeof rec.category === 'string' &&
    typeof rec.pm25ReductionPct === 'number' &&
    typeof rec.co2SavedKgPerDay === 'number'
  );
}

function isValidProfile(profile: unknown): profile is HouseholdProfile {
  if (!profile || typeof profile !== 'object') return false;
  const p = profile as Partial<HouseholdProfile>;
  return (
    typeof p.familySize === 'number' &&
    typeof p.hasKids === 'boolean' &&
    typeof p.hasElderly === 'boolean' &&
    typeof p.hasPets === 'boolean' &&
    typeof p.hasRespiratorySensitivity === 'boolean' &&
    typeof p.commuteMode === 'string' &&
    typeof p.workMode === 'string' &&
    typeof p.homeVentilation === 'string' &&
    typeof p.cookingHeating === 'string' &&
    typeof p.budgetPreference === 'string'
  );
}

export function serializeCachedPlan(
  input: Omit<CachedAnalyzedPlan, 'version'>,
): string {
  const payload: CachedAnalyzedPlan = {
    version: 1,
    ...input,
  };
  return JSON.stringify(payload);
}

export function parseCachedPlan(raw: string | null): CachedAnalyzedPlan | null {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const parsed = JSON.parse(raw) as Partial<CachedAnalyzedPlan>;
    if (parsed.version !== 1) return null;
    if (
      typeof parsed.cachedAt !== 'string' ||
      typeof parsed.selectedCityId !== 'string' ||
      typeof parsed.customCityName !== 'string' ||
      typeof parsed.cityName !== 'string' ||
      typeof parsed.aqi !== 'number' ||
      !Number.isFinite(parsed.aqi) ||
      typeof parsed.scenarioPrompt !== 'string' ||
      !isValidProfile(parsed.profile) ||
      !parsed.plan ||
      typeof parsed.plan.summaryHeadline !== 'string' ||
      typeof parsed.plan.advisorNote !== 'string' ||
      !Array.isArray(parsed.plan.recommendations) ||
      parsed.plan.recommendations.length === 0 ||
      !parsed.plan.recommendations.every(isValidRecommendation) ||
      !Array.isArray(parsed.selectedActionIds)
    ) {
      return null;
    }

    const validIds = new Set(parsed.plan.recommendations.map((r) => r.id));
    const cleanedSelectedIds = parsed.selectedActionIds.filter(
      (id): id is string => typeof id === 'string' && validIds.has(id),
    );

    return {
      version: 1,
      cachedAt: parsed.cachedAt,
      selectedCityId: parsed.selectedCityId,
      customCityName: parsed.customCityName,
      cityName: parsed.cityName,
      aqi: parsed.aqi,
      profile: parsed.profile,
      scenarioPrompt: parsed.scenarioPrompt,
      plan: {
        summaryHeadline: parsed.plan.summaryHeadline,
        advisorNote: parsed.plan.advisorNote,
        source: parsed.plan.source === 'gemini' ? 'gemini' : 'sample',
        recommendations: parsed.plan.recommendations,
      },
      selectedActionIds: cleanedSelectedIds,
    };
  } catch {
    return null;
  }
}

export function saveCachedPlan(
  input: Omit<CachedAnalyzedPlan, 'version'>,
  storage?: StorageLike,
): CachedAnalyzedPlan | null {
  const target = getBrowserStorage(storage);
  if (!target) return null;
  const entry: CachedAnalyzedPlan = {
    version: 1,
    ...input,
  };
  try {
    target.setItem(CACHED_PLAN_STORAGE_KEY, JSON.stringify(entry));
    return entry;
  } catch {
    return null;
  }
}

export function loadCachedPlan(storage?: StorageLike): CachedAnalyzedPlan | null {
  const target = getBrowserStorage(storage);
  if (!target) return null;
  try {
    return parseCachedPlan(target.getItem(CACHED_PLAN_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function updateCachedPlanSelections(
  selectedActionIds: string[],
  storage?: StorageLike,
): CachedAnalyzedPlan | null {
  const target = getBrowserStorage(storage);
  if (!target) return null;
  const existing = loadCachedPlan(target);
  if (!existing) return null;

  const validIds = new Set(existing.plan.recommendations.map((r) => r.id));
  const nextSelectedIds = selectedActionIds.filter((id) => validIds.has(id));
  const updated: CachedAnalyzedPlan = {
    ...existing,
    selectedActionIds: nextSelectedIds,
  };

  try {
    target.setItem(CACHED_PLAN_STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return null;
  }
}

export function clearCachedPlan(storage?: StorageLike): void {
  const target = getBrowserStorage(storage);
  if (!target) return;
  try {
    target.removeItem(CACHED_PLAN_STORAGE_KEY);
  } catch {
    // Ignore storage removal errors
  }
}

export function formatCachedTimestamp(isoTimestamp: string): string {
  const parsed = new Date(isoTimestamp);
  if (Number.isNaN(parsed.getTime())) return 'Recently saved';
  return parsed.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}
