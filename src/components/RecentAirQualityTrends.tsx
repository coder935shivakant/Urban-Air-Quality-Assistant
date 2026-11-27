import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChevronDown, ChevronUp, TrendingUp } from 'lucide-react';
import type { SmogSeverity } from '../types/airQuality';
import {
  buildSevenDayAqiTrend,
  type DailyAqiTrendPoint,
} from '../utils/airQualityTrends';

interface RecentAirQualityTrendsProps {
  cityName: string;
  currentAqi: number;
  severity: SmogSeverity;
}

function getChartStrokeColor(severity: SmogSeverity): string {
  switch (severity) {
    case 'Hazardous':
      return '#881337';
    case 'Severe':
      return '#B91C1C';
    case 'Poor':
      return '#B45309';
    case 'Moderate':
    default:
      return '#0F766E';
  }
}

interface TrendTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: DailyAqiTrendPoint }>;
}

const TrendTooltip: React.FC<TrendTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-md text-xs">
      <p className="font-semibold text-slate-900">
        {point.dayLabel} · {point.dateIso}
      </p>
      <p className="mt-1 font-mono font-semibold text-slate-900 tabular-nums">
        AQI {point.aqi} ({point.severity})
      </p>
      <p className="font-mono text-slate-600 tabular-nums">
        Est. PM2.5 ~{point.pm25} µg/m³
      </p>
      <p className="mt-1 text-slate-500">{point.patternNote}</p>
    </div>
  );
};

export const RecentAirQualityTrends: React.FC<RecentAirQualityTrendsProps> = ({
  cityName,
  currentAqi,
  severity,
}) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(true);

  const trend = useMemo(
    () => buildSevenDayAqiTrend(cityName, currentAqi),
    [cityName, currentAqi],
  );

  const strokeColor = getChartStrokeColor(severity);
  const gradientId = `aqi-trend-fill-${severity.toLowerCase()}`;

  return (
    <div
      data-testid="recent-air-quality-trends"
      className="flex h-full flex-col rounded-xl border border-slate-200 bg-slate-50/60 p-4"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-1.5">
            <TrendingUp className="h-4 w-4 text-teal-700" aria-hidden="true" />
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Recent Air Quality Trends
            </h2>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <span>7-day simulated smog pattern · {trend.cityName}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              7-day avg: {trend.sevenDayAvg}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              Peak: {trend.peakDay.aqi} ({trend.peakDay.dayLabel})
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{trend.trendDirectionLabel}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          aria-expanded={isExpanded}
          aria-controls="trends-chart-container"
          className="inline-flex items-center gap-1 self-start rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer sm:self-center"
        >
          {isExpanded ? (
            <>
              Hide Trend
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            </>
          ) : (
            <>
              Show Trend
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            </>
          )}
        </button>
      </div>

      {isExpanded && (
        <div
          id="trends-chart-container"
          className="mt-3 h-40 w-full"
          aria-label={`7-day simulated AQI trend chart for ${trend.cityName}`}
        >
          <ResponsiveContainer width="100%" height={156}>
            <AreaChart
              data={trend.points}
              margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
            >
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={strokeColor} stopOpacity={0.22} />
                  <stop offset="95%" stopColor={strokeColor} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis
                dataKey="dayLabel"
                tick={{ fontSize: 11, fill: '#475569' }}
                axisLine={{ stroke: '#CBD5E1' }}
                tickLine={false}
              />
              <YAxis
                domain={[0, 500]}
                ticks={[0, 100, 200, 300, 400, 500]}
                tick={{ fontSize: 11, fill: '#64748B' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<TrendTooltip />} />
              <ReferenceLine
                y={251}
                stroke="#B91C1C"
                strokeDasharray="4 4"
                strokeOpacity={0.5}
              />
              <Area
                type="monotone"
                dataKey="aqi"
                stroke={strokeColor}
                strokeWidth={2.2}
                fillOpacity={1}
                fill={`url(#${gradientId})`}
                animationDuration={180}
                activeDot={{ r: 5, strokeWidth: 2, stroke: '#FFFFFF' }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};
