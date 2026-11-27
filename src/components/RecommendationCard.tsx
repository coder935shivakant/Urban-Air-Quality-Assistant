import React from 'react';
import { Check, Info } from 'lucide-react';
import type { RecommendationItem } from '../types/airQuality';

interface RecommendationCardProps {
  item: RecommendationItem;
  isSelected: boolean;
  onToggle: (id: string) => void;
}

const CATEGORY_LABELS: Record<RecommendationItem['category'], string> = {
  routines: 'Low-Emission Routine',
  iaq_hacks: 'Indoor Air Hack',
  sustainable: 'Sustainable Alternative',
};

export const RecommendationCard: React.FC<RecommendationCardProps> = ({
  item,
  isSelected,
  onToggle,
}) => {
  return (
    <article
      className={`rounded-xl border p-5 transition-colors ${
        isSelected
          ? 'border-teal-700/40 bg-white'
          : 'border-slate-200 bg-white/80'
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-medium text-slate-700">
              {CATEGORY_LABELS[item.category]}
            </span>
            <span aria-hidden="true">·</span>
            <span>{item.timeframe}</span>
            {item.priorityForVulnerable && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-teal-800">
                  High priority for sensitive groups
                </span>
              </>
            )}
          </div>

          <h3 className="mt-1.5 font-display text-base font-semibold text-slate-900 leading-snug">
            {item.title}
          </h3>
        </div>

        <button
          type="button"
          onClick={() => onToggle(item.id)}
          aria-pressed={isSelected}
          aria-label={
            isSelected
              ? `Remove "${item.title}" from daily plan`
              : `Include "${item.title}" in daily plan`
          }
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
            isSelected
              ? 'border-teal-700 bg-teal-700 text-white hover:bg-teal-800'
              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          {isSelected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
          {isSelected ? 'In Daily Plan' : 'Add to Plan'}
        </button>
      </div>

      <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
        {item.summary}
      </p>

      {item.mythNote && (
        <div className="mt-3 flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
          <Info
            className="mt-0.5 h-4 w-4 shrink-0 text-slate-500"
            aria-hidden="true"
          />
          <p>{item.mythNote}</p>
        </div>
      )}

      {/* Why This Works & Direct Impact Breakdown */}
      <div className="mt-4 border-t border-slate-200 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h4 className="text-xs font-semibold text-slate-900">
            Why This Works & Direct Impact
          </h4>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>Effort: {item.effort}</span>
            <span aria-hidden="true">·</span>
            <span>Cost: {item.cost}</span>
          </div>
        </div>

        <p className="text-xs leading-relaxed text-slate-600 mb-3.5">
          {item.whyItWorks}
        </p>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 border-t border-slate-100 pt-3">
          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-800">
                Personal & Indoor Exposure
              </span>
              <span className="font-mono font-semibold text-teal-800 tabular-nums">
                -{item.pm25ReductionPct}% PM2.5
              </span>
            </div>
            <div
              className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100"
              aria-hidden="true"
            >
              <div
                className="h-full rounded-full bg-teal-700 transition-all duration-200"
                style={{
                  width: `${Math.min(100, Math.round((item.pm25ReductionPct / 45) * 100))}%`,
                }}
              />
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              {item.personalExposureImpact}
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-800">
                Community & Emissions
              </span>
              <span className="font-mono font-semibold text-emerald-800 tabular-nums">
                {item.co2SavedKgPerDay.toFixed(1)} kg CO2/day · {item.noxReductionLevel} NOx
              </span>
            </div>
            <div
              className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100"
              aria-hidden="true"
            >
              <div
                className="h-full rounded-full bg-emerald-600 transition-all duration-200"
                style={{
                  width: `${Math.min(100, Math.round((item.co2SavedKgPerDay / 3) * 100))}%`,
                }}
              />
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              {item.communityEmissionImpact}
            </p>
          </div>
        </div>
      </div>
    </article>
  );
};
