import React from 'react';
import { ArrowRight, Share2 } from 'lucide-react';
import type { SharedPlanPayload } from '../utils/sharePlan';

interface SharedPlanBannerProps {
  sharedPlan: SharedPlanPayload;
  onCustomizePlan: () => void;
}

export const SharedPlanBanner: React.FC<SharedPlanBannerProps> = ({
  sharedPlan,
  onCustomizePlan,
}) => {
  return (
    <section
      aria-label="Shared Family Clean Air Plan"
      data-testid="shared-plan-banner"
      className="mb-6 rounded-2xl border border-teal-700/30 bg-white p-6"
    >
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5 font-semibold text-teal-800">
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              Shared Family Clean Air Plan
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{sharedPlan.planCode}</span>
            <span aria-hidden="true">·</span>
            <span>{sharedPlan.createdAt}</span>
          </div>
          <h2 className="mt-1 font-display text-xl font-bold text-slate-900">
            {sharedPlan.city} · AQI{' '}
            <span className="font-mono tabular-nums">{sharedPlan.aqi}</span> ({sharedPlan.severity})
          </h2>
        </div>

        <button
          type="button"
          onClick={onCustomizePlan}
          className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Customize for Your Home
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="text-xs text-slate-500">Indoor PM2.5 Reduction</p>
          <p className="mt-0.5 font-mono text-2xl font-bold text-teal-800 tabular-nums">
            -{sharedPlan.pm25DropPct}%
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="text-xs text-slate-500">Estimated Indoor AQI</p>
          <p className="mt-0.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            ~{sharedPlan.indoorAqi}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="text-xs text-slate-500">Community CO2 Saved</p>
          <p className="mt-0.5 font-mono text-2xl font-bold text-emerald-800 tabular-nums">
            {sharedPlan.co2SavedKg} kg/day
          </p>
        </div>
      </div>

      {sharedPlan.actions.length > 0 && (
        <div className="mt-4">
          <p className="text-xs font-semibold text-slate-700 mb-2">
            Included Daily Habits ({sharedPlan.actions.length})
          </p>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {sharedPlan.actions.map((action, idx) => (
              <li
                key={`${action.title}-${idx}`}
                className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2 text-xs"
              >
                <span className="text-slate-800 leading-snug">{action.title}</span>
                <span className="font-mono text-teal-800 tabular-nums whitespace-nowrap shrink-0">
                  -{action.pm25Pct}%
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
};
