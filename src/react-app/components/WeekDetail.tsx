import { useState, useEffect } from "react";
import { ArrowLeft, Edit2, CheckCircle, XCircle } from "lucide-react";
import { format, parseISO } from "date-fns";
import { WeekType, WorkoutType, WorkoutTypeType } from "@/shared/types";
import { CoachRecommendation, ActualWorkoutData } from "@/shared/recommendationTypes";
import WorkoutEditor from "./WorkoutEditor";
import { useUnits } from "@/react-app/hooks/useUnits";
import { formatDistance } from "@/react-app/utils/unitConversion";
import { auth } from "@/firebase";
import StravaActivitiesList from "./Strava/StravaActivitiesList";
import RecommendationSummary from "./RecommendationSummary";
import WeeklySummaryCard from "./Strava/WeeklySummaryCard";
import { getApiBaseUrl } from "../utils/apiConfig";

interface MatchedWorkout {
  day: any;
  actual?: ActualWorkoutData[];
  aggregatedStats?: {
    totalDistance: number;
    totalElevation: number;
    avgHeartRate: number;
    totalTime: number;
  };
  status: string;
}

interface WeekDetailProps {
  week: WeekType;
  onBack: () => void;
  onUpdateWorkout: (
    weekNumber: number,
    dayIndex: number,
    updatedWorkout: WorkoutType
  ) => void;
  maxHeartRate: number;
  stravaMaxHR?: number; // Strava's actual max HR (overrides maxHeartRate for zones)
  showStravaActivities?: boolean; // Optional - default true
  nextWeek?: WeekType; // Optional - for adaptive training insights
  onApplyAdaptiveAdjustment?: (
    weekNumber: number,
    adjustmentPercent: number,
    reason: string
  ) => void;
  hasAcceptedRecommendation?: boolean; // Track if recommendation already accepted
  appliedRecommendation?: CoachRecommendation | null; // The recommendation that was applied (if any)
  matchedWorkouts?: MatchedWorkout[]; // Optional - matched workouts with completion status
}

export default function WeekDetail({
  week,
  onBack,
  onUpdateWorkout,
  maxHeartRate,
  stravaMaxHR,
  showStravaActivities = true,
  nextWeek,
  onApplyAdaptiveAdjustment,
  hasAcceptedRecommendation = false,
  appliedRecommendation = null,
  matchedWorkouts = [],
}: WeekDetailProps) {
  // Use Strava max HR if available, otherwise use plan's max HR
  const effectiveMaxHR = stravaMaxHR || maxHeartRate;
  const { unit } = useUnits();
  const [editingWorkout, setEditingWorkout] = useState<{
    dayIndex: number;
    workout: WorkoutType;
  } | null>(null);
  const [stravaActivities, setStravaActivities] = useState<any[]>([]);
  const [isStravaConnected, setIsStravaConnected] = useState(false);

  // ✨ FIX: Clear activities when week changes to prevent showing stale data
  useEffect(() => {
    console.log(`📅 Week changed to ${week.weekNumber}, clearing activities`);
    setStravaActivities([]);
  }, [week.weekNumber]);

  // Check Strava connection status
  useEffect(() => {
    const checkStravaStatus = async () => {
      const userId = auth.currentUser?.uid;
      if (!userId) return;

      try {
        const response = await fetch(
          `${getApiBaseUrl()}/api/strava/status?userId=${userId}`
        );
        const data = await response.json();
        setIsStravaConnected(data.connected || false);
      } catch (error) {
        console.error("Error checking Strava status:", error);
      }
    };

    if (showStravaActivities) {
      checkStravaStatus();
    }
  }, [showStravaActivities]);

  // Check if onBack is a meaningful function (not an empty function)
  const showBackButton = onBack.toString() !== "() => {}";

  // Helper function to check if workout uses minutes instead of distance
  const isMinutesBasedWorkout = (workout: any) => {
    // Check if it's a predefined exercise type
    if (
      ["CrossTraining", "Yoga", "StrengthAndConditioning", "Pilates"].includes(
        workout.type
      )
    ) {
      return true;
    }
    // Check if it's a Custom workout with useMinutes enabled
    if (workout.type === "Custom" && workout.useMinutes) {
      return true;
    }
    return false;
  };

  // Format workout distance/duration based on workout type
  const formatWorkoutDistance = (workout: any) => {
    if (!workout.distance) return "";
    if (isMinutesBasedWorkout(workout)) {
      return `${workout.distance} min`;
    }
    return formatDistance(workout.distance, unit);
  };

  // Format workout type name for display
  const formatWorkoutTypeName = (
    type: WorkoutTypeType,
    customName: string | null
  ) => {
    let displayName = customName || type;

    // ✨ CRITICAL: Strip any status suffixes that were saved in previous recommendations
    // This prevents duplicate badges (e.g., "EasyRun (Completed)" + Completed badge)
    displayName = displayName
      .replace(/\s*\(Completed\)\s*$/i, '')
      .replace(/\s*\(Missed\)\s*$/i, '')
      .trim();

    if (type === "StrengthAndConditioning" && !customName) return "S&C";
    return displayName;
  };

  const getPhaseColor = (phase: string) => {
    switch (phase) {
      case "Build":
        return "phase-build";
      case "Peak":
        return "phase-peak";
      case "Taper":
        return "phase-taper";
      case "Build (Recovery)":
        return "phase-build-recovery";
      case "Peak (Recovery)":
        return "phase-peak-recovery";
      case "Taper (Recovery)":
        return "phase-taper-recovery";
      default:
        return "bg-secondary";
    }
  };

  const handleEditWorkout = (dayIndex: number, workout: WorkoutType) => {
    setEditingWorkout({ dayIndex, workout });
  };

  const handleSaveWorkout = (updatedWorkout: WorkoutType) => {
    if (editingWorkout) {
      onUpdateWorkout(week.weekNumber, editingWorkout.dayIndex, updatedWorkout);
      setEditingWorkout(null);
    }
  };

  return (
    <div>
      {showBackButton && (
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-secondary hover:text-primary transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Overview
          </button>

          <div className="flex items-center gap-4">
            <select className="px-3 py-1 bg-secondary border border-custom rounded-lg text-sm">
              <option>Week {week.weekNumber}</option>
            </select>
          </div>
        </div>
      )}

      <div className="card-gradient rounded-2xl p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold">Week {week.weekNumber}</h2>
          <span
            className={`px-3 py-1 rounded-full text-sm font-medium text-white ${getPhaseColor(
              week.phase
            )}`}
          >
            {week.phase} • {formatDistance(week.totalMiles, unit)}
          </span>
        </div>

        <div className="text-secondary">
          {format(parseISO(week.startDate), "MMM d")} -{" "}
          {format(parseISO(week.endDate), "MMM d")}
        </div>
      </div>

      {/* Days Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
        {/* 🔍 DAY CARD RENDERING DEBUG */}
        {(() => {
          console.log('\n========== DAY CARD RENDERING ==========');
          console.log(`Rendering week ${week.weekNumber}`);
          console.log(`matchedWorkouts array length: ${matchedWorkouts?.length || 0}`);
          console.log(`week.days array length: ${week.days.length}`);

          week.days.forEach((day, dayIndex) => {
            const matchedWorkout = matchedWorkouts?.find(mw => mw.day?.date === day.date);

            console.log(`\n[Day ${dayIndex}] ${day.dayName} ${day.date}`);
            console.log(`  Planned: ${day.workout?.type} - ${day.workout?.distance || 0}mi`);
            console.log(`  Matched workout found: ${matchedWorkout ? 'YES' : 'NO'}`);
            if (matchedWorkout) {
              console.log(`  Matched status: ${matchedWorkout.status}`);
              console.log(`  Matched date: ${matchedWorkout.day.date}`);
              console.log(`  Has actual data: ${matchedWorkout.actual ? 'YES' : 'NO'}`);
            }
          });

          console.log('========== END DAY CARD RENDERING ==========\n');
          return null;
        })()}

        {week.days.map((day, dayIndex) => {
          const workout = day.workout;
          const isRaceDay = workout?.description === "Race Day";

          // Find matched workout status (if available)
          const matchedWorkout = matchedWorkouts.find(
            mw => mw.day?.date === day.date
          );
          const status = matchedWorkout?.status || "planned";
          const actual = matchedWorkout?.actual;

          // ✨ Check if this rest day has a bonus Strava activity
          const isRestDay = !workout || workout.type === "Rest";
          const hasRestDayActivity = isRestDay && actual;

          return (
            <div
              key={day.date}
              className={`rounded-xl p-4 ${
                isRaceDay
                  ? "bg-red-600 border-2 border-red-400"
                  : hasRestDayActivity
                  ? "card-gradient border-2 border-purple-500/30"
                  : status === "completed"
                  ? "card-gradient border-2 border-green-500/30"
                  : status === "missed"
                  ? "card-gradient border-2 border-red-500/30 opacity-75"
                  : "card-gradient"
              }`}
            >
              <div className="text-center mb-3">
                <div className="text-sm font-medium">{day.dayName}</div>
                <div className="text-xs text-secondary">
                  {format(parseISO(day.date), "MMM d")}
                </div>
              </div>

              {workout && workout.type !== "Rest" ? (
                <div>
                  {isRaceDay ? (
                    // Special display for Race Day
                    <div className="text-center">
                      <div className="text-xs font-bold text-white bg-red-700 px-2 py-1 rounded-full mb-3">
                        RACE DAY
                      </div>
                      <div className="text-2xl font-bold text-white mb-2">
                        🏁
                      </div>
                      <div className="text-lg font-bold text-white">
                        Race Day
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-blue-400">
                          {formatWorkoutTypeName(
                            workout.type,
                            workout.customName
                          )}
                        </span>
                        <button
                          onClick={() => handleEditWorkout(dayIndex, workout)}
                          className="p-1 hover:bg-secondary rounded"
                        >
                          <Edit2 className="w-3 h-3" />
                        </button>
                      </div>

                      {/* Status Badge */}
                      {status === "completed" && (
                        <div className="text-xs font-semibold text-green-400 flex items-center gap-1 mb-2">
                          <CheckCircle className="w-3 h-3" />
                          Completed
                        </div>
                      )}
                      {status === "missed" && (
                        <div className="text-xs font-semibold text-red-400 flex items-center gap-1 mb-2">
                          <XCircle className="w-3 h-3" />
                          Missed
                        </div>
                      )}

                      {workout.distance && (
                        <div className="text-lg font-bold mb-1">
                          {status === "missed" ? (
                            // Strikethrough for missed workouts
                            <span className="line-through text-slate-500">
                              {formatWorkoutDistance(workout)}
                            </span>
                          ) : status === "completed" && actual && actual.length > 0 ? (
                            // Show actual distance for completed workouts
                            <div>
                              {actual.length === 1 ? (
                                // Single activity
                                <>
                                  <div>{formatDistance(actual[0].distance, unit)}</div>
                                  {Math.abs(actual[0].distance - (workout.distance || 0)) > 0.1 && (
                                    <span className="text-xs text-slate-500 line-through ml-2">
                                      {formatWorkoutDistance(workout)}
                                    </span>
                                  )}
                                </>
                              ) : (
                                // Multiple activities
                                <>
                                  <div className="text-xs font-semibold text-green-400 mb-1">
                                    {actual.length} runs completed:
                                  </div>
                                  <div className="space-y-0.5 mb-1">
                                    {actual.map((activity, idx) => (
                                      <div key={activity.stravaActivityId} className="text-xs text-secondary">
                                        Run {idx + 1}: {formatDistance(activity.distance, unit)}
                                        {activity.averageHeartrate && ` • ${Math.round(activity.averageHeartrate)} bpm`}
                                      </div>
                                    ))}
                                  </div>
                                  <div className="text-sm font-bold text-green-600 dark:text-green-400">
                                    Total: {formatDistance(matchedWorkout?.aggregatedStats?.totalDistance || 0, unit)}
                                  </div>
                                </>
                              )}
                            </div>
                          ) : (
                            // Show planned distance for future/planned workouts
                            formatWorkoutDistance(workout)
                          )}
                        </div>
                      )}

                      {workout.heartRateZone && (
                        <div className="text-xs mb-2 text-yellow-400">
                          ⚡ {workout.heartRateZone}
                        </div>
                      )}

                      <div className="text-xs leading-tight text-secondary">
                        {workout.description}
                      </div>
                    </>
                  )}

                  {workout.isDoubleDay && workout.workout2 && (
                    <div className="mt-3 pt-3 border-t border-custom">
                      <div className="flex items-center gap-1 mb-1">
                        <span className="text-xs">✓</span>
                        <span className="text-xs text-green-400">
                          Double Activity Day
                        </span>
                      </div>

                      <div className="text-sm font-medium text-blue-400">
                        {formatWorkoutTypeName(
                          workout.workout2.type,
                          workout.workout2.customName
                        )}
                      </div>
                      {workout.workout2.distance && (
                        <div className="text-sm font-bold">
                          {formatWorkoutDistance(workout.workout2)}
                        </div>
                      )}
                      {workout.workout2.heartRateZone && (
                        <div className="text-xs text-yellow-400">
                          ⚡ {workout.workout2.heartRateZone}
                        </div>
                      )}
                      <div className="text-xs text-secondary">
                        {workout.workout2.description}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="relative">
                  {/* ✨ Show Strava activity on rest days if it exists */}
                  {hasRestDayActivity && actual && actual.length > 0 ? (
                    <div>
                      <div className="text-center text-secondary text-sm mb-2">
                        Bonus Activity 🎉
                      </div>
                      <div className="text-xs font-semibold text-purple-400 flex items-center gap-1 justify-center mb-2">
                        <CheckCircle className="w-3 h-3" />
                        {actual.length === 1 ? 'Extra Run' : `${actual.length} Extra Runs`}
                      </div>
                      {actual.length === 1 ? (
                        // Single bonus activity
                        <>
                          <div className="text-lg font-bold mb-1 text-center">
                            {formatDistance(actual[0].distance, unit)}
                          </div>
                          <div className="text-xs text-secondary text-center">
                            Unplanned activity on rest day
                          </div>
                        </>
                      ) : (
                        // Multiple bonus activities
                        <>
                          <div className="space-y-0.5 mb-1 text-center">
                            {actual.map((activity, idx) => (
                              <div key={activity.stravaActivityId} className="text-xs text-secondary">
                                Run {idx + 1}: {formatDistance(activity.distance, unit)}
                              </div>
                            ))}
                          </div>
                          <div className="text-sm font-bold text-purple-500 dark:text-purple-400 text-center">
                            Total: {formatDistance(matchedWorkout?.aggregatedStats?.totalDistance || 0, unit)}
                          </div>
                        </>
                      )}
                    </div>
                  ) : (
                    <>
                      <div className="text-center text-secondary text-sm mb-2">
                        Rest Day
                      </div>
                      <button
                        onClick={() =>
                          handleEditWorkout(dayIndex, {
                            id: `${week.weekNumber}-${dayIndex}`,
                            type: "Rest",
                            customName: null,
                            distance: null,
                            heartRateZone: null,
                            description: "Rest day",
                            useMinutes: false,
                            isDoubleDay: false,
                            workout2: null,
                          })
                        }
                        className="w-full p-2 text-xs hover:bg-secondary rounded transition-colors"
                      >
                        + Add Workout
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Weekly Strava Summary with Recommendation */}
      {stravaActivities.length > 0 && (() => {
        // Map trigger type to recommendation display type
        const getRecommendationType = () => {
          if (!appliedRecommendation?.trigger) return null;

          const triggerType = appliedRecommendation.trigger.type;
          // Map trigger types to display types
          if (triggerType === 'incomplete_week' || triggerType === 'overtraining') {
            return 'decrease';
          } else if (triggerType === 'injury_prevention') {
            return 'warning';
          } else if (triggerType === 'undertraining') {
            return 'increase';
          }
          return 'maintain';
        };

        const recommendationType = getRecommendationType();
        const recommendationMessage = appliedRecommendation?.recommendation?.reasoning;

        return (
          <div className="mt-6">
            <WeeklySummaryCard
              activities={stravaActivities}
              plannedWorkouts={week.days.filter(d => d.workout && d.workout.type !== 'Rest').length}
              plannedMiles={week.totalMiles}
              weekNumber={week.weekNumber}
              unit={unit}
              targetHeartRate={effectiveMaxHR ? effectiveMaxHR * 0.75 : undefined}
              hasRecommendation={!!appliedRecommendation}
              recommendationType={recommendationType}
              recommendationMessage={recommendationMessage}
              matchedWorkouts={matchedWorkouts}
              onShowRecommendation={() => {
                // Scroll to recommendation summary below
                document.getElementById('recommendation-summary')?.scrollIntoView({
                  behavior: 'smooth'
                });
              }}
            />
          </div>
        );
      })()}

      {/* Applied Recommendation Summary */}
      {appliedRecommendation && (
        <div className="mt-6">
          <RecommendationSummary
            recommendation={appliedRecommendation}
            currentWeekNumber={week.weekNumber}
          />
        </div>
      )}

      {/* Strava Activities Section */}
      {showStravaActivities && isStravaConnected && auth.currentUser && (
        <div className="mt-6">
          <details className="bg-secondary rounded-xl p-4 border border-custom">
            <summary className="cursor-pointer font-medium text-primary hover:text-accent transition-colors flex items-center gap-2">
              <span className="text-orange-600">🏃</span>
              View Strava Activities for This Week
            </summary>
            <div className="mt-4">
              <StravaActivitiesList
                userId={auth.currentUser.uid}
                weekStart={week.days[0].date}
                weekEnd={week.days[week.days.length - 1].date}
                onActivitiesLoaded={setStravaActivities}
              />
            </div>
          </details>
        </div>
      )}

      {/* Workout Editor Modal */}
      {editingWorkout && (
        <WorkoutEditor
          workout={editingWorkout.workout}
          onSave={handleSaveWorkout}
          onCancel={() => setEditingWorkout(null)}
        />
      )}
    </div>
  );
}
