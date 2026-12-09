import { useState, useEffect, useCallback } from "react";
import { WeekType } from "@/shared/types";
import { StravaActivity, CoachRecommendation, ActualWorkoutData } from "@/shared/recommendationTypes";
import {
  matchStravaActivitiesToWeek,
  generateRecommendation,
  applyRecommendation,
  isWeekComplete,
  getCurrentWeekNumber,
} from "@/react-app/utils/recommendationGenerator";

// ✅ localStorage helpers for adjustment flag persistence
const ADJUSTMENT_FLAGS_KEY = 'weekAdjustmentFlags';

function getAdjustmentFlags(): Record<string, boolean> {
  try {
    const stored = localStorage.getItem(ADJUSTMENT_FLAGS_KEY);
    return stored ? JSON.parse(stored) : {};
  } catch (error) {
    console.error('[useAdaptiveRecommendations] Error loading adjustment flags:', error);
    return {};
  }
}

function setAdjustmentFlag(planId: string, weekNumber: number, value: boolean): void {
  try {
    const flags = getAdjustmentFlags();
    const key = `${planId}_week${weekNumber}`;
    flags[key] = value;
    localStorage.setItem(ADJUSTMENT_FLAGS_KEY, JSON.stringify(flags));
    console.log(`✅ Stored adjustment flag: ${key} = ${value}`);
  } catch (error) {
    console.error('[useAdaptiveRecommendations] Error saving adjustment flag:', error);
  }
}

function getAdjustmentFlag(planId: string, weekNumber: number): boolean {
  const flags = getAdjustmentFlags();
  const key = `${planId}_week${weekNumber}`;
  return flags[key] || false;
}

interface UseAdaptiveRecommendationsProps {
  currentWeek: WeekType | null;
  nextWeek: WeekType | null;
  allWeeks: WeekType[];
  stravaActivities: StravaActivity[];
  planId: string; // ✅ Phase 2: Need planId for localStorage keys
  userMaxHR?: number; // ✅ Phase 2: For multi-factor analysis
  onApplyRecommendation: (currentWeek: WeekType, nextWeek: WeekType) => void;
}

interface MatchedWorkoutData {
  day: any;
  actual?: ActualWorkoutData[];
  aggregatedStats?: {
    totalDistance: number;
    totalElevation: number;
    avgHeartRate: number;
    totalTime: number;
  };
  status: 'completed' | 'missed' | 'planned' | 'bonus';
}

export function useAdaptiveRecommendations({
  currentWeek,
  nextWeek,
  allWeeks,
  stravaActivities,
  planId,
  userMaxHR,
  onApplyRecommendation,
}: UseAdaptiveRecommendationsProps) {
  const [recommendation, setRecommendation] = useState<CoachRecommendation | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showSuccessNotification, setShowSuccessNotification] = useState(false);
  const [matchedWorkouts, setMatchedWorkouts] = useState<MatchedWorkoutData[]>([]);
  const [isDataStable, setIsDataStable] = useState(false); // ✨ Prevent flash while loading

  // ✨ Reset data stability flag when week changes
  useEffect(() => {
    console.log(`🔄 Week changed, resetting data stability flag`);
    setIsDataStable(false);
    setShowModal(false);
    setRecommendation(null);

    // Set data as stable after a brief delay to allow activities to load
    const timer = setTimeout(() => {
      console.log(`✅ Data stability timeout complete`);
      setIsDataStable(true);
    }, 500); // 500ms delay to ensure activities have loaded

    return () => clearTimeout(timer);
  }, [currentWeek?.weekNumber]);

  // Check for recommendations when viewing a completed week
  useEffect(() => {
    console.log(`\n🔍 ========== ADAPTIVE RECOMMENDATIONS CHECK ==========`);
    console.log(`📅 Current viewing week: ${currentWeek?.weekNumber || 'null'} (${currentWeek?.startDate} to ${currentWeek?.endDate})`);
    console.log(`📅 Next week: ${nextWeek?.weekNumber || 'null'}`);
    console.log(`📊 Strava activities count: ${stravaActivities.length}`);
    console.log(`📦 All weeks count: ${allWeeks.length}`);
    console.log(`🕐 Today's date: ${new Date().toISOString()}`);
    console.log(`⏰ Is data stable: ${isDataStable}`);

    if (!currentWeek || !nextWeek || !allWeeks.length) {
      console.log(`⏭️ SKIPPING: missing required data`);
      console.log(`  - Has currentWeek: ${!!currentWeek}`);
      console.log(`  - Has nextWeek: ${!!nextWeek}`);
      console.log(`  - Has allWeeks: ${allWeeks.length > 0}`);
      setRecommendation(null);
      setShowModal(false);
      return;
    }

    // ✨ Don't process if data isn't stable yet (prevents flash during loading)
    if (!isDataStable) {
      console.log(`⏳ WAITING: Data not stable yet, skipping recommendation check`);
      setRecommendation(null);
      setShowModal(false);
      return;
    }

    // ✨ If no Strava activities after data is stable, clear matched workouts
    if (!stravaActivities.length) {
      console.log(`⏭️ SKIPPING: No Strava activities available`);
      setMatchedWorkouts([]);
      setRecommendation(null);
      setShowModal(false);
      return;
    }

    // ✨ ALWAYS match activities for display purposes (completed/missed badges)
    console.log(`\n🔍 STEP 1: Matching Strava activities to week ${currentWeek.weekNumber} for display...`);
    const { matchedWorkouts: matched, performance } = matchStravaActivitiesToWeek(
      currentWeek,
      stravaActivities
    );
    setMatchedWorkouts(matched);
    console.log(`✅ Matched ${matched.filter(m => m.status === 'completed').length} completed workouts`);

    // ✨ STEP 2: Show recommendations for RECENTLY COMPLETED weeks (not distant past)
    console.log(`\n🔍 STEP 2: Determining if recommendation should be shown...`);
    const todayWeekNumber = getCurrentWeekNumber(allWeeks);
    console.log(`📅 Today's actual current week number: ${todayWeekNumber}`);
    console.log(`📅 Week being viewed: ${currentWeek.weekNumber}`);

    const isCurrentWeek = currentWeek.weekNumber === todayWeekNumber;
    const isPreviousWeek = currentWeek.weekNumber === (todayWeekNumber - 1);
    const isRecentlyCompleted = isCurrentWeek || isPreviousWeek;

    console.log(`🎯 Is current week? ${isCurrentWeek ? 'YES' : 'NO'}`);
    console.log(`🎯 Is previous week (just completed)? ${isPreviousWeek ? 'YES' : 'NO'}`);
    console.log(`🎯 Is recently completed (eligible for recommendation)? ${isRecentlyCompleted ? 'YES ✅' : 'NO ❌'}`);

    if (!isRecentlyCompleted) {
      console.log(`\n⏭️ NOT RECENTLY COMPLETED: Week ${currentWeek.weekNumber} is too far in the past/future (current: ${todayWeekNumber})`);
      console.log(`✅ Activities matched for display, but NO RECOMMENDATION MODAL`);
      console.log(`🔍 ===================================================\n`);
      setRecommendation(null);
      setShowModal(false);
      return;
    }

    console.log(`\n✅ PASSED: Week ${currentWeek.weekNumber} is recently completed - proceeding with checks...`);

    // Only check if week is complete enough for analysis
    if (!isWeekComplete(currentWeek)) {
      console.log(`  ⏭️ Week ${currentWeek.weekNumber} is not yet complete enough for recommendation`);
      setRecommendation(null);
      setShowModal(false);
      return;
    }

    console.log(`  ✅ Week ${currentWeek.weekNumber} is complete enough for analysis`);

    // Check if recommendation already accepted
    const acceptedRecsStr = localStorage.getItem("acceptedRecommendations");
    const acceptedRecs = acceptedRecsStr ? new Set<number>(JSON.parse(acceptedRecsStr)) : new Set<number>();

    if (acceptedRecs.has(currentWeek.weekNumber)) {
      console.log(`  ⏭️ Week ${currentWeek.weekNumber} recommendation already accepted`);
      setRecommendation(null);
      setShowModal(false);
      return;
    }

    // ✅ Check hasBeenAdjusted flag (localStorage or WeekType)
    const hasLocalStorageFlag = getAdjustmentFlag(planId, nextWeek.weekNumber);
    const hasWeekTypeFlag = nextWeek.hasBeenAdjusted;

    if (hasLocalStorageFlag || hasWeekTypeFlag) {
      console.log(`  ⏭️ SKIPPING: Week ${nextWeek.weekNumber} already adjusted (localStorage: ${hasLocalStorageFlag}, WeekType: ${hasWeekTypeFlag})`);
      setRecommendation(null);
      setShowModal(false);
      return;
    }

    console.log(`\n🔍 STEP 3: Generating recommendation for current week ${currentWeek.weekNumber}...`);
    console.log(`  📅 Week dates: ${currentWeek.startDate} to ${currentWeek.endDate}`);
    console.log(`  🎯 Using already-matched workouts: ${matched.length} total`);

    // Generate recommendation if needed (using already-matched activities)
    // ✅ Phase 2: Pass all new parameters for multi-factor analysis
    const rec = generateRecommendation(
      currentWeek,
      performance,
      nextWeek,
      allWeeks,
      stravaActivities, // Recent activities for intensity/consecutive hard days analysis
      userMaxHR
    );

    if (rec) {
      console.log(`  ✅ Generated recommendation for week ${currentWeek.weekNumber}`);
      setRecommendation(rec);
      setShowModal(true);
    } else {
      console.log(`  ✅ No recommendation needed for week ${currentWeek.weekNumber}`);
      setRecommendation(null);
      setShowModal(false);
    }
  }, [currentWeek, nextWeek, allWeeks, stravaActivities, isDataStable, planId, userMaxHR]);

  // Handle accepting recommendation
  const handleAcceptRecommendation = useCallback(async (recommendationId: string) => {
    if (!recommendation || !currentWeek || !nextWeek) {
      console.error("Cannot accept recommendation: missing data");
      return;
    }

    console.log(`\n✨ Accepting recommendation ${recommendationId}...`);
    console.log(`📊 Matched workouts count: ${matchedWorkouts.length}`);
    console.log(`📊 Matched workouts data:`, matchedWorkouts.map(mw => ({
      day: mw.day.dayName,
      status: mw.status,
      actualDistance: mw.aggregatedStats?.totalDistance || mw.actual?.[0]?.distance,
      plannedDistance: mw.day.workout?.distance
    })));

    try {
      // Apply recommendation to training plan
      console.log(`🔧 Calling applyRecommendation...`);
      const { updatedCurrentWeek, updatedNextWeek } = applyRecommendation(
        currentWeek,
        nextWeek,
        recommendation,
        matchedWorkouts
      );

      console.log(`🔧 Updated current week days:`, updatedCurrentWeek.days.map(d => ({
        day: d.dayName,
        distance: d.workout?.distance,
        type: d.workout?.type
      })));
      console.log(`🔧 Updated current week total: ${updatedCurrentWeek.totalMiles}mi`);
      console.log(`🔧 Updated next week total: ${updatedNextWeek.totalMiles}mi`);

      // Call parent to update training plan
      console.log(`💾 Calling onApplyRecommendation to save...`);
      onApplyRecommendation(updatedCurrentWeek, updatedNextWeek);

      // Mark recommendation as accepted in localStorage
      const acceptedRecsStr = localStorage.getItem("acceptedRecommendations");
      const acceptedRecs = acceptedRecsStr
        ? new Set<number>(JSON.parse(acceptedRecsStr))
        : new Set<number>();
      acceptedRecs.add(currentWeek.weekNumber);
      localStorage.setItem(
        "acceptedRecommendations",
        JSON.stringify(Array.from(acceptedRecs))
      );

      // Store the full recommendation data for display
      const appliedRecsStr = localStorage.getItem("appliedRecommendations");
      const appliedRecs = appliedRecsStr ? JSON.parse(appliedRecsStr) : {};
      appliedRecs[currentWeek.weekNumber] = recommendation;
      localStorage.setItem("appliedRecommendations", JSON.stringify(appliedRecs));

      // ✅ Phase 2: Set adjustment flag in localStorage to prevent double adjustments
      setAdjustmentFlag(planId, nextWeek.weekNumber, true);

      console.log(`✅ Recommendation ${recommendationId} accepted and saved for week ${currentWeek.weekNumber}`);

      // Show success notification
      setShowModal(false);
      setShowSuccessNotification(true);
    } catch (error) {
      console.error("Failed to accept recommendation:", error);
      throw error;
    }
  }, [recommendation, currentWeek, nextWeek, matchedWorkouts, onApplyRecommendation]);

  // Handle dismissing recommendation
  const handleDismissRecommendation = useCallback(() => {
    console.log(`❌ Recommendation dismissed for week ${currentWeek?.weekNumber}`);
    setShowModal(false);
    setRecommendation(null);
  }, [currentWeek]);

  // Handle dismissing success notification
  const handleDismissSuccess = useCallback(() => {
    setShowSuccessNotification(false);
  }, []);

  return {
    recommendation,
    showModal,
    showSuccessNotification,
    matchedWorkouts,
    handleAcceptRecommendation,
    handleDismissRecommendation,
    handleDismissSuccess,
  };
}
