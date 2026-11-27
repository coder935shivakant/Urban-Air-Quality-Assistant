import type { ImpactSummary } from '../types/airQuality';

export type CleanAirTier =
  | 'No Actions Active'
  | 'Starter Shield'
  | 'Moderate Buffer'
  | 'Strong Protection'
  | 'Peak Clean-Air Plan';

export interface CleanAirIndexSummary {
  score: number;
  tierLabel: CleanAirTier;
  accentColor: string;
  textColorClass: string;
  exposureComponent: number;
  coverageComponent: number;
  sustainabilityComponent: number;
}

export function calculateCleanAirIndex(
  impact: ImpactSummary,
): CleanAirIndexSummary {
  if (impact.activeCount <= 0 || impact.totalCount <= 0) {
    return {
      score: 0,
      tierLabel: 'No Actions Active',
      accentColor: '#94A3B8',
      textColorClass: 'text-slate-600',
      exposureComponent: 0,
      coverageComponent: 0,
      sustainabilityComponent: 0,
    };
  }

  // Weight 1: Indoor PM2.5 exposure reduction (0..55 pts; 74% is realistic ceiling)
  const exposureComponent = Math.min(
    55,
    Math.round((Math.min(74, Math.max(0, impact.pm25ExposureReductionPct)) / 74) * 55),
  );

  // Weight 2: Active routine adoption ratio (0..25 pts)
  const coverageRatio = Math.min(1, Math.max(0, impact.activeCount / impact.totalCount));
  const coverageComponent = Math.round(coverageRatio * 25);

  // Weight 3: Community emission savings + effective indoor AQI relief (0..20 pts)
  const co2Points = Math.min(12, (Math.max(0, impact.co2SavedKgDaily) / 5) * 12);
  const indoorReliefPoints = Math.max(
    0,
    Math.min(8, ((350 - Math.min(350, Math.max(0, impact.effectiveIndoorAqi))) / 350) * 8),
  );
  const sustainabilityComponent = Math.min(
    20,
    Math.round(co2Points + indoorReliefPoints),
  );

  const score = Math.max(
    1,
    Math.min(100, exposureComponent + coverageComponent + sustainabilityComponent),
  );

  if (score >= 80) {
    return {
      score,
      tierLabel: 'Peak Clean-Air Plan',
      accentColor: '#047857',
      textColorClass: 'text-emerald-800',
      exposureComponent,
      coverageComponent,
      sustainabilityComponent,
    };
  }

  if (score >= 58) {
    return {
      score,
      tierLabel: 'Strong Protection',
      accentColor: '#0F766E',
      textColorClass: 'text-teal-800',
      exposureComponent,
      coverageComponent,
      sustainabilityComponent,
    };
  }

  if (score >= 32) {
    return {
      score,
      tierLabel: 'Moderate Buffer',
      accentColor: '#B45309',
      textColorClass: 'text-amber-800',
      exposureComponent,
      coverageComponent,
      sustainabilityComponent,
    };
  }

  return {
    score,
    tierLabel: 'Starter Shield',
    accentColor: '#B91C1C',
    textColorClass: 'text-red-700',
    exposureComponent,
    coverageComponent,
    sustainabilityComponent,
  };
}
