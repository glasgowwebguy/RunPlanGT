import { CheckCircle, TrendingDown, Calendar, Activity, Heart, BarChart3, TrendingUp } from "lucide-react";
import { CoachRecommendation } from "@/shared/recommendationTypes";
import { formatDistance } from "@/react-app/utils/unitConversion";
import { useUnits } from "@/react-app/hooks/useUnits";
import { TRIMPComparisonChart, BarChart, LineChart } from "./Charts/TrainingMetricsChart";
import { useState } from "react";

interface EnhancedRecommendationSummaryProps {
  recommendation: CoachRecommendation;
  currentWeekNumber: number;
  previousWeekData?: {
    actualMiles: number;
    plannedMiles: number;
    avgTRIMP?: number;
  };
}

export default function EnhancedRecommendationSummary({
  recommendation,
  currentWeekNumber,
  previousWeekData,
}: EnhancedRecommendationSummaryProps) {
  const { unit } = useUnits();
  const [showDetails, setShowDetails] = useState(true);

  // Get performance data from the correct location
  const performance = recommendation?.analysis?.currentWeek;
  const recData = recommendation?.recommendation;

  if (!recommendation || !performance || !recData) {
    return null;
  }

  const { nextWeekAdjustment } = recData;

  if (!nextWeekAdjustment || !nextWeekAdjustment.adjustedWorkouts) {
    console.error("EnhancedRecommendationSummary: Invalid next week adjustment data", recData);
    return null;
  }

  // Calculate volume change
  const volumeReduction = nextWeekAdjustment.originalMiles - nextWeekAdjustment.adjustedMiles;
  const volumeReductionPercent = (volumeReduction / nextWeekAdjustment.originalMiles) * 100;

  // Estimate TRIMP impact (assuming proportional reduction)
  const estimatedOriginalTRIMP = performance.avgTRIMP ? performance.avgTRIMP * nextWeekAdjustment.originalMiles / (performance.actualMiles || 1) : 0;
  const estimatedAdjustedTRIMP = estimatedOriginalTRIMP * (1 - Math.abs(nextWeekAdjustment.reductionPercent) / 100);

  // Prepare workout comparison data
  const workoutComparisons = nextWeekAdjustment.adjustedWorkouts.map(w => ({
    label: w.dayOfWeek.substring(0, 3),
    value: w.originalDistance,
    secondaryValue: w.adjustedDistance,
    subLabel: w.workoutType.substring(0, 8)
  }));

  // Calculate intensity metrics
  const intensityData = performance.intensityCompliance;
  const hasIntensityWarning = intensityData && intensityData.percentRunningTooHard > 40;

  return (
    <div
      id="recommendation-summary"
      className="mb-6 bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-900/20 dark:to-blue-900/20 rounded-xl p-6 border-2 border-green-300 dark:border-green-700 shadow-lg"
    >
      {/* Header */}
      <div className="flex items-start gap-3 mb-4">
        <CheckCircle className="w-6 h-6 text-green-600 dark:text-green-400 flex-shrink-0 mt-1" />
        <div className="flex-1">
          <h3 className="text-xl font-bold text-green-800 dark:text-green-200 mb-1">
            ✅ Adaptive Training Applied
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Your plan has been intelligently adjusted based on your recent performance
          </p>
        </div>
        <button
          onClick={() => setShowDetails(!setShowDetails)}
          className="text-xs text-green-600 dark:text-green-400 hover:underline flex items-center gap-1"
        >
          {showDetails ? 'Hide' : 'Show'} Details
          {showDetails ? <TrendingDown className="w-3 h-3" /> : <TrendingUp className="w-3 h-3" />}
        </button>
      </div>

      {/* Week Performance Summary */}
      <div className="mb-4 p-4 bg-white/60 dark:bg-gray-800/60 rounded-lg">
        <div className="flex items-center gap-2 mb-3">
          <Calendar className="w-4 h-4 text-gray-600 dark:text-gray-400" />
          <span className="font-semibold text-gray-800 dark:text-gray-200">
            Week {currentWeekNumber} Performance Snapshot
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm mb-3">
          <div className="bg-gray-50 dark:bg-gray-700/50 rounded p-2">
            <div className="text-gray-600 dark:text-gray-400 text-xs">Completion</div>
            <div className="font-bold text-gray-900 dark:text-gray-100 text-lg">
              {Math.round((performance.completionRate || (performance.completedWorkouts / performance.plannedWorkouts)) * 100)}%
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-500">
              {performance.completedWorkouts || 0}/{performance.plannedWorkouts || 0} workouts
            </div>
          </div>

          <div className="bg-gray-50 dark:bg-gray-700/50 rounded p-2">
            <div className="text-gray-600 dark:text-gray-400 text-xs">Distance</div>
            <div className="font-bold text-gray-900 dark:text-gray-100 text-lg">
              {formatDistance(performance.actualMiles || 0, unit)}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-500">
              of {formatDistance(performance.plannedMiles || 0, unit)}
            </div>
          </div>

          <div className="bg-gray-50 dark:bg-gray-700/50 rounded p-2">
            <div className="text-gray-600 dark:text-gray-400 text-xs">Avg HR</div>
            <div className="font-bold text-gray-900 dark:text-gray-100 text-lg">
              {performance.avgHeartRate > 0 ? `${performance.avgHeartRate}` : 'N/A'}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-500">
              {performance.avgHeartRate > 0 ? 'bpm' : 'no data'}
            </div>
          </div>

          <div className="bg-gray-50 dark:bg-gray-700/50 rounded p-2">
            <div className="text-gray-600 dark:text-gray-400 text-xs">TRIMP</div>
            <div className="font-bold text-gray-900 dark:text-gray-100 text-lg">
              {performance.avgTRIMP ? performance.avgTRIMP.toFixed(0) : 'N/A'}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-500">
              {performance.avgTRIMP ? 'avg load' : 'no data'}
            </div>
          </div>
        </div>

        {/* Intensity Warning */}
        {hasIntensityWarning && (
          <div className="mt-3 p-3 bg-orange-50 dark:bg-orange-900/30 rounded border border-orange-200 dark:border-orange-800">
            <div className="flex items-start gap-2">
              <Heart className="w-4 h-4 text-orange-600 dark:text-orange-400 flex-shrink-0 mt-0.5" />
              <div className="text-xs text-orange-800 dark:text-orange-200">
                <strong>Intensity Alert:</strong> {intensityData?.percentRunningTooHard.toFixed(0)}% of your runs were at high intensity.
                This adjustment reduces volume to prevent overtraining.
              </div>
            </div>
          </div>
        )}
      </div>

      {showDetails && (
        <>
          {/* Workout-by-Workout Comparison */}
          <div className="mb-4 p-4 bg-white/60 dark:bg-gray-800/60 rounded-lg">
            <div className="flex items-center gap-2 mb-3">
              <BarChart3 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span className="font-semibold text-gray-800 dark:text-gray-200">
                Week {currentWeekNumber + 1} - Workout Adjustments
              </span>
            </div>

            {/* Dual-line chart showing original vs adjusted */}
            <div className="mb-4">
              <LineChart
                data={workoutComparisons}
                height={120}
                lineColor="stroke-gray-400"
                secondaryLineColor="stroke-blue-500"
                showSecondary={true}
                yAxisLabel="Original"
                secondaryYAxisLabel="Adjusted"
              />
            </div>

            {/* Detailed workout list */}
            <div className="space-y-2">
              {nextWeekAdjustment.adjustedWorkouts.map((workout, index) => {
                const reduction = workout.originalDistance - workout.adjustedDistance;
                const reductionPct = (reduction / workout.originalDistance) * 100;

                return (
                  <div
                    key={index}
                    className="flex items-center justify-between text-sm py-2 px-3 bg-gray-50 dark:bg-gray-700/40 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700/60 transition-colors"
                  >
                    <div className="flex items-center gap-3 flex-1">
                      <span className="font-medium text-gray-700 dark:text-gray-300 min-w-[70px]">
                        {workout.dayOfWeek}
                      </span>
                      <span className="text-gray-600 dark:text-gray-400 text-xs flex-1">
                        {workout.workoutType}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      {/* HR Zone Badge */}
                      <span className="px-2 py-0.5 bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 rounded text-xs font-medium">
                        {workout.suggestedHeartRateZone}
                      </span>

                      {/* Distance comparison */}
                      <div className="flex items-center gap-2 min-w-[140px] justify-end">
                        <span className="text-xs text-gray-500 dark:text-gray-500 line-through">
                          {formatDistance(workout.originalDistance, unit)}
                        </span>
                        <span className="text-xs text-gray-400 dark:text-gray-600">→</span>
                        <span className="text-blue-600 dark:text-blue-400 font-bold">
                          {formatDistance(workout.adjustedDistance, unit)}
                        </span>
                        {reduction > 0 && (
                          <span className="text-[10px] text-orange-600 dark:text-orange-400 font-semibold">
                            (-{reductionPct.toFixed(0)}%)
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Total volume change summary */}
            <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">Total Weekly Volume:</span>
                <div className="flex items-center gap-3">
                  <span className="text-gray-500 dark:text-gray-500 line-through">
                    {formatDistance(nextWeekAdjustment.originalMiles, unit)}
                  </span>
                  <span className="text-gray-400 dark:text-gray-600">→</span>
                  <span className="text-blue-600 dark:text-blue-400 font-bold text-lg">
                    {formatDistance(nextWeekAdjustment.adjustedMiles, unit)}
                  </span>
                  <span className="px-2 py-1 bg-orange-100 dark:bg-orange-900/40 text-orange-700 dark:text-orange-300 rounded-full text-xs font-semibold">
                    {nextWeekAdjustment.reductionPercent}% reduction
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* TRIMP Comparison */}
          {estimatedOriginalTRIMP > 0 && (
            <div className="mb-4 p-4 bg-white/60 dark:bg-gray-800/60 rounded-lg">
              <TRIMPComparisonChart
                original={estimatedOriginalTRIMP}
                adjusted={estimatedAdjustedTRIMP}
                label="Estimated Training Load Impact"
              />
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-3 italic">
                Reducing volume helps maintain freshness while building fitness. Your body needs time to adapt!
              </p>
            </div>
          )}

          {/* Coach's Reasoning */}
          <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
            <div className="flex items-start gap-2">
              <Activity className="w-4 h-4 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
              <div>
                <div className="text-sm font-medium text-blue-800 dark:text-blue-200 mb-1">
                  Coach's Reasoning
                </div>
                <p className="text-sm text-blue-700 dark:text-blue-300 leading-relaxed">
                  {recData.reasoning}
                </p>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Compact summary when details hidden */}
      {!showDetails && (
        <div className="text-sm text-gray-700 dark:text-gray-300">
          Next week's volume adjusted from{' '}
          <span className="font-semibold">{formatDistance(nextWeekAdjustment.originalMiles, unit)}</span> to{' '}
          <span className="font-semibold text-blue-600 dark:text-blue-400">
            {formatDistance(nextWeekAdjustment.adjustedMiles, unit)}
          </span>{' '}
          ({Math.abs(nextWeekAdjustment.reductionPercent)}% reduction)
        </div>
      )}
    </div>
  );
}
