import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CloudFog, Wind, X } from 'lucide-react';
import type { SeasonalHealthAlertState } from '../utils/seasonalWeatherAlert';

interface TopNavProps {
  seasonalAlert: SeasonalHealthAlertState;
  onOpenProfile: () => void;
  onJumpToProtection: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  seasonalAlert,
  onOpenProfile,
  onJumpToProtection,
}) => {
  const [isPopoverOpen, setIsPopoverOpen] = useState<boolean>(false);
  const [showTemporaryWarning, setShowTemporaryWarning] = useState<boolean>(
    seasonalAlert.hasWarning,
  );
  const [secondsLeft, setSecondsLeft] = useState<number>(
    seasonalAlert.autoDismissSeconds,
  );

  const containerRef = useRef<HTMLDivElement | null>(null);

  // Trigger temporary warning whenever regional weather shifts to a new active alert ID
  useEffect(() => {
    if (!seasonalAlert.hasWarning) {
      setShowTemporaryWarning(false);
      return;
    }

    setShowTemporaryWarning(true);
    setSecondsLeft(seasonalAlert.autoDismissSeconds);

    const intervalId = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(intervalId);
          setShowTemporaryWarning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [
    seasonalAlert.id,
    seasonalAlert.hasWarning,
    seasonalAlert.autoDismissSeconds,
  ]);

  // Close popover on outside click or Escape
  useEffect(() => {
    if (!isPopoverOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsPopoverOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsPopoverOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isPopoverOpen]);

  const triggerColors =
    seasonalAlert.severity === 'severe'
      ? 'border-red-300 bg-red-50 text-red-900 hover:bg-red-100'
      : seasonalAlert.severity === 'elevated'
        ? 'border-amber-300 bg-amber-50 text-amber-950 hover:bg-amber-100'
        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100';

  const bannerColors =
    seasonalAlert.severity === 'severe'
      ? 'border-red-200 bg-red-50 text-red-950'
      : 'border-amber-200 bg-amber-50 text-amber-950';

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3.5 sm:gap-8 sm:px-6 lg:px-8">
        <a
          href="#overview"
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700"
        >
          ClearBreath
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          <a
            href="#overview"
            className="whitespace-nowrap shrink-0 hover:text-slate-900 hover:underline underline-offset-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700"
          >
            Overview
          </a>
          <a
            href="#advisor"
            className="whitespace-nowrap shrink-0 hover:text-slate-900 hover:underline underline-offset-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700"
          >
            AI Advisor
          </a>
          <a
            href="#recommendations"
            className="whitespace-nowrap shrink-0 hover:text-slate-900 hover:underline underline-offset-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700"
          >
            Action Guide
          </a>
          <a
            href="#simulator"
            className="whitespace-nowrap shrink-0 hover:text-slate-900 hover:underline underline-offset-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700"
          >
            Impact Simulator
          </a>
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="relative" ref={containerRef}>
            <button
              type="button"
              data-testid="seasonal-alert-trigger"
              onClick={() => setIsPopoverOpen((prev) => !prev)}
              aria-expanded={isPopoverOpen}
              aria-haspopup="dialog"
              aria-label={`${seasonalAlert.badgeLabel}: ${seasonalAlert.title}`}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 sm:px-3 ${triggerColors}`}
            >
              {seasonalAlert.hasWarning ? (
                <CloudFog className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <Wind className="h-3.5 w-3.5 shrink-0 text-teal-700" aria-hidden="true" />
              )}
              <span className="sm:hidden">
                {seasonalAlert.hasWarning ? 'Health Alert' : 'Weather'}
              </span>
              <span className="hidden sm:inline">
                {seasonalAlert.hasWarning
                  ? 'Seasonal Health Alert'
                  : 'Weather Clear'}
              </span>
            </button>

            {isPopoverOpen && (
              <div
                role="dialog"
                aria-label="Regional weather and seasonal health forecast"
                data-testid="seasonal-alert-popover"
                className="fixed inset-x-4 top-16 z-40 rounded-xl border border-slate-200 bg-white p-4 shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96"
              >
                <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
                  <div>
                    <p className="text-[11px] font-semibold text-slate-500">
                      Simulated Regional Weather · {seasonalAlert.weather.cityName}
                    </p>
                    <h3 className="mt-0.5 font-display text-sm font-semibold text-slate-900">
                      {seasonalAlert.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsPopoverOpen(false)}
                    aria-label="Close seasonal health alert details"
                    className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-lg bg-slate-50 px-3 py-2">
                    <p className="text-[11px] text-slate-500">Surface Wind</p>
                    <p className="font-mono font-semibold text-slate-900 tabular-nums">
                      {seasonalAlert.weather.windSpeedKmh} km/h
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-50 px-3 py-2">
                    <p className="text-[11px] text-slate-500">Mixing Layer</p>
                    <p className="font-mono font-semibold text-slate-900 tabular-nums">
                      {seasonalAlert.weather.mixingHeightMeters} m
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-50 px-3 py-2">
                    <p className="text-[11px] text-slate-500">Temp & Humidity</p>
                    <p className="font-mono font-semibold text-slate-900 tabular-nums">
                      {seasonalAlert.weather.temperatureC}°C · {seasonalAlert.weather.humidityPct}%
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-50 px-3 py-2">
                    <p className="text-[11px] text-slate-500">Inversion Risk</p>
                    <p className="font-semibold text-slate-900">
                      {seasonalAlert.weather.inversionRiskLabel}
                    </p>
                  </div>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-700">
                  {seasonalAlert.shortSummary} {seasonalAlert.healthGuidance}
                </p>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-200 pt-3">
                  {seasonalAlert.hasWarning ? (
                    <button
                      type="button"
                      onClick={() => {
                        setIsPopoverOpen(false);
                        onJumpToProtection();
                      }}
                      className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      View Indoor Precautions
                    </button>
                  ) : (
                    <span className="text-xs text-slate-500">
                      No inversion warning active
                    </span>
                  )}

                  {seasonalAlert.hasWarning && !showTemporaryWarning && (
                    <button
                      type="button"
                      onClick={() => {
                        setSecondsLeft(seasonalAlert.autoDismissSeconds);
                        setShowTemporaryWarning(true);
                        setIsPopoverOpen(false);
                      }}
                      className="text-xs font-medium text-teal-800 hover:underline whitespace-nowrap cursor-pointer"
                    >
                      Show Warning Bar
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenProfile}
            className="rounded-lg bg-teal-700 px-3 py-2 text-xs font-medium text-white hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 cursor-pointer sm:px-4 sm:text-sm"
          >
            <span className="sm:hidden">Profile</span>
            <span className="hidden sm:inline">Household Profile</span>
          </button>
        </div>
      </div>

      {/* Temporary Seasonal Health Alert Warning Strip */}
      {seasonalAlert.hasWarning && showTemporaryWarning && (
        <div
          role="status"
          aria-live="polite"
          data-testid="seasonal-temporary-warning"
          className={`border-t px-4 py-2.5 sm:px-6 lg:px-8 ${bannerColors}`}
        >
          <div className="mx-auto flex max-w-7xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5 text-xs">
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <p className="leading-snug">
                <span className="font-semibold">Seasonal Health Alert:</span>{' '}
                <span>{seasonalAlert.title}.</span>{' '}
                <span className="opacity-90">{seasonalAlert.shortSummary}</span>
              </p>
            </div>

            <div className="flex items-center gap-3 self-end text-xs shrink-0 sm:self-center">
              <span className="font-mono text-[11px] opacity-75 tabular-nums whitespace-nowrap">
                Auto-hides in {secondsLeft}s
              </span>
              <button
                type="button"
                onClick={() => setIsPopoverOpen(true)}
                className="font-semibold underline underline-offset-2 hover:opacity-80 whitespace-nowrap cursor-pointer"
              >
                Forecast Details
              </button>
              <button
                type="button"
                onClick={() => setShowTemporaryWarning(false)}
                aria-label="Dismiss seasonal health alert"
                className="rounded p-1 hover:bg-black/5 transition-colors cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
