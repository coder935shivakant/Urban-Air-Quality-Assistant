import type { SmogSeverity } from '../types/airQuality';
import {
  clampAqi,
  estimatePm25FromAqi,
  getSeverityFromAqi,
} from './airQualityLogic';

export interface DailyAqiTrendPoint {
  dayLabel: string;
  dateIso: string;
  aqi: number;
  pm25: number;
  severity: SmogSeverity;
  patternNote: string;
}

export interface SevenDayTrendSummary {
  cityName: string;
  points: DailyAqiTrendPoint[];
  sevenDayAvg: number;
  peakDay: DailyAqiTrendPoint;
  deltaVsYesterday: number;
  trendDirectionLabel: string;
}

function hashCitySeed(cityName: string): number {
  const clean = cityName.trim().toLowerCase() || 'city';
  let hash = 0;
  for (let i = 0; i < clean.length; i += 1) {
    hash = (hash * 31 + clean.charCodeAt(i)) >>> 0;
  }
  return hash;
}

const CITY_CURVE_PATTERNS: Record<string, number[]> = {
  'delhi ncr': [-48, -22, 15, -10, 26, -14, 0],
  lucknow: [-35, -18, 8, -25, 19, -8, 0],
  bengaluru: [-14, -8, 12, -16, 6, -5, 0],
};

const PATTERN_NOTES = [
  'Light afternoon wind dispersion',
  'Weekend corridor traffic lull',
  'Morning thermal inversion buildup',
  'Evening cooking & rush-hour haze',
  'Stagnant winter boundary layer',
  'Overnight particulate accumulation',
  'Current simulated conditions',
];

export function buildSevenDayAqiTrend(
  cityName: string,
  rawCurrentAqi: number,
  referenceDate: Date = new Date('2026-11-26T12:00:00Z'),
): SevenDayTrendSummary {
  const currentAqi = clampAqi(rawCurrentAqi);
  const cleanCity = cityName.trim() || 'Delhi NCR';
  const normalizedKey = cleanCity.toLowerCase();

  let offsets = CITY_CURVE_PATTERNS[normalizedKey];
  if (!offsets) {
    const seed = hashCitySeed(cleanCity);
    const scale = currentAqi >= 250 ? 1 : 0.45;
    offsets = [0, 1, 2, 3, 4, 5].map((idx) => {
      const wave = ((seed >> (idx * 3)) % 55) - 28;
      return Math.round(wave * scale);
    });
    offsets.push(0);
  }

  const weekdayFormatter = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });

  const points: DailyAqiTrendPoint[] = offsets.map((offset, idx) => {
    const date = new Date(referenceDate.getTime());
    date.setUTCDate(referenceDate.getUTCDate() - (6 - idx));
    const dateIso = date.toISOString().slice(0, 10);
    const dayLabel = idx === 6 ? 'Today' : weekdayFormatter.format(date);

    // Scale preset offset gently if user drags AQI slider to Moderate/Hazardous extremes
    const scaleFactor =
      currentAqi < 120 && normalizedKey === 'delhi ncr' ? 0.35 : 1;
    const pointAqi =
      idx === 6 ? currentAqi : clampAqi(currentAqi + Math.round(offset * scaleFactor));

    return {
      dayLabel,
      dateIso,
      aqi: pointAqi,
      pm25: estimatePm25FromAqi(pointAqi),
      severity: getSeverityFromAqi(pointAqi),
      patternNote: PATTERN_NOTES[idx] ?? 'Daily winter pattern',
    };
  });

  const total = points.reduce((sum, p) => sum + p.aqi, 0);
  const sevenDayAvg = Math.round(total / points.length);

  let peakDay = points[0];
  for (const p of points) {
    if (p.aqi > peakDay.aqi) peakDay = p;
  }

  const yesterday = points[points.length - 2];
  const today = points[points.length - 1];
  const deltaVsYesterday = today.aqi - yesterday.aqi;

  let trendDirectionLabel = 'Steady vs yesterday';
  if (deltaVsYesterday >= 12) {
    trendDirectionLabel = `+${deltaVsYesterday} AQI vs yesterday (rising)`;
  } else if (deltaVsYesterday <= -12) {
    trendDirectionLabel = `${deltaVsYesterday} AQI vs yesterday (easing)`;
  } else if (deltaVsYesterday !== 0) {
    const sign = deltaVsYesterday > 0 ? '+' : '';
    trendDirectionLabel = `${sign}${deltaVsYesterday} AQI vs yesterday`;
  }

  return {
    cityName: cleanCity,
    points,
    sevenDayAvg,
    peakDay,
    deltaVsYesterday,
    trendDirectionLabel,
  };
}
