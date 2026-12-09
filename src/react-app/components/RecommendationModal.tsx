import { useState } from "react";
import { X, AlertCircle, TrendingDown, CheckCircle, Activity, Heart, Zap, TrendingUp, AlertTriangle } from "lucide-react";
import { CoachRecommendation } from "@/shared/recommendationTypes";
import { formatDistance } from "@/react-app/utils/unitConversion";
import { useUnits } from "@/react-app/hooks/useUnits";

interface RecommendationModalProps {
  recommendation: CoachRecommendation;
  onAccept: (recommendationId: string) => Promise<void>;
  onDismiss: () => void;
}

export default function RecommendationModal({
  recommendation,
  onAccept,
  onDismiss,
}: RecommendationModalProps) {
  const [isAccepting, setIsAccepting] = useState(false);
  const { unit } = useUnits();
  const { analysis, recommendation: rec } = recommendation;

  const handleAccept = async () => {
    setIsAccepting(true);
    try {
      await onAccept(recommendation.id);
    } catch (error) {
      console.error("Failed to accept recommendation:", error);
      setIsAccepting(false);
    }
  };

  // Calculate reduction amount
  const reductionAmount = Math.abs(
    rec.nextWeekAdjustment.adjustedMiles - rec.nextWeekAdjustment.originalMiles
  );

  // Phase 2: Extract multi-factor analysis data
  const currentWeek = analysis.currentWeek;
  const hasIntensityData = currentWeek.intensityCompliance !== undefined;
  const hasConsecutiveHardDays = currentWeek.consecutiveHardDays !== undefined && currentWeek.consecutiveHardDays > 0;
  const hasVolumeSpike = currentWeek.volumeSpike !== undefined && currentWeek.volumeSpike > 0.05; // >5%
  const hasTRIMPData = currentWeek.avgTRIMP !== undefined && currentWeek.avgTRIMP > 0;

  // Show multi-factor section if we have any Phase 2 data
  const showMultiFactorAnalysis = hasIntensityData || hasConsecutiveHardDays || hasVolumeSpike || hasTRIMPData;

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
      <div className="bg-slate-900 rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-700">
        {/* Header */}
        <div className="sticky top-0 bg-slate-900 border-b border-slate-700 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-orange-500/20 flex items-center justify-center">
              <AlertCircle className="w-6 h-6 text-orange-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Incomplete Training Week</h2>
              <p className="text-slate-400 text-sm">
                You completed {analysis.currentWeek.completedWorkouts}/
                {analysis.currentWeek.plannedWorkouts} planned workouts (
                {formatDistance(analysis.currentWeek.actualMiles, unit)}/
                {formatDistance(analysis.currentWeek.plannedMiles, unit)}).
              </p>
            </div>
          </div>
          <button
            onClick={onDismiss}
            className="text-slate-400 hover:text-white transition-colors p-1 hover:bg-slate-800 rounded-lg"
            aria-label="Close"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          {/* This Week's Performance */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Activity className="w-5 h-5 text-blue-400" />
              <h3 className="text-white font-semibold text-lg">This Week's Performance</h3>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-slate-800 rounded-lg p-4 border border-slate-700">
                <div className="text-slate-400 text-xs mb-1">Completed</div>
                <div className="text-white font-bold text-xl">
                  {analysis.currentWeek.completedWorkouts}/{analysis.currentWeek.plannedWorkouts}
                </div>
                <div className="text-slate-500 text-xs">workouts</div>
              </div>

              <div className="bg-slate-800 rounded-lg p-4 border border-slate-700">
                <div className="text-slate-400 text-xs mb-1">Total Distance</div>
                <div className="text-white font-bold text-xl">
                  {formatDistance(analysis.currentWeek.actualMiles, unit)}
                </div>
                <div className="text-slate-500 text-xs">
                  of {formatDistance(analysis.currentWeek.plannedMiles, unit)} planned
                </div>
              </div>

              <div className="bg-slate-800 rounded-lg p-4 border border-slate-700">
                <div className="text-slate-400 text-xs mb-1">Total Elevation</div>
                <div className="text-white font-bold text-xl">
                  {analysis.currentWeek.totalElevation}m
                </div>
                <div className="text-slate-500 text-xs">elevation gain</div>
              </div>

              <div className="bg-slate-800 rounded-lg p-4 border border-slate-700">
                <div className="text-slate-400 text-xs mb-1">Avg Heart Rate</div>
                <div className="text-white font-bold text-xl">
                  {analysis.currentWeek.avgHeartRate > 0
                    ? `${analysis.currentWeek.avgHeartRate} bpm`
                    : "N/A"}
                </div>
                <div className="text-slate-500 text-xs">average</div>
              </div>
            </div>
          </div>

          {/* Phase 2: Multi-Factor Analysis */}
          {showMultiFactorAnalysis && (
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Zap className="w-5 h-5 text-yellow-400" />
                <h3 className="text-white font-semibold text-lg">Performance Insights</h3>
              </div>

              <div className="space-y-3">
                {/* Intensity Compliance */}
                {hasIntensityData && currentWeek.intensityCompliance && (
                  <div className={`rounded-lg p-4 border ${
                    currentWeek.intensityCompliance.percentRunningTooHard > 0.5
                      ? 'bg-red-900/20 border-red-700/50'
                      : currentWeek.intensityCompliance.percentRunningTooHard > 0.3
                      ? 'bg-yellow-900/20 border-yellow-700/50'
                      : 'bg-green-900/20 border-green-700/50'
                  }`}>
                    <div className="flex items-center gap-3">
                      <Heart className={`w-5 h-5 ${
                        currentWeek.intensityCompliance.percentRunningTooHard > 0.5
                          ? 'text-red-400'
                          : currentWeek.intensityCompliance.percentRunningTooHard > 0.3
                          ? 'text-yellow-400'
                          : 'text-green-400'
                      }`} />
                      <div className="flex-1">
                        <div className="text-sm font-medium text-white mb-1">Intensity Level</div>
                        <div className="text-xs text-slate-300">
                          {currentWeek.intensityCompliance.percentRunningTooHard > 0.5 ? (
                            <>
                              <strong>{Math.round(currentWeek.intensityCompliance.percentRunningTooHard * 100)}%</strong> of workouts run too hard.
                              Consider more easy runs to avoid overtraining.
                            </>
                          ) : currentWeek.intensityCompliance.percentRunningTooHard > 0.3 ? (
                            <>
                              <strong>{Math.round(currentWeek.intensityCompliance.percentRunningTooHard * 100)}%</strong> of workouts run harder than planned.
                              Monitor recovery carefully.
                            </>
                          ) : (
                            <>
                              Good intensity control! Average intensity: <strong>{Math.round(currentWeek.intensityCompliance.avgIntensity * 100)}%</strong>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Consecutive Hard Days Warning */}
                {hasConsecutiveHardDays && currentWeek.consecutiveHardDays !== undefined && currentWeek.consecutiveHardDays >= 3 && (
                  <div className="bg-orange-900/20 border border-orange-700/50 rounded-lg p-4">
                    <div className="flex items-center gap-3">
                      <AlertTriangle className="w-5 h-5 text-orange-400" />
                      <div className="flex-1">
                        <div className="text-sm font-medium text-white mb-1">Consecutive Hard Days Detected</div>
                        <div className="text-xs text-slate-300">
                          You ran <strong>{currentWeek.consecutiveHardDays} consecutive hard workouts</strong>.
                          Injury risk increases with 3+ consecutive hard days. Ensure adequate recovery.
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Volume Spike Warning */}
                {hasVolumeSpike && currentWeek.volumeSpike !== undefined && (
                  <div className={`rounded-lg p-4 border ${
                    currentWeek.volumeSpike > 0.15
                      ? 'bg-red-900/20 border-red-700/50'
                      : 'bg-yellow-900/20 border-yellow-700/50'
                  }`}>
                    <div className="flex items-center gap-3">
                      <TrendingUp className={`w-5 h-5 ${
                        currentWeek.volumeSpike > 0.15 ? 'text-red-400' : 'text-yellow-400'
                      }`} />
                      <div className="flex-1">
                        <div className="text-sm font-medium text-white mb-1">Volume Increase Detected</div>
                        <div className="text-xs text-slate-300">
                          Weekly volume increased by <strong>{Math.round(currentWeek.volumeSpike * 100)}%</strong> from 4-week average.
                          {currentWeek.volumeSpike > 0.15 ? (
                            <> This exceeds the recommended 10% rule. Consider reducing volume.</>
                          ) : (
                            <> Approaching the 10% rule threshold. Monitor fatigue levels.</>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Training Load (TRIMP) */}
                {hasTRIMPData && currentWeek.avgTRIMP !== undefined && (
                  <div className="bg-slate-800 rounded-lg p-4 border border-slate-700">
                    <div className="flex items-center gap-3">
                      <Activity className="w-5 h-5 text-blue-400" />
                      <div className="flex-1">
                        <div className="text-sm font-medium text-white mb-1">Training Load</div>
                        <div className="text-xs text-slate-300">
                          Average TRIMP per workout: <strong>{Math.round(currentWeek.avgTRIMP)}</strong>
                          {currentWeek.avgTRIMP < 80 && ' (Low intensity week)'}
                          {currentWeek.avgTRIMP >= 80 && currentWeek.avgTRIMP < 150 && ' (Moderate intensity week)'}
                          {currentWeek.avgTRIMP >= 150 && ' (High intensity week)'}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Coach's Recommendation */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <TrendingDown className="w-5 h-5 text-purple-400" />
              <h3 className="text-white font-semibold text-lg">Coach's Recommendation</h3>
            </div>

            <div className="bg-slate-800 rounded-lg p-4 border border-slate-700 mb-4">
              <p className="text-slate-300 text-sm leading-relaxed">
                {rec.reasoning} Life happens, and it's better to adjust than push through fatigue.
              </p>
            </div>

            {/* Next Week's Plan Adjustment */}
            <div className="bg-gradient-to-br from-purple-900/30 to-indigo-900/30 rounded-lg p-5 border border-purple-700/50">
              <div className="flex items-center justify-between mb-3">
                <div className="text-slate-300 font-medium">Next Week's Plan</div>
                <span className="bg-orange-500 text-white text-xs font-bold px-3 py-1 rounded-full">
                  {rec.nextWeekAdjustment.reductionPercent}% (-
                  {formatDistance(reductionAmount, unit)})
                </span>
              </div>

              <div className="flex items-center gap-4 mb-4">
                <div className="text-center">
                  <div className="text-slate-400 text-xs mb-1">Original</div>
                  <span className="text-white font-bold text-3xl line-through opacity-60">
                    {formatDistance(rec.nextWeekAdjustment.originalMiles, unit)}
                  </span>
                </div>
                <div className="text-slate-500">→</div>
                <div className="text-center">
                  <div className="text-slate-400 text-xs mb-1">Adjusted</div>
                  <span className="text-orange-400 font-bold text-3xl">
                    {formatDistance(rec.nextWeekAdjustment.adjustedMiles, unit)}
                  </span>
                </div>
              </div>

              {/* Suggested Heart Rate Zones by Workout */}
              <div className="mt-4 pt-4 border-t border-purple-700/30">
                <div className="text-slate-300 text-sm font-medium mb-3">
                  Suggested Heart Rate Zones by Workout
                </div>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
                  {rec.nextWeekAdjustment.adjustedWorkouts.map((workout, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between text-sm bg-slate-800/50 rounded-lg p-3 border border-slate-700/50"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-slate-400 font-medium min-w-[80px]">
                          {workout.dayOfWeek}
                        </span>
                        <span className="text-slate-300">{workout.workoutType}</span>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <span className="text-purple-400 font-semibold">
                            {workout.suggestedHeartRateZone}
                          </span>
                        </div>
                        <div className="text-right min-w-[100px]">
                          <span className="text-xs text-slate-500 line-through">
                            {formatDistance(workout.originalDistance, unit)}
                          </span>
                          <span className="text-orange-400 font-bold ml-2">
                            {formatDistance(workout.adjustedDistance, unit)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3 pt-4">
            <button
              onClick={handleAccept}
              disabled={isAccepting}
              className="flex-1 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-4 px-6 rounded-lg flex items-center justify-center gap-2 transition-all shadow-lg hover:shadow-blue-500/20"
            >
              {isAccepting ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Applying...</span>
                </>
              ) : (
                <>
                  <CheckCircle className="w-5 h-5" />
                  <span>Accept Recommendation</span>
                </>
              )}
            </button>

            <button
              onClick={onDismiss}
              disabled={isAccepting}
              className="bg-slate-700 hover:bg-slate-600 active:bg-slate-800 disabled:opacity-50 text-white font-semibold py-4 px-6 rounded-lg transition-all"
            >
              Dismiss
            </button>
          </div>

          {/* Footer Note */}
          <div className="flex items-center justify-center gap-2 text-sm text-slate-400 pt-2">
            <AlertCircle className="w-4 h-4 text-slate-500" />
            <span>
              Questions? Email{" "}
              <a
                href="mailto:support@runplan.app"
                className="text-purple-400 hover:text-purple-300 underline"
              >
                support@runplan.app
              </a>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
