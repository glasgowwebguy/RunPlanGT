import React from 'react';

/**
 * Simple Bar Chart for Training Metrics
 * Displays TRIMP, volume, or other metrics across multiple data points
 */
interface BarChartProps {
  data: Array<{
    label: string;
    value: number;
    color?: string;
    subLabel?: string;
  }>;
  height?: number;
  maxValue?: number;
  showLabels?: boolean;
  showValues?: boolean;
}

export function BarChart({
  data,
  height = 120,
  maxValue,
  showLabels = true,
  showValues = true
}: BarChartProps) {
  const max = maxValue || Math.max(...data.map(d => d.value));
  const barWidth = 100 / data.length;

  return (
    <div className="w-full">
      {/* Chart Area */}
      <div className="relative" style={{ height: `${height}px` }}>
        <div className="absolute inset-0 flex items-end gap-1 px-2">
          {data.map((item, idx) => {
            const barHeight = max > 0 ? (item.value / max) * 100 : 0;
            const color = item.color || 'bg-blue-500';

            return (
              <div
                key={idx}
                className="flex-1 flex flex-col items-center justify-end gap-1"
              >
                {showValues && (
                  <div className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                    {item.value.toFixed(0)}
                  </div>
                )}
                <div
                  className={`w-full rounded-t ${color} transition-all duration-300 relative group cursor-pointer hover:opacity-80`}
                  style={{ height: `${barHeight}%` }}
                  title={`${item.label}: ${item.value.toFixed(1)}`}
                >
                  {/* Tooltip on hover */}
                  <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                    <div className="bg-gray-900 text-white text-xs rounded px-2 py-1 whitespace-nowrap">
                      {item.label}: {item.value.toFixed(1)}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Y-axis reference lines */}
        <div className="absolute inset-0 flex flex-col justify-between pointer-events-none opacity-20">
          <div className="border-t border-gray-400 dark:border-gray-600" />
          <div className="border-t border-gray-400 dark:border-gray-600" />
          <div className="border-t border-gray-400 dark:border-gray-600" />
        </div>
      </div>

      {/* Labels */}
      {showLabels && (
        <div className="flex gap-1 mt-2 px-2">
          {data.map((item, idx) => (
            <div key={idx} className="flex-1 text-center">
              <div className="text-xs font-medium text-gray-600 dark:text-gray-400 truncate">
                {item.label}
              </div>
              {item.subLabel && (
                <div className="text-[10px] text-gray-500 dark:text-gray-500 truncate">
                  {item.subLabel}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * HR Zone Distribution Chart
 * Shows percentage distribution across heart rate zones
 */
interface HRZoneChartProps {
  zones: {
    zone1: number; // Recovery
    zone2: number; // Aerobic
    zone3: number; // Tempo
    zone4: number; // Threshold
    zone5: number; // Anaerobic
  };
  height?: number;
}

export function HRZoneChart({ zones, height = 80 }: HRZoneChartProps) {
  const zoneData = [
    { name: 'Z1', value: zones.zone1, color: 'bg-green-400', description: 'Recovery' },
    { name: 'Z2', value: zones.zone2, color: 'bg-blue-400', description: 'Aerobic' },
    { name: 'Z3', value: zones.zone3, color: 'bg-yellow-400', description: 'Tempo' },
    { name: 'Z4', value: zones.zone4, color: 'bg-orange-400', description: 'Threshold' },
    { name: 'Z5', value: zones.zone5, color: 'bg-red-400', description: 'Anaerobic' },
  ];

  return (
    <div className="w-full">
      {/* Horizontal stacked bar */}
      <div className="flex h-12 rounded-lg overflow-hidden shadow-inner">
        {zoneData.map((zone, idx) => {
          if (zone.value === 0) return null;

          return (
            <div
              key={idx}
              className={`${zone.color} flex items-center justify-center relative group cursor-pointer transition-opacity hover:opacity-80`}
              style={{ width: `${zone.value}%` }}
              title={`${zone.name} (${zone.description}): ${zone.value.toFixed(1)}%`}
            >
              {zone.value > 5 && (
                <span className="text-xs font-bold text-white drop-shadow">
                  {zone.value.toFixed(0)}%
                </span>
              )}

              {/* Tooltip */}
              <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                <div className="bg-gray-900 text-white text-xs rounded px-2 py-1 whitespace-nowrap">
                  {zone.name} - {zone.description}<br />
                  {zone.value.toFixed(1)}% of time
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex justify-between mt-2 text-[10px] text-gray-600 dark:text-gray-400">
        {zoneData.map((zone, idx) => (
          <div key={idx} className="flex items-center gap-1">
            <div className={`w-2 h-2 rounded ${zone.color}`} />
            <span>{zone.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Line Chart for Trend Visualization
 * Shows trends over time (TRIMP, volume, etc.)
 */
interface LineChartProps {
  data: Array<{
    label: string;
    value: number;
    secondaryValue?: number;
  }>;
  height?: number;
  lineColor?: string;
  secondaryLineColor?: string;
  showSecondary?: boolean;
  yAxisLabel?: string;
  secondaryYAxisLabel?: string;
}

export function LineChart({
  data,
  height = 120,
  lineColor = 'stroke-blue-500',
  secondaryLineColor = 'stroke-orange-500',
  showSecondary = false,
  yAxisLabel = '',
  secondaryYAxisLabel = ''
}: LineChartProps) {
  const maxValue = Math.max(...data.map(d => d.value));
  const maxSecondary = showSecondary
    ? Math.max(...data.map(d => d.secondaryValue || 0))
    : 0;

  const width = 100;
  const padding = 5;
  const chartWidth = width - padding * 2;
  const chartHeight = height - 20;

  // Calculate points for line path
  const points = data.map((item, idx) => {
    const x = padding + (idx / (data.length - 1)) * chartWidth;
    const y = chartHeight - (item.value / maxValue) * (chartHeight - padding) + 10;
    return { x, y, value: item.value };
  });

  const secondaryPoints = showSecondary ? data.map((item, idx) => {
    const x = padding + (idx / (data.length - 1)) * chartWidth;
    const y = chartHeight - ((item.secondaryValue || 0) / maxSecondary) * (chartHeight - padding) + 10;
    return { x, y, value: item.secondaryValue || 0 };
  }) : [];

  // Create SVG path
  const createPath = (pts: typeof points) => {
    return pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  };

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full"
        style={{ height: `${height}px` }}
      >
        {/* Grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((pct, idx) => {
          const y = chartHeight - pct * (chartHeight - padding) + 10;
          return (
            <line
              key={idx}
              x1={padding}
              y1={y}
              x2={width - padding}
              y2={y}
              className="stroke-gray-300 dark:stroke-gray-700"
              strokeWidth="0.2"
              strokeDasharray="1,1"
            />
          );
        })}

        {/* Secondary line (behind primary) */}
        {showSecondary && secondaryPoints.length > 1 && (
          <>
            <path
              d={createPath(secondaryPoints)}
              fill="none"
              className={secondaryLineColor}
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.6"
            />
            {secondaryPoints.map((p, idx) => (
              <circle
                key={`sec-${idx}`}
                cx={p.x}
                cy={p.y}
                r="1.5"
                className={`fill-current ${secondaryLineColor.replace('stroke-', 'text-')}`}
                opacity="0.6"
              />
            ))}
          </>
        )}

        {/* Primary line */}
        {points.length > 1 && (
          <>
            <path
              d={createPath(points)}
              fill="none"
              className={lineColor}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {points.map((p, idx) => (
              <circle
                key={`pri-${idx}`}
                cx={p.x}
                cy={p.y}
                r="2"
                className={`fill-current ${lineColor.replace('stroke-', 'text-')}`}
              />
            ))}
          </>
        )}
      </svg>

      {/* X-axis labels */}
      <div className="flex justify-between mt-1 px-2">
        {data.map((item, idx) => (
          <div key={idx} className="text-[10px] text-gray-600 dark:text-gray-400 text-center" style={{ width: `${100/data.length}%` }}>
            {item.label}
          </div>
        ))}
      </div>

      {/* Legend */}
      {(yAxisLabel || secondaryYAxisLabel) && (
        <div className="flex justify-center gap-4 mt-2 text-xs text-gray-600 dark:text-gray-400">
          {yAxisLabel && (
            <div className="flex items-center gap-1">
              <div className={`w-3 h-0.5 ${lineColor.replace('stroke-', 'bg-')}`} />
              <span>{yAxisLabel}</span>
            </div>
          )}
          {showSecondary && secondaryYAxisLabel && (
            <div className="flex items-center gap-1">
              <div className={`w-3 h-0.5 ${secondaryLineColor.replace('stroke-', 'bg-')}`} />
              <span>{secondaryYAxisLabel}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Pace Distribution Chart
 * Shows pace ranges and their frequency
 */
interface PaceDistributionProps {
  paces: Array<{
    range: string; // e.g., "7:00-7:30"
    count: number;
    percentage: number;
  }>;
}

export function PaceDistributionChart({ paces }: PaceDistributionProps) {
  const maxCount = Math.max(...paces.map(p => p.count));

  return (
    <div className="space-y-2">
      {paces.map((pace, idx) => (
        <div key={idx} className="flex items-center gap-2">
          <div className="text-xs font-medium text-gray-600 dark:text-gray-400 w-24">
            {pace.range}
          </div>
          <div className="flex-1 h-6 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-purple-400 to-purple-600 flex items-center justify-end pr-2 transition-all duration-300"
              style={{ width: `${(pace.count / maxCount) * 100}%` }}
            >
              {pace.percentage > 10 && (
                <span className="text-xs font-bold text-white">
                  {pace.percentage.toFixed(0)}%
                </span>
              )}
            </div>
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-500 w-12 text-right">
            {pace.count}x
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * TRIMP Comparison Chart
 * Shows before/after TRIMP values for recommendation impact
 */
interface TRIMPComparisonProps {
  original: number;
  adjusted: number;
  label: string;
}

export function TRIMPComparisonChart({ original, adjusted, label }: TRIMPComparisonProps) {
  const max = Math.max(original, adjusted);
  const originalPct = (original / max) * 100;
  const adjustedPct = (adjusted / max) * 100;
  const change = ((adjusted - original) / original) * 100;

  return (
    <div className="space-y-3">
      <div className="text-sm font-medium text-gray-700 dark:text-gray-300">
        {label}
      </div>

      {/* Original */}
      <div>
        <div className="flex justify-between text-xs text-gray-600 dark:text-gray-400 mb-1">
          <span>Original</span>
          <span className="font-semibold">{original.toFixed(0)}</span>
        </div>
        <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded-lg overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-red-400 to-red-600 flex items-center justify-end pr-3"
            style={{ width: `${originalPct}%` }}
          >
            <span className="text-xs font-bold text-white">{original.toFixed(0)}</span>
          </div>
        </div>
      </div>

      {/* Arrow indicator */}
      <div className="flex items-center justify-center">
        <div className="text-2xl">
          {change < 0 ? '↓' : change > 0 ? '↑' : '→'}
        </div>
        <div className={`ml-2 text-sm font-semibold ${
          change < 0 ? 'text-green-600 dark:text-green-400' :
          change > 0 ? 'text-orange-600 dark:text-orange-400' :
          'text-gray-600 dark:text-gray-400'
        }`}>
          {change > 0 ? '+' : ''}{change.toFixed(0)}%
        </div>
      </div>

      {/* Adjusted */}
      <div>
        <div className="flex justify-between text-xs text-gray-600 dark:text-gray-400 mb-1">
          <span>Adjusted</span>
          <span className="font-semibold">{adjusted.toFixed(0)}</span>
        </div>
        <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded-lg overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-green-400 to-green-600 flex items-center justify-end pr-3"
            style={{ width: `${adjustedPct}%` }}
          >
            <span className="text-xs font-bold text-white">{adjusted.toFixed(0)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
