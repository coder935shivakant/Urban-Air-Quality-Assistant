import React from 'react';
import { ClipboardList, Share2 } from 'lucide-react';
import type { ImpactSummary, RecommendationItem } from '../types/airQuality';
import { CleanAirIndexGauge } from './CleanAirIndexGauge';

interface ImpactSimulatorSidebarProps {
  cityName: string;
  outdoorAqi: number;
  items: RecommendationItem[];
  selectedIds: string[];
  impact: ImpactSummary;
  onToggleItem: (id: string) => void;
  onSelectAll: () => void;
  onClearAll: () => void;
  onOpenActionPlan: () => void;
  onSharePlan: () => void;
}

export const ImpactSimulatorSidebar: React.FC<ImpactSimulatorSidebarProps> = ({
  cityName,
  outdoorAqi,
  items,
  selectedIds,
  impact,
  onToggleItem,
  onSelectAll,
  onClearAll,
  onOpenActionPlan,
  onSharePlan,
}) => {
  return (
    <aside
      id="simulator"
      aria-label="Interactive Impact Simulator and Routine Checklist"
      className="lg:sticky lg:top-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-5"
    >
      <div className="border-b border-slate-200 pb-4">
        <p className="text-xs font-medium text-slate-500">
          Live Routine Simulator · {cityName}
        </p>
        <h2 className="mt-1 font-display text-lg font-semibold text-slate-900">
          Daily Exposure & Emission Impact
        </h2>
      </div>

      {/* Clean Air Index Radial Gauge */}
      <CleanAirIndexGauge impact={impact} />

      {/* Dynamic KPI Readouts */}
      <div className="space-y-4">
        <div>
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-medium text-slate-600">
              Indoor PM2.5 Exposure Drop
            </span>
            <span
              data-testid="sim-pm25-reduction"
              className="font-mono text-2xl font-bold text-teal-800 tabular-nums"
            >
              -{impact.pm25ExposureReductionPct}%
            </span>
          </div>
          <div
            className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100"
            aria-hidden="true"
          >
            <div
              className="h-full rounded-full bg-teal-700 transition-all duration-200"
              style={{ width: `${Math.min(100, impact.pm25ExposureReductionPct)}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            {impact.respiratoryProtectionLabel}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-slate-200 pt-4">
          <div>
            <p className="text-xs text-slate-500">Est. Indoor AQI</p>
            <p
              data-testid="sim-indoor-aqi"
              className="mt-0.5 font-mono text-xl font-bold text-slate-900 tabular-nums"
            >
              ~{impact.effectiveIndoorAqi}
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              vs {outdoorAqi} outdoor
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500">Community CO2 Saved</p>
            <p
              data-testid="sim-co2-saved"
              className="mt-0.5 font-mono text-xl font-bold text-emerald-800 tabular-nums"
            >
              {impact.co2SavedKgDaily} kg
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              {impact.weeklyCo2SavedKg} kg / week
            </p>
          </div>
        </div>
      </div>

      {/* Checklist Controls */}
      <div className="border-t border-slate-200 pt-4">
        <div className="flex items-center justify-between mb-2.5">
          <span
            data-testid="sim-active-count"
            className="text-xs font-semibold text-slate-800 tabular-nums"
          >
            Routine Checklist ({impact.activeCount} / {impact.totalCount})
          </span>
          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={onSelectAll}
              className="font-medium text-teal-800 hover:underline cursor-pointer"
            >
              All
            </button>
            <span className="text-slate-300" aria-hidden="true">
              /
            </span>
            <button
              type="button"
              onClick={onClearAll}
              className="font-medium text-slate-600 hover:text-slate-900 hover:underline cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>

        {items.length === 0 ? (
          <p className="py-4 text-xs text-slate-500">
            Run an analysis to populate your daily checklist.
          </p>
        ) : (
          <ul className="max-h-72 space-y-2 overflow-y-auto pr-1">
            {items.map((item) => {
              const checked = selectedIds.includes(item.id);
              return (
                <li key={item.id}>
                  <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 px-3 py-2 text-xs hover:bg-slate-50 transition-colors cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleItem(item.id)}
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded border-slate-300 accent-teal-700"
                    />
                    <span className="min-w-0 flex-1 leading-snug text-slate-800">
                      {item.title}
                    </span>
                    <span className="font-mono text-[11px] font-medium text-slate-500 tabular-nums shrink-0">
                      -{item.pm25ReductionPct}%
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}

        {impact.activeCount === 0 && items.length > 0 && (
          <p className="mt-2.5 text-xs text-amber-800">
            No actions enabled yet. Check any routine above to simulate daily protection.
          </p>
        )}
      </div>

      <div className="border-t border-slate-200 pt-4 space-y-2.5">
        <button
          type="button"
          onClick={onSharePlan}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
        >
          <Share2 className="h-4 w-4" aria-hidden="true" />
          Share Plan Card & Link
        </button>
        <button
          type="button"
          onClick={onOpenActionPlan}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
        >
          <ClipboardList className="h-4 w-4" aria-hidden="true" />
          View Text Action Plan
        </button>
      </div>
    </aside>
  );
};
