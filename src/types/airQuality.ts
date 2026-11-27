export type SmogSeverity = 'Moderate' | 'Poor' | 'Severe' | 'Hazardous';

export type RecommendationCategory = 'routines' | 'iaq_hacks' | 'sustainable';

export type EffortCostLevel = 'Low' | 'Medium' | 'High';

export type CommuteMode =
  | 'car'
  | 'public_transit'
  | 'two_wheeler'
  | 'walk_cycle'
  | 'wfh';

export type WorkMode = 'wfh' | 'hybrid' | 'outdoor_field' | 'office_commute';

export type HomeVentilation =
  | 'sealed_ac'
  | 'natural_cross'
  | 'road_facing_open';

export type CookingHeating =
  | 'lpg_gas'
  | 'electric_induction'
  | 'biomass_wood'
  | 'space_heater';

export type BudgetPreference = 'diy_low_cost' | 'balanced' | 'hepa_ready';

export interface CityPreset {
  id: string;
  name: string;
  region: string;
  defaultAqi: number;
  winterPattern: string;
}

export interface HouseholdProfile {
  familySize: number;
  hasKids: boolean;
  hasElderly: boolean;
  hasPets: boolean;
  hasRespiratorySensitivity: boolean;
  commuteMode: CommuteMode;
  workMode: WorkMode;
  homeVentilation: HomeVentilation;
  cookingHeating: CookingHeating;
  budgetPreference: BudgetPreference;
}

export interface RecommendationItem {
  id: string;
  category: RecommendationCategory;
  title: string;
  summary: string;
  timeframe: string;
  whyItWorks: string;
  personalExposureImpact: string;
  pm25ReductionPct: number;
  communityEmissionImpact: string;
  co2SavedKgPerDay: number;
  noxReductionLevel: 'Low' | 'Moderate' | 'High';
  effort: EffortCostLevel;
  cost: EffortCostLevel;
  mythNote?: string;
  priorityForVulnerable: boolean;
}

export interface AdvisorPlanResponse {
  summaryHeadline: string;
  advisorNote: string;
  source: 'gemini' | 'sample';
  recommendations: RecommendationItem[];
  warningMessage?: string;
}

export interface AqiAlertItem {
  id: string;
  severity: 'advisory' | 'warning' | 'critical' | 'emergency';
  title: string;
  message: string;
  thresholdLabel: string;
  immediateAction: string;
}

export interface AlertBadgeState {
  aqi: number;
  severity: SmogSeverity;
  badgeLabel: string;
  alertCount: number;
  isHazardous: boolean;
  isElevated: boolean;
  estimatedPm25: number;
  alerts: AqiAlertItem[];
}

export interface ImpactSummary {
  activeCount: number;
  totalCount: number;
  pm25ExposureReductionPct: number;
  effectiveIndoorAqi: number;
  co2SavedKgDaily: number;
  weeklyCo2SavedKg: number;
  respiratoryProtectionLabel: string;
  communityImpactLabel: string;
}

export interface SamplePromptPreset {
  id: string;
  label: string;
  cityId: string;
  aqi: number;
  prompt: string;
}
