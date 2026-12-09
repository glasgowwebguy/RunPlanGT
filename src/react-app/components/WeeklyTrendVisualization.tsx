import { TrendingUp, Activity, Heart, BarChart3 } from 'lucide-react';
import { LineChart, BarChart } from './Charts/TrainingMetricsChart';
import { formatDistance } from '@/react-app/utils/unitConversion';
import { useState } from 'react';

interface WeekData {
  weekNumber: number;
  actualMiles: number;
  plannedMiles: number;
  completionRate: number;
  avgHeartRate?: number;
  avgTRIMP?: number;
  totalElevation?: number;
}

interface WeeklyTrendVisualizationProps {
  weeks: WeekData[];
  currentWeekNumber: number;
  unit?: 'miles' | 'kilometers';
}

export default function WeeklyTrendVisualization({
  weeks,
  currentWeekNumber,
  unit = 'miles'
}: WeeklyTrendVisualizationProps) {
  const [selectedMetric, setSelectedMetric] = useState<'volume' | 'trimp' | 'hr' | 'completion'>('volume');

  // Filter to only completed weeks (up to current week)
  const completedWeeks = weeks.filter(w => w.weekNumber <= currentWeekNumber && w.actualMiles > 0);

  if (completedWeeks.length < 2) {
    return (
      <div className="mb-6 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-xl p-6 border-2 border-blue-300 dark:border-blue-700">
        <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
          <TrendingUp className="w-5 h-5" />
          <p className="text-sm">
            Complete at least 2 weeks to see your training trends
          </p>
        </div>
      </div>
    );
  }

  // Get the last 8 weeks (or fewer if not enough data)
  const recentWeeks = completedWeeks.slice(-8);

  // Prepare data based on selected metric
  const getChartData = () => {
    switch (selectedMetric) {
      case 'volume':
        return recentWeeks.map(w => ({
          label: `W${w.weekNumber}`,
          value: w.actualMiles,
          secondaryValue: w.plannedMiles
        }));

      case 'trimp':
        return recentWeeks
          .filter(w => w.avgTRIMP && w.avgTRIMP > 0)
          .map(w => ({
            label: `W${w.weekNumber}`,
            value: w.avgTRIMP || 0
          }));

      case 'hr':
        return recentWeeks
          .filter(w => w.avgHeartRate && w.avgHeartRate > 0)
          .map(w => ({
            label: `W${w.weekNumber}`,
            value: w.avgHeartRate || 0
          }));

      case 'completion':
        return recentWeeks.map(w => ({
          label: `W${w.weekNumber}`,
          value: w.completionRate * 100
        }));

      default:
        return [];
    }
  };

  const chartData = getChartData();

  // Calculate trends
  const calculateTrend = () => {
    if (recentWeeks.length < 2) return null;

    const last = recentWeeks[recentWeeks.length - 1];
    const previous = recentWeeks[recentWeeks.length - 2];

    switch (selectedMetric) {
      case 'volume':
        return {
          current: last.actualMiles,
          previous: previous.actualMiles,
          change: ((last.actualMiles - previous.actualMiles) / previous.actualMiles) * 100,
          unit: unit
        };

      case 'trimp':
        if (!last.avgTRIMP || !previous.avgTRIMP) return null;
        return {
          current: last.avgTRIMP,
          previous: previous.avgTRIMP,
          change: ((last.avgTRIMP - previous.avgTRIMP) / previous.avgTRIMP) * 100,
          unit: 'TRIMP'
        };

      case 'hr':
        if (!last.avgHeartRate || !previous.avgHeartRate) return null;
        return {
          current: last.avgHeartRate,
          previous: previous.avgHeartRate,
          change: ((last.avgHeartRate - previous.avgHeartRate) / previous.avgHeartRate) * 100,
          unit: 'bpm'
        };

      case 'completion':
        return {
          current: last.completionRate * 100,
          previous: previous.completionRate * 100,
          change: ((last.completionRate - previous.completionRate) / previous.completionRate) * 100,
          unit: '%'
        };

      default:
        return null;
    }
  };

  const trend = calculateTrend();

  // Calculate averages
  const avgVolume = recentWeeks.reduce((sum, w) => sum + w.actualMiles, 0) / recentWeeks.length;
  const avgTRIMP = recentWeeks.filter(w => w.avgTRIMP).reduce((sum, w) => sum + (w.avgTRIMP || 0), 0) / recentWeeks.filter(w => w.avgTRIMP).length;
  const avgCompletion = recentWeeks.reduce((sum, w) => sum + w.completionRate, 0) / recentWeeks.length;

  // Metric selector buttons
  const metrics = [
    { key: 'volume', label: 'Volume', icon: TrendingUp, color: 'blue' },
    { key: 'trimp', label: 'TRIMP', icon: Activity, color: 'purple' },
    { key: 'hr', label: 'Heart Rate', icon: Heart, color: 'red' },
    { key: 'completion', label: 'Completion', icon: BarChart3, color: 'green' }
  ];

  return (
    <div className="mb-6 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-xl p-6 border-2 border-blue-300 dark:border-blue-700">
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <TrendingUp className="w-5 h-5 text-blue-600 dark:text-blue-400" />
        <h3 className="text-lg font-bold text-blue-800 dark:text-blue-200">
          📈 Training Trends
        </h3>
        <span className="text-xs text-gray-500 dark:text-gray-500 ml-auto">
          Last {recentWeeks.length} weeks
        </span>
      </div>

      {/* Metric Selector */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
        {metrics.map(metric => {
          const Icon = metric.icon;
          const isSelected = selectedMetric === metric.key;

          return (
            <button
              key={metric.key}
              onClick={() => setSelectedMetric(metric.key as any)}
              className={`p-3 rounded-lg text-sm font-medium transition-all ${
                isSelected
                  ? `bg-${metric.color}-500 text-white shadow-lg scale-105`
                  : 'bg-white/60 dark:bg-gray-800/60 text-gray-700 dark:text-gray-300 hover:bg-white/80 dark:hover:bg-gray-800/80'
              }`}
            >
              <div className="flex items-center justify-center gap-1">
                <Icon className="w-4 h-4" />
                <span>{metric.label}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Chart */}
      <div className="bg-white/60 dark:bg-gray-800/60 rounded-lg p-4 mb-4">
        {selectedMetric === 'volume' ? (
          <LineChart
            data={chartData}
            height={140}
            lineColor="stroke-blue-500"
            secondaryLineColor="stroke-gray-400"
            showSecondary={true}
            yAxisLabel="Actual"
            secondaryYAxisLabel="Planned"
          />
        ) : (
          <LineChart
            data={chartData}
            height={140}
            lineColor={
              selectedMetric === 'trimp' ? 'stroke-purple-500' :
              selectedMetric === 'hr' ? 'stroke-red-500' :
              'stroke-green-500'
            }
          />
        )}
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
        {/* Average */}
        <div className="bg-white/60 dark:bg-gray-800/60 rounded-lg p-3">
          <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">Average</div>
          <div className="text-lg font-bold text-gray-900 dark:text-white">
            {selectedMetric === 'volume' && formatDistance(avgVolume, unit)}
            {selectedMetric === 'trimp' && avgTRIMP.toFixed(0)}
            {selectedMetric === 'hr' && (recentWeeks.some(w => w.avgHeartRate)
              ? `${Math.round(recentWeeks.filter(w => w.avgHeartRate).reduce((s, w) => s + (w.avgHeartRate || 0), 0) / recentWeeks.filter(w => w.avgHeartRate).length)} bpm`
              : 'N/A')}
            {selectedMetric === 'completion' && `${(avgCompletion * 100).toFixed(0)}%`}
          </div>
        </div>

        {/* Current Week */}
        {trend && (
          <>
            <div className="bg-white/60 dark:bg-gray-800/60 rounded-lg p-3">
              <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">This Week</div>
              <div className="text-lg font-bold text-gray-900 dark:text-white">
                {selectedMetric === 'volume' && formatDistance(trend.current, unit)}
                {selectedMetric === 'trimp' && trend.current.toFixed(0)}
                {selectedMetric === 'hr' && `${Math.round(trend.current)} bpm`}
                {selectedMetric === 'completion' && `${trend.current.toFixed(0)}%`}
              </div>
            </div>

            {/* Trend */}
            <div className="bg-white/60 dark:bg-gray-800/60 rounded-lg p-3">
              <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">vs Last Week</div>
              <div className={`text-lg font-bold ${
                trend.change > 5 ? 'text-orange-600 dark:text-orange-400' :
                trend.change < -5 ? 'text-blue-600 dark:text-blue-400' :
                'text-gray-900 dark:text-white'
              }`}>
                {trend.change > 0 ? '+' : ''}{trend.change.toFixed(0)}%
                <span className="text-xs ml-1">
                  {trend.change > 0 ? '↑' : trend.change < 0 ? '↓' : '→'}
                </span>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Insights */}
      <div className="bg-blue-50 dark:bg-blue-900/30 rounded-lg p-3 border border-blue-200 dark:border-blue-800">
        <p className="text-sm text-blue-800 dark:text-blue-200">
          {selectedMetric === 'volume' && (
            <>
              <strong>Volume Insight:</strong> {
                trend && trend.change > 15
                  ? '⚠️ Sharp increase in volume. Monitor for fatigue and consider a recovery week.'
                  : trend && trend.change > 10
                  ? '⚡ Good progressive overload. Ensure adequate recovery between hard sessions.'
                  : trend && trend.change < -15
                  ? '💡 Volume decreased significantly. Good for recovery, but ensure consistency.'
                  : '✓ Steady volume progression. Maintain this consistency for best results.'
              }
            </>
          )}
          {selectedMetric === 'trimp' && (
            <>
              <strong>Training Load Insight:</strong> {
                avgTRIMP > 100
                  ? '⚡ High training load. Excellent for building fitness, but watch for overtraining.'
                  : avgTRIMP > 60
                  ? '✓ Moderate training load. Good balance of stress and recovery.'
                  : '💡 Light training load. Consider adding intensity or duration if feeling recovered.'
              }
            </>
          )}
          {selectedMetric === 'hr' && (
            <>
              <strong>Heart Rate Insight:</strong> {
                trend && trend.change > 5
                  ? '⚠️ Elevated heart rate may indicate fatigue. Prioritize easy runs and recovery.'
                  : trend && trend.change < -5
                  ? '✓ Decreasing heart rate shows improving fitness. Great progress!'
                  : '✓ Stable heart rate indicates good training balance.'
              }
            </>
          )}
          {selectedMetric === 'completion' && (
            <>
              <strong>Completion Insight:</strong> {
                avgCompletion >= 0.9
                  ? "🎉 Excellent consistency! You're hitting almost all your planned workouts."
                  : avgCompletion >= 0.75
                  ? "✓ Good consistency. Try to hit 90%+ for optimal progress."
                  : "💡 Completion could be improved. Review your schedule and adjust if needed."
              }
            </>
          )}
        </p>
      </div>
    </div>
  );
}
