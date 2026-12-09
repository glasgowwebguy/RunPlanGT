import { CheckCircle, TrendingDown, Calendar } from "lucide-react";
import { CoachRecommendation } from "@/shared/recommendationTypes";

interface RecommendationSummaryProps {
  recommendation: CoachRecommendation;
  currentWeekNumber: number;
}

export default function RecommendationSummary({
  recommendation,
  currentWeekNumber,
}: RecommendationSummaryProps) {
  // Get performance data from the correct location
  const performance = recommendation?.analysis?.currentWeek;
  const recData = recommendation?.recommendation;

  if (!recommendation || !performance || !recData) {
    return null;
  }

  const { nextWeekAdjustment } = recData;

  if (!nextWeekAdjustment || !nextWeekAdjustment.adjustedWorkouts) {
    console.error("RecommendationSummary: Invalid next week adjustment data", recData);
    return null;
  }

  return (
    <div
      id="recommendation-summary"
      className="mb-6 bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-900/20 dark:to-blue-900/20 rounded-xl p-6 border-2 border-green-300 dark:border-green-700"
    >
      <div className="flex items-start gap-3">
        <CheckCircle className="w-6 h-6 text-green-600 dark:text-green-400 flex-shrink-0 mt-1" />
        <div className="flex-1">
          <h3 className="text-lg font-bold text-green-800 dark:text-green-200 mb-3">
            Adaptive Training Applied
          </h3>

          {/* Week Performance Summary */}
          <div className="mb-4 p-4 bg-white/60 dark:bg-gray-800/60 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Calendar className="w-4 h-4 text-gray-600 dark:text-gray-400" />
              <span className="font-semibold text-gray-800 dark:text-gray-200">
                Week {currentWeekNumber} Performance
              </span>
            </div>
            <div className="grid grid-cols-3 gap-4 text-sm">
              <div>
                <div className="text-gray-600 dark:text-gray-400">Completion</div>
                <div className="font-bold text-gray-900 dark:text-gray-100">
                  {Math.round((performance.completionRate || (performance.completedWorkouts / performance.plannedWorkouts)) * 100)}%
                </div>
              </div>
              <div>
                <div className="text-gray-600 dark:text-gray-400">Miles Run</div>
                <div className="font-bold text-gray-900 dark:text-gray-100">
                  {performance.actualMiles?.toFixed(1) || 0}mi
                </div>
              </div>
              <div>
                <div className="text-gray-600 dark:text-gray-400">Workouts</div>
                <div className="font-bold text-gray-900 dark:text-gray-100">
                  {performance.completedWorkouts || 0}/{performance.plannedWorkouts || 0}
                </div>
              </div>
            </div>
          </div>

          {/* Next Week Adjustment */}
          <div className="p-4 bg-white/60 dark:bg-gray-800/60 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <TrendingDown className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span className="font-semibold text-gray-800 dark:text-gray-200">
                Week {currentWeekNumber + 1} Adjustment
              </span>
            </div>
            <div className="flex items-center gap-3 mb-3">
              <div className="text-gray-700 dark:text-gray-300">
                <span className="font-bold">{nextWeekAdjustment.originalMiles}mi</span>
                <span className="mx-2">→</span>
                <span className="font-bold text-blue-600 dark:text-blue-400">
                  {nextWeekAdjustment.adjustedMiles}mi
                </span>
              </div>
              <div className="px-3 py-1 bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 rounded-full text-sm font-semibold">
                {nextWeekAdjustment.reductionPercent}% volume
              </div>
            </div>

            {/* Adjusted Workouts List */}
            <div className="space-y-2">
              <div className="text-xs text-gray-600 dark:text-gray-400 font-semibold mb-1">
                Adjusted Workouts:
              </div>
              {nextWeekAdjustment.adjustedWorkouts.map((workout, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between text-sm py-1 px-2 bg-gray-50 dark:bg-gray-700/40 rounded"
                >
                  <span className="text-gray-700 dark:text-gray-300">
                    {workout.dayOfWeek}
                  </span>
                  <span className="text-gray-600 dark:text-gray-400">
                    {workout.originalDistance}mi → {workout.adjustedDistance}mi
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Coach's Reasoning */}
          <div className="mt-3 text-sm text-gray-700 dark:text-gray-300 italic">
            {recData.reasoning}
          </div>
        </div>
      </div>
    </div>
  );
}
