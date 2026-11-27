import React, { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  ShieldAlert,
  X,
} from 'lucide-react';
import type { AlertBadgeState, AqiAlertItem } from '../types/airQuality';

interface AqiNotificationSystemProps {
  cityName: string;
  alertState: AlertBadgeState;
  dismissedIds: string[];
  onDismissAlert: (id: string) => void;
  onRestoreAlerts: () => void;
  onJumpToProtection: () => void;
}

function getBadgeToneClasses(severity: AlertBadgeState['severity']): {
  button: string;
  panelHeader: string;
} {
  switch (severity) {
    case 'Hazardous':
      return {
        button:
          'bg-rose-900 text-white border-rose-950 hover:bg-rose-950',
        panelHeader: 'bg-rose-50 border-rose-200 text-rose-950',
      };
    case 'Severe':
      return {
        button:
          'bg-red-700 text-white border-red-800 hover:bg-red-800',
        panelHeader: 'bg-red-50 border-red-200 text-red-950',
      };
    case 'Poor':
      return {
        button:
          'bg-amber-700 text-white border-amber-800 hover:bg-amber-800',
        panelHeader: 'bg-amber-50 border-amber-200 text-amber-950',
      };
    case 'Moderate':
    default:
      return {
        button:
          'bg-emerald-700 text-white border-emerald-800 hover:bg-emerald-800',
        panelHeader: 'bg-emerald-50 border-emerald-200 text-emerald-950',
      };
  }
}

function getAlertItemTone(severity: AqiAlertItem['severity']): string {
  switch (severity) {
    case 'emergency':
      return 'border-rose-200 bg-rose-50/70 text-rose-950';
    case 'critical':
      return 'border-red-200 bg-red-50/70 text-red-950';
    case 'warning':
      return 'border-amber-200 bg-amber-50/70 text-amber-950';
    case 'advisory':
    default:
      return 'border-emerald-200 bg-emerald-50/60 text-emerald-950';
  }
}

export const AqiNotificationSystem: React.FC<AqiNotificationSystemProps> = ({
  cityName,
  alertState,
  dismissedIds,
  onDismissAlert,
  onRestoreAlerts,
  onJumpToProtection,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const visibleAlerts = alertState.alerts.filter(
    (alert) => !dismissedIds.includes(alert.id),
  );
  const tone = getBadgeToneClasses(alertState.severity);
  const activeCount = visibleAlerts.length;

  return (
    <div className="relative" data-testid="aqi-notification-system">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          aria-controls="aqi-notification-panel"
          data-testid="aqi-alert-badge-button"
          className={`inline-flex items-center gap-2.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${tone.button}`}
        >
          {alertState.isHazardous ? (
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : alertState.isElevated ? (
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <Bell className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span className="tabular-nums">
            {alertState.severity} Alert · AQI {alertState.aqi}
          </span>
          <span
            aria-label={`${activeCount} active alerts`}
            data-testid="aqi-alert-count"
            className="inline-flex h-5 min-w-5 items-center justify-center rounded bg-black/20 px-1.5 font-mono text-[11px] font-semibold tabular-nums"
          >
            {activeCount}
          </span>
          {isOpen ? (
            <ChevronUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          )}
        </button>
      </div>

      {isOpen && (
        <section
          id="aqi-notification-panel"
          aria-label="Location air quality alerts"
          className="mt-3 w-full rounded-xl border border-slate-200 bg-white shadow-lg lg:absolute lg:right-0 lg:z-30 lg:w-[440px]"
        >
          <div
            className={`flex items-center justify-between gap-4 rounded-t-xl border-b px-4 py-3 ${tone.panelHeader}`}
          >
            <div>
              <p className="text-xs font-semibold">
                {cityName} · {alertState.severity} Air Alert Center
              </p>
              <p className="mt-0.5 font-mono text-xs tabular-nums opacity-85">
                AQI {alertState.aqi} · Est. PM2.5 ~{alertState.estimatedPm25} µg/m³
              </p>
            </div>
            <div className="flex items-center gap-2">
              {dismissedIds.length > 0 && (
                <button
                  type="button"
                  onClick={onRestoreAlerts}
                  className="inline-flex items-center gap-1 rounded-md border border-current/25 px-2.5 py-1 text-xs font-medium hover:bg-black/5 transition-colors cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  Restore
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close alert notifications"
                className="rounded-md p-1 hover:bg-black/5 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="max-h-96 space-y-3 overflow-y-auto p-4">
            {visibleAlerts.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-lg border border-slate-200 bg-slate-50 px-4 py-6 text-center">
                <CheckCircle2
                  className="h-6 w-6 text-emerald-700"
                  aria-hidden="true"
                />
                <p className="mt-2 text-sm font-medium text-slate-900">
                  All current alerts acknowledged
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Alerts automatically reappear if AQI crosses a higher threshold.
                </p>
              </div>
            ) : (
              visibleAlerts.map((alert) => (
                <article
                  key={alert.id}
                  className={`rounded-lg border p-3.5 ${getAlertItemTone(alert.severity)}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium opacity-80">
                        {alert.thresholdLabel}
                      </p>
                      <h4 className="mt-0.5 text-sm font-semibold">
                        {alert.title}
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDismissAlert(alert.id)}
                      aria-label={`Dismiss alert: ${alert.title}`}
                      className="rounded p-1 text-xs font-medium opacity-70 hover:bg-black/5 hover:opacity-100 transition-colors cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed opacity-90">
                    {alert.message}
                  </p>
                  <p className="mt-2 border-t border-current/15 pt-2 text-xs font-medium">
                    Action: {alert.immediateAction}
                  </p>
                </article>
              ))
            )}
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-2.5 rounded-b-xl">
            <span className="text-xs text-slate-600">
              {alertState.isHazardous
                ? 'Hazardous threshold active (AQI ≥ 251–301+)'
                : 'Calculated from live location & household risk'}
            </span>
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onJumpToProtection();
              }}
              className="text-xs font-semibold text-teal-800 hover:text-teal-900 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              View Indoor Hacks
            </button>
          </div>
        </section>
      )}
    </div>
  );
};
