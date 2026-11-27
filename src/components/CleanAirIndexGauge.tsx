import React, { useMemo } from 'react';
import {
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
} from 'recharts';
import type { ImpactSummary } from '../types/airQuality';
import { calculateCleanAirIndex } from '../utils/cleanAirIndex';

interface CleanAirIndexGaugeProps {
  impact: ImpactSummary;
}

export const CleanAirIndexGauge: React.FC<CleanAirIndexGaugeProps> = ({
  impact,
}) => {
  const index = useMemo(() => calculateCleanAirIndex(impact), [impact]);

  const chartData = useMemo(
    () => [
      {
        name: 'Clean Air Index',
        score: index.score,
        fill: index.accentColor,
      },
    ],
    [index.score, index.accentColor],
  );

  return (
    <div
      data-testid="clean-air-index-gauge"
      aria-label={`Clean Air Index ${index.score} out of 100 (${index.tierLabel})`}
      className="border-b border-slate-200 pb-4"
    >
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-slate-800">Clean Air Index</span>
        <span
          data-testid="clean-air-index-tier"
          className={`font-semibold ${index.textColorClass}`}
        >
          {index.tierLabel}
        </span>
      </div>

      <div className="relative mx-auto mt-1 h-40 w-full max-w-[248px]">
        <ResponsiveContainer width="100%" height={160}>
          <RadialBarChart
            cx="50%"
            cy="55%"
            innerRadius="76%"
            outerRadius="98%"
            barSize={12}
            data={chartData}
            startAngle={205}
            endAngle={-25}
          >
            <PolarAngleAxis
              type="number"
              domain={[0, 100]}
              angleAxisId={0}
              tick={false}
            />
            <RadialBar
              background={{ fill: '#E2E8F0' }}
              dataKey="score"
              cornerRadius={8}
              animationDuration={180}
            />
          </RadialBarChart>
        </ResponsiveContainer>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pt-2">
          <div className="flex items-baseline gap-1">
            <span
              data-testid="clean-air-index-score"
              className="font-mono text-3xl font-bold tracking-tight text-slate-900 tabular-nums"
            >
              {index.score}
            </span>
            <span className="font-mono text-xs font-medium text-slate-500 tabular-nums">
              / 100
            </span>
          </div>
          <span className="mt-0.5 text-[11px] font-medium text-slate-500 tabular-nums">
            {impact.activeCount}/{impact.totalCount} active
          </span>
        </div>
      </div>

      <div className="mt-1 grid grid-cols-3 gap-2 pt-1 text-center text-[11px] text-slate-600">
        <div>
          <p className="text-slate-500">Exposure</p>
          <p className="font-mono font-semibold text-slate-900 tabular-nums">
            {index.exposureComponent}/55
          </p>
        </div>
        <div>
          <p className="text-slate-500">Habits</p>
          <p className="font-mono font-semibold text-slate-900 tabular-nums">
            {index.coverageComponent}/25
          </p>
        </div>
        <div>
          <p className="text-slate-500">Emissions</p>
          <p className="font-mono font-semibold text-slate-900 tabular-nums">
            {index.sustainabilityComponent}/20
          </p>
        </div>
      </div>
    </div>
  );
};
