import React from 'react';
import { TrendingUp, TrendingDown, Activity, Calendar, Target, AlertCircle, CheckCircle } from 'lucide-react';
import type { RunnerBaseline } from '@/react-app/utils/historicalBaseline';
import { formatPace } from '@/react-app/utils/historicalBaseline';

interface BaselineComparisonCardProps {
  baseline: RunnerBaseline | null;
  comparison: {
    volumeDeviation: number;
    frequencyDeviation: number;
    recommendation: string;
    riskLevel: 'low' | 'moderate' | 'high';
  } | null;
  currentWeekMiles: number;
  currentWeekRuns: number;
  isLoading?: boolean;
  className?: string;
}

export default function BaselineComparisonCard({
  baseline,
  comparison,
  currentWeekMiles,
  currentWeekRuns,
  isLoading = false,
  className = ''
}: BaselineComparisonCardProps) {

  if (isLoading) {
    return (
      <div className={`bg-white dark:bg-gray-800 rounded-lg p-6 shadow-md border border-gray-200 dark:border-gray-700 animate-pulse ${className}`}>
        <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-1/3 mb-4"></div>
        <div className="space-y-3">
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded"></div>
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-5/6"></div>
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-4/6"></div>
        </div>
      </div>
    );
  }

  if (!baseline) {
    return (
      <div className={`bg-white dark:bg-gray-800 rounded-lg p-6 shadow-md border border-gray-200 dark:border-gray-700 ${className}`}>
        <div className="flex items-center gap-3 mb-4">
          <Activity className="w-5 h-5 text-gray-400" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Performance Baseline
          </h3>
        </div>
        <div className="text-center py-8">
          <Target className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
            No baseline data available yet
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-500">
            Complete a few weeks of training to establish your personal baseline
          </p>
        </div>
      </div>
    );
  }

  const getDeviationIcon = (deviation: number) => {
    if (deviation > 5) return <TrendingUp className="w-4 h-4 text-orange-500" />;
    if (deviation < -5) return <TrendingDown className="w-4 h-4 text-blue-500" />;
    return <Activity className="w-4 h-4 text-green-500" />;
  };

  const getDeviationColor = (deviation: number) => {
    const absDeviation = Math.abs(deviation);
    if (absDeviation <= 15) return 'text-green-600 dark:text-green-400';
    if (absDeviation <= 30) return 'text-yellow-600 dark:text-yellow-400';
    return 'text-red-600 dark:text-red-400';
  };

  const getRiskBadgeColor = (riskLevel: string) => {
    switch (riskLevel) {
      case 'low': return 'bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-700';
      case 'moderate': return 'bg-yellow-100 text-yellow-700 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-300 dark:border-yellow-700';
      case 'high': return 'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-700';
      default: return 'bg-gray-100 text-gray-700 border-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700';
    }
  };

  const getFitnessLevelColor = (level: string) => {
    switch (level) {
      case 'elite': return 'text-purple-600 dark:text-purple-400';
      case 'advanced': return 'text-blue-600 dark:text-blue-400';
      case 'intermediate': return 'text-green-600 dark:text-green-400';
      case 'beginner': return 'text-yellow-600 dark:text-yellow-400';
      default: return 'text-gray-600 dark:text-gray-400';
    }
  };

  const weeksSince = Math.round(
    (new Date().getTime() - new Date(baseline.calculatedAt).getTime()) / (1000 * 60 * 60 * 24 * 7)
  );

  return (
    <div className={`bg-white dark:bg-gray-800 rounded-lg p-6 shadow-md border border-gray-200 dark:border-gray-700 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Target className="w-5 h-5 text-blue-500" />
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Performance vs Baseline
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Based on {baseline.weeksAnalyzed} weeks • Updated {weeksSince === 0 ? 'today' : `${weeksSince}w ago`}
            </p>
          </div>
        </div>
        <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium capitalize border ${getFitnessLevelColor(baseline.fitnessLevel)}`}>
          {baseline.fitnessLevel}
        </div>
      </div>

      {/* Baseline Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
        <div className="text-center">
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Avg Weekly</p>
          <p className="text-lg font-bold text-gray-900 dark:text-white">
            {baseline.avgWeeklyMiles.toFixed(1)} mi
          </p>
        </div>
        <div className="text-center">
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Long Run</p>
          <p className="text-lg font-bold text-gray-900 dark:text-white">
            {baseline.avgLongRunDistance.toFixed(1)} mi
          </p>
        </div>
        <div className="text-center">
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Avg Pace</p>
          <p className="text-lg font-bold text-gray-900 dark:text-white">
            {formatPace(baseline.avgPacePerMile)}
          </p>
        </div>
        <div className="text-center">
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Consistency</p>
          <p className="text-lg font-bold text-gray-900 dark:text-white">
            {baseline.consistencyScore}%
          </p>
        </div>
      </div>

      {/* Current Week Comparison */}
      {comparison && (
        <div className="space-y-3 mb-6">
          <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            This Week vs Baseline
          </h4>

          {/* Volume Comparison */}
          <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900 rounded-lg">
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600 dark:text-gray-400">Volume</span>
              <span className="text-sm font-medium text-gray-900 dark:text-white">
                {currentWeekMiles.toFixed(1)} mi
              </span>
            </div>
            <div className="flex items-center gap-2">
              {getDeviationIcon(comparison.volumeDeviation)}
              <span className={`text-sm font-bold ${getDeviationColor(comparison.volumeDeviation)}`}>
                {comparison.volumeDeviation > 0 ? '+' : ''}{comparison.volumeDeviation.toFixed(0)}%
              </span>
            </div>
          </div>

          {/* Frequency Comparison */}
          <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900 rounded-lg">
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600 dark:text-gray-400">Frequency</span>
              <span className="text-sm font-medium text-gray-900 dark:text-white">
                {currentWeekRuns} runs
              </span>
            </div>
            <div className="flex items-center gap-2">
              {getDeviationIcon(comparison.frequencyDeviation)}
              <span className={`text-sm font-bold ${getDeviationColor(comparison.frequencyDeviation)}`}>
                {comparison.frequencyDeviation > 0 ? '+' : ''}{comparison.frequencyDeviation.toFixed(0)}%
              </span>
            </div>
          </div>

          {/* Risk Level Badge */}
          <div className={`flex items-center gap-2 p-3 rounded-lg border ${getRiskBadgeColor(comparison.riskLevel)}`}>
            {comparison.riskLevel === 'low' ? (
              <CheckCircle className="w-5 h-5" />
            ) : (
              <AlertCircle className="w-5 h-5" />
            )}
            <div className="flex-1">
              <p className="text-sm font-medium capitalize">
                {comparison.riskLevel} Risk Level
              </p>
              <p className="text-xs mt-1 opacity-90">
                {comparison.recommendation}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Pace Ranges */}
      <div className="mb-6">
        <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
          Your Typical Paces
        </h4>
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-green-50 dark:bg-green-900/20 rounded p-3 text-center border border-green-200 dark:border-green-800">
            <p className="text-xs text-green-600 dark:text-green-400 mb-1">Easy</p>
            <p className="text-sm font-bold text-green-900 dark:text-green-100">
              {formatPace(baseline.avgEasyPace)}
            </p>
          </div>
          <div className="bg-blue-50 dark:bg-blue-900/20 rounded p-3 text-center border border-blue-200 dark:border-blue-800">
            <p className="text-xs text-blue-600 dark:text-blue-400 mb-1">Average</p>
            <p className="text-sm font-bold text-blue-900 dark:text-blue-100">
              {formatPace(baseline.avgPacePerMile)}
            </p>
          </div>
          <div className="bg-orange-50 dark:bg-orange-900/20 rounded p-3 text-center border border-orange-200 dark:border-orange-800">
            <p className="text-xs text-orange-600 dark:text-orange-400 mb-1">Tempo</p>
            <p className="text-sm font-bold text-orange-900 dark:text-orange-100">
              {formatPace(baseline.avgTempoPace)}
            </p>
          </div>
        </div>
      </div>

      {/* Training Patterns */}
      {baseline.preferredRunDays && baseline.preferredRunDays.length > 0 && (
        <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
          <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
            Your Typical Training Days
          </h4>
          <div className="flex gap-2 justify-center">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, index) => {
              const isPreferred = baseline.preferredRunDays.includes(index);
              return (
                <div
                  key={index}
                  className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-medium transition-all ${
                    isPreferred
                      ? 'bg-blue-500 text-white shadow-md scale-110'
                      : 'bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500'
                  }`}
                  title={isPreferred ? `You typically run on ${day}` : ''}
                >
                  {day.charAt(0)}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Additional Stats */}
      {baseline.avgMaxHR && (
        <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-500 dark:text-gray-400">Max HR:</span>
              <span className="ml-2 font-medium text-gray-900 dark:text-white">
                {Math.round(baseline.avgMaxHR)} bpm
              </span>
            </div>
            {baseline.estimatedRestingHR && (
              <div>
                <span className="text-gray-500 dark:text-gray-400">Resting HR:</span>
                <span className="ml-2 font-medium text-gray-900 dark:text-white">
                  ~{Math.round(baseline.estimatedRestingHR)} bpm
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Info Footer */}
      <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
        <p className="text-xs text-gray-500 dark:text-gray-400">
          💡 Your baseline is calculated from {baseline.weeksAnalyzed} weeks of training history.
          Deviations within ±15% are normal. Baseline updates every 2 weeks.
        </p>
      </div>
    </div>
  );
}
