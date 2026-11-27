import type { HouseholdProfile } from '../types/airQuality';
import { clampAqi } from './airQualityLogic';

export type WeatherTriggerType =
  | 'temperature_inversion'
  | 'smog_spike'
  | 'stagnant_fog'
  | 'stable';

export interface SimulatedRegionalWeather {
  cityName: string;
  windSpeedKmh: number;
  mixingHeightMeters: number;
  humidityPct: number;
  temperatureC: number;
  inversionRiskLabel: 'High Inversion Trap' | 'Moderate Stagnation' | 'Good Dispersion';
}

export interface SeasonalHealthAlertState {
  id: string;
  hasWarning: boolean;
  severity: 'stable' | 'elevated' | 'severe';
  triggerType: WeatherTriggerType;
  badgeLabel: string;
  title: string;
  shortSummary: string;
  healthGuidance: string;
  weather: SimulatedRegionalWeather;
  autoDismissSeconds: number;
}

const HIGH_INVERSION_CITIES = new Set([
  'delhi ncr',
  'delhi',
  'noida',
  'gurugram',
  'lucknow',
  'kanpur',
  'patna',
  'lahore',
]);

export function buildSimulatedRegionalWeather(
  cityName: string,
  rawAqi: number,
): SimulatedRegionalWeather {
  const safeCity = cityName.trim() || 'Delhi NCR';
  const aqi = clampAqi(rawAqi);
  const lower = safeCity.toLowerCase();
  const isBasinCity = HIGH_INVERSION_CITIES.has(lower);

  let hash = 0;
  for (let i = 0; i < safeCity.length; i += 1) {
    hash = (hash * 31 + safeCity.charCodeAt(i)) >>> 0;
  }

  const aqiFactor = Math.min(1, Math.max(0, (aqi - 40) / 420));
  const windBase = 15.5 - aqiFactor * 12.2 - (isBasinCity ? 1.1 : 0);
  const windSpeedKmh = Number(
    Math.max(1.8, windBase + ((hash % 9) - 4) * 0.25).toFixed(1),
  );

  const mixingBase = 880 - aqiFactor * 780 - (isBasinCity ? 60 : 0);
  const mixingHeightMeters = Math.max(
    115,
    Math.round(mixingBase + ((hash % 7) - 3) * 12),
  );

  const humidityPct = Math.min(
    94,
    Math.max(38, Math.round(48 + aqiFactor * 34 + (isBasinCity ? 6 : 0))),
  );

  const temperatureC = isBasinCity
    ? Math.max(7, Math.round(16 - aqiFactor * 6))
    : Math.max(12, Math.round(23 - aqiFactor * 7));

  let inversionRiskLabel: SimulatedRegionalWeather['inversionRiskLabel'] =
    'Good Dispersion';
  if (windSpeedKmh <= 5.5 || mixingHeightMeters <= 280) {
    inversionRiskLabel = 'High Inversion Trap';
  } else if (windSpeedKmh <= 9.5 || mixingHeightMeters <= 520) {
    inversionRiskLabel = 'Moderate Stagnation';
  }

  return {
    cityName: safeCity,
    windSpeedKmh,
    mixingHeightMeters,
    humidityPct,
    temperatureC,
    inversionRiskLabel,
  };
}

export function evaluateSeasonalHealthAlert(
  cityName: string,
  rawAqi: number,
  profile: HouseholdProfile,
): SeasonalHealthAlertState {
  const aqi = clampAqi(rawAqi);
  const weather = buildSimulatedRegionalWeather(cityName, aqi);
  const hasVulnerable =
    profile.hasKids || profile.hasElderly || profile.hasRespiratorySensitivity;

  const vulnerableNote = hasVulnerable
    ? 'Keep vulnerable family members indoors with bedroom air sealing and filtration running.'
    : 'Limit vigorous outdoor exertion and keep indoor ventilation closed during peak traffic hours.';

  if (aqi >= 301 || weather.mixingHeightMeters <= 240) {
    const isInversion = weather.temperatureC <= 15 && weather.windSpeedKmh <= 5.5;
    const triggerType: WeatherTriggerType = isInversion
      ? 'temperature_inversion'
      : 'smog_spike';
    return {
      id: `${weather.cityName.toLowerCase()}-${triggerType}-severe`,
      hasWarning: true,
      severity: 'severe',
      triggerType,
      badgeLabel: 'Seasonal Health Alert',
      title: isInversion
        ? `Imminent winter temperature inversion in ${weather.cityName}`
        : `Imminent severe smog spike in ${weather.cityName}`,
      shortSummary: `Shallow ${weather.mixingHeightMeters} m mixing layer & ${weather.windSpeedKmh} km/h winds will trap surface PM2.5 tonight.`,
      healthGuidance: `Rapid evening buildup expected between 18:00 and 09:00. ${vulnerableNote}`,
      weather,
      autoDismissSeconds: 12,
    };
  }

  if (aqi >= 150 || weather.inversionRiskLabel !== 'Good Dispersion') {
    const triggerType: WeatherTriggerType =
      weather.humidityPct >= 72 ? 'stagnant_fog' : 'smog_spike';
    return {
      id: `${weather.cityName.toLowerCase()}-${triggerType}-elevated`,
      hasWarning: true,
      severity: 'elevated',
      triggerType,
      badgeLabel: 'Seasonal Health Alert',
      title:
        triggerType === 'stagnant_fog'
          ? `Stagnant haze & overnight fog trap in ${weather.cityName}`
          : `Imminent rush-hour smog buildup in ${weather.cityName}`,
      shortSummary: `Light ${weather.windSpeedKmh} km/h winds & ${weather.humidityPct}% humidity slow pollutant clearing.`,
      healthGuidance: `Shift outdoor walks to the 13:00–15:30 midday window. ${vulnerableNote}`,
      weather,
      autoDismissSeconds: 12,
    };
  }

  return {
    id: `${weather.cityName.toLowerCase()}-stable`,
    hasWarning: false,
    severity: 'stable',
    triggerType: 'stable',
    badgeLabel: 'Seasonal Weather',
    title: `Steady atmospheric dispersion in ${weather.cityName}`,
    shortSummary: `Breezy ${weather.windSpeedKmh} km/h winds and a ${weather.mixingHeightMeters} m boundary layer prevent heavy inversion buildup.`,
    healthGuidance:
      'Normal midday cross-ventilation is effective today; monitor main-road corridors during peak commute hours.',
    weather,
    autoDismissSeconds: 12,
  };
}
