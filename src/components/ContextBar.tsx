import React from 'react';
import { MapPin, SlidersHorizontal, ShieldAlert } from 'lucide-react';
import type {
  AlertBadgeState,
  HouseholdProfile,
  SmogSeverity,
} from '../types/airQuality';
import {
  CITY_PRESETS,
  getDefaultAqiForSeverity,
} from '../utils/airQualityLogic';
import { AqiNotificationSystem } from './AqiNotificationSystem';
import { RecentAirQualityTrends } from './RecentAirQualityTrends';
import { CityAqiMap } from './CityAqiMap';

interface ContextBarProps {
  selectedCityId: string;
  customCityName: string;
  activeCityName: string;
  aqi: number;
  profile: HouseholdProfile;
  alertState: AlertBadgeState;
  dismissedAlertIds: string[];
  onSelectCityPreset: (cityId: string) => void;
  onChangeCustomCity: (name: string) => void;
  onChangeAqi: (nextAqi: number) => void;
  onOpenProfile: () => void;
  onDismissAlert: (id: string) => void;
  onRestoreAlerts: () => void;
  onJumpToProtection: () => void;
}

const SEVERITY_OPTIONS: SmogSeverity[] = [
  'Moderate',
  'Poor',
  'Severe',
  'Hazardous',
];

export const ContextBar: React.FC<ContextBarProps> = ({
  selectedCityId,
  customCityName,
  activeCityName,
  aqi,
  profile,
  alertState,
  dismissedAlertIds,
  onSelectCityPreset,
  onChangeCustomCity,
  onChangeAqi,
  onOpenProfile,
  onDismissAlert,
  onRestoreAlerts,
  onJumpToProtection,
}) => {
  const vulnerableTags: string[] = [];
  if (profile.hasKids) vulnerableTags.push('Kids');
  if (profile.hasElderly) vulnerableTags.push('Elderly');
  if (profile.hasPets) vulnerableTags.push('Pets');
  if (profile.hasRespiratorySensitivity) vulnerableTags.push('Asthma/Sensitive');

  const topAlert = alertState.alerts[0];
  const showHazardousBanner =
    alertState.isHazardous && topAlert && !dismissedAlertIds.includes(topAlert.id);

  return (
    <section
      id="overview"
      aria-label="Location and air quality context"
      className="border-b border-slate-200 bg-white"
    >
      <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          {/* Left: Location & Simulated AQI Controls */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 mr-1">
                <MapPin className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                Location
              </span>
              <div
                role="group"
                aria-label="City presets"
                className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
              >
                {CITY_PRESETS.map((city) => {
                  const active = selectedCityId === city.id;
                  return (
                    <button
                      key={city.id}
                      type="button"
                      onClick={() => onSelectCityPreset(city.id)}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {city.name}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => onSelectCityPreset('custom')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedCityId === 'custom'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Custom City
                </button>
              </div>

              {selectedCityId === 'custom' && (
                <div className="flex items-center gap-2">
                  <label htmlFor="custom-city-input" className="sr-only">
                    Custom city name
                  </label>
                  <input
                    id="custom-city-input"
                    type="text"
                    value={customCityName}
                    onChange={(e) => onChangeCustomCity(e.target.value)}
                    placeholder="Enter city (e.g. Kanpur)"
                    className="w-44 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                  />
                </div>
              )}
            </div>

            {/* Simulated Smog Severity & Exact AQI Slider */}
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-semibold text-slate-700">
                Winter Smog Level
              </span>
              <div
                role="group"
                aria-label="Simulated smog severity"
                className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
              >
                {SEVERITY_OPTIONS.map((level) => {
                  const isActive = alertState.severity === level;
                  return (
                    <button
                      key={level}
                      type="button"
                      onClick={() => onChangeAqi(getDefaultAqiForSeverity(level))}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {level}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2.5">
                <label
                  htmlFor="aqi-slider"
                  className="text-xs font-medium text-slate-600 whitespace-nowrap"
                >
                  AQI:
                </label>
                <input
                  id="aqi-slider"
                  type="range"
                  min={25}
                  max={500}
                  step={5}
                  value={aqi}
                  onChange={(e) => onChangeAqi(Number(e.target.value))}
                  className="h-1.5 w-28 sm:w-36 cursor-pointer accent-teal-700"
                />
                <label htmlFor="aqi-number-input" className="sr-only">
                  Exact AQI value
                </label>
                <input
                  id="aqi-number-input"
                  type="number"
                  min={15}
                  max={500}
                  value={aqi}
                  onChange={(e) => onChangeAqi(Number(e.target.value))}
                  className="w-16 rounded-md border border-slate-300 bg-white px-2 py-1 text-center font-mono text-xs font-semibold text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Right: Dynamic Notification System + Household Context Summary */}
          <div className="flex flex-col items-start gap-2.5 lg:items-end">
            <AqiNotificationSystem
              cityName={activeCityName}
              alertState={alertState}
              dismissedIds={dismissedAlertIds}
              onDismissAlert={onDismissAlert}
              onRestoreAlerts={onRestoreAlerts}
              onJumpToProtection={onJumpToProtection}
            />

            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span>{profile.familySize} members</span>
              {vulnerableTags.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{vulnerableTags.join(', ')}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>
                {profile.budgetPreference === 'diy_low_cost'
                  ? 'Low-cost / DIY'
                  : profile.budgetPreference === 'balanced'
                    ? 'Balanced budget'
                    : 'HEPA-ready'}
              </span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onOpenProfile}
                className="inline-flex items-center gap-1 font-medium text-teal-800 hover:text-teal-950 hover:underline cursor-pointer"
              >
                <SlidersHorizontal className="h-3 w-3" aria-hidden="true" />
                Edit household
              </button>
            </div>
          </div>
        </div>

        {/* Dynamic Hazardous Condition Warning Strip */}
        {showHazardousBanner && (
          <div
            role="alert"
            data-testid="hazardous-warning-banner"
            className={`mt-4 flex flex-col gap-3 rounded-xl border px-4 py-3 sm:flex-row sm:items-center sm:justify-between ${
              alertState.severity === 'Hazardous'
                ? 'border-rose-300 bg-rose-50 text-rose-950'
                : 'border-red-200 bg-red-50 text-red-950'
            }`}
          >
            <div className="flex items-start gap-3">
              <ShieldAlert
                className="mt-0.5 h-5 w-5 shrink-0 text-red-700"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-semibold">{topAlert.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed opacity-90">
                  {topAlert.immediateAction}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onJumpToProtection}
                className="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800 transition-colors whitespace-nowrap cursor-pointer"
              >
                Protective Hacks
              </button>
            </div>
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7">
            <RecentAirQualityTrends
              cityName={activeCityName}
              currentAqi={aqi}
              severity={alertState.severity}
            />
          </div>
          <div className="lg:col-span-5">
            <CityAqiMap cityName={activeCityName} currentAqi={aqi} />
          </div>
        </div>
      </div>
    </section>
  );
};
