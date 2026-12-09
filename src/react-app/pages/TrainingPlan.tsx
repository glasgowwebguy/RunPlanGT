import { useState, useEffect } from "react";
import {
  ArrowLeft,
  Download,
  FileText,
  Calendar,
  Grid3x3,
  ChevronLeft,
  ChevronRight,
  Clock,
  TrendingUp,
  Pencil,
  X,
  Check,
  Heart,
} from "lucide-react";
import { Link, useNavigate } from "react-router";
import { format, parseISO, differenceInDays } from "date-fns";
import { auth } from "@/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { useTrainingPlan } from "@/react-app/hooks/useTrainingPlan";
import { exportToPDF, exportToCSV } from "@/react-app/utils/exportUtils";
import { exportToICalendar } from "@/react-app/utils/calendarUtils";
import { exportPlanToFile } from "@/react-app/utils/planBackupUtils";
import CoachReviewButton from "@/react-app/components/CoachReview/CoachReviewButton";
import StravaConnectionButton from "@/react-app/components/Strava/StravaConnectionButton";
import StravaActivitiesList from "@/react-app/components/Strava/StravaActivitiesList";
import ThemeSelector from "@/react-app/components/ThemeSelector";
import UnitsToggle from "@/react-app/components/UnitsToggle";
import WeekOverview from "@/react-app/components/WeekOverview";
import WeekDetail from "@/react-app/components/WeekDetail";
import { useUnits } from "@/react-app/hooks/useUnits";
import { formatDistance, getUnitLabel } from "@/react-app/utils/unitConversion";
import { useAdaptiveRecommendations } from "@/react-app/hooks/useAdaptiveRecommendations";
import { useLiveStravaSync } from "@/react-app/hooks/useLiveStravaSync";
import RecommendationModal from "@/react-app/components/RecommendationModal";
import RecommendationSuccessNotification from "@/react-app/components/RecommendationSuccessNotification";
import EnhancedWeeklySummaryCard from "@/react-app/components/Strava/EnhancedWeeklySummaryCard";
import EnhancedRecommendationSummary from "@/react-app/components/EnhancedRecommendationSummary";
import WeeklyTrendVisualization from "@/react-app/components/WeeklyTrendVisualization";
import TrainingLoadIndicator from "@/react-app/components/TrainingLoadIndicator";
import BaselineComparisonCard from "@/react-app/components/BaselineComparisonCard";
import { calculateTrainingLoadFromActivities } from "@/react-app/utils/trainingLoadAnalysis";
import { loadBaseline, compareToBaseline, calculateBaseline, saveBaseline } from "@/react-app/utils/historicalBaseline";
import { calculateZoneTRIMPFromAverage } from "@/react-app/utils/activityFeatures";
import { getApiBaseUrl } from "../utils/apiConfig";

/**
 * Helper function to check if an activity's date falls within a week range
 * Uses date-only comparison with local timezone to avoid day misalignment
 *
 * @param activity - Strava activity object with start_date and start_date_local
 * @param weekStart - ISO string like "2024-08-18"
 * @param weekEnd - ISO string like "2024-08-24"
 * @returns true if activity date (ignoring time) falls within week range
 */
function isActivityInWeek(activity: any, weekStart: string, weekEnd: string): boolean {
  // ⭐ FIX: Use start_date_local (athlete's timezone) instead of start_date (UTC)
  // This prevents activities from appearing on wrong day due to timezone offset
  const activityStartDate = activity.start_date_local || activity.start_date;

  // Extract date-only parts (YYYY-MM-DD) from ISO strings
  const activityDate = activityStartDate.split('T')[0];
  const startDate = weekStart.split('T')[0];
  const endDate = weekEnd.split('T')[0];

  // Compare as strings (YYYY-MM-DD format allows lexicographic comparison)
  return activityDate >= startDate && activityDate <= endDate;
}

export default function TrainingPlan() {
  const navigate = useNavigate();
  const { trainingPlan, updateWorkout, saveTrainingPlan } = useTrainingPlan();
  const { unit } = useUnits();
  const [selectedWeek, setSelectedWeek] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<
    "overview" | "week-by-week" | "all-weeks"
  >("overview");
  const [currentWeekIndex, setCurrentWeekIndex] = useState(0);
  const [graphHoverWeek, setGraphHoverWeek] = useState<number | null>(null);
  const [stravaActivities, setStravaActivities] = useState<any[]>([]);
  const [isStravaConnected, setIsStravaConnected] = useState(false);
  const [stravaMaxHR, setStravaMaxHR] = useState<number | null>(null);

  // User Max HR Override - persisted in localStorage
  const [userMaxHROverride, setUserMaxHROverride] = useState<number | null>(() => {
    const stored = localStorage.getItem("userMaxHROverride");
    return stored ? parseInt(stored, 10) : null;
  });
  const [isEditingMaxHR, setIsEditingMaxHR] = useState(false);
  const [tempMaxHR, setTempMaxHR] = useState<string>("");

  // User Resting HR - persisted in localStorage (for Karvonen formula)
  const [userRestingHR, setUserRestingHR] = useState<number | null>(() => {
    const stored = localStorage.getItem("userRestingHR");
    return stored ? parseInt(stored, 10) : null;
  });
  const [isEditingRestingHR, setIsEditingRestingHR] = useState(false);
  const [tempRestingHR, setTempRestingHR] = useState<string>("");

  // HR Settings Version - increments when Max HR or Resting HR changes to force refresh
  const [hrSettingsVersion, setHrSettingsVersion] = useState(0);

  // Auth state management
  const [user, setUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);

  // Connection check caching (1 minute TTL)
  const [lastCheckTime, setLastCheckTime] = useState(0);
  const CHECK_INTERVAL = 60000; // 1 minute
  const [showDebugInfo, setShowDebugInfo] = useState(() => {
    // Load from localStorage on mount
    const stored = localStorage.getItem("showDebugInfo");
    return stored ? JSON.parse(stored) : false;
  });
  const [acceptedRecommendations, setAcceptedRecommendations] = useState<
    Set<number>
  >(() => {
    // Load from localStorage on mount
    const stored = localStorage.getItem("acceptedRecommendations");
    return stored ? new Set(JSON.parse(stored)) : new Set();
  });

  // Load applied recommendations from localStorage
  const [appliedRecommendations, setAppliedRecommendations] = useState<
    Record<number, any>
  >(() => {
    const stored = localStorage.getItem("appliedRecommendations");
    return stored ? JSON.parse(stored) : {};
  });

  // Live Strava Sync - Automatically updates ALL weeks with Strava data
  const liveSyncedPlan = useLiveStravaSync(trainingPlan, stravaActivities);

  // Get the selected week data from the live-synced plan
  const selectedWeekData = selectedWeek !== null && liveSyncedPlan
    ? liveSyncedPlan.weeks.find(w => w.weekNumber === selectedWeek) || null
    : null;

  const nextWeekData = selectedWeek !== null && liveSyncedPlan
    ? liveSyncedPlan.weeks.find(w => w.weekNumber === selectedWeek + 1) || null
    : null;

  // Adaptive Recommendations Hook
  const {
    recommendation,
    matchedWorkouts,
    showModal,
    showSuccessNotification,
    handleAcceptRecommendation,
    handleDismissRecommendation,
    handleDismissSuccess,
  } = useAdaptiveRecommendations({
    planId: trainingPlan?.id || 'default-plan', // ✨ Use plan ID for localStorage keys
    currentWeek: selectedWeekData, // Use live-synced version
    nextWeek: nextWeekData, // Use live-synced version
    allWeeks: (liveSyncedPlan || trainingPlan)?.weeks || [], // ✨ Pass all weeks to determine current week
    stravaActivities: stravaActivities,
    onApplyRecommendation: (updatedCurrentWeek, updatedNextWeek) => {
      if (!liveSyncedPlan) {
        console.error("❌ No training plan to update!");
        return;
      }

      console.log(`💾 TrainingPlan: Saving live-synced current week ${updatedCurrentWeek.weekNumber} and adjusted next week ${updatedNextWeek.weekNumber}`);
      console.log(`💾 Current week total: ${updatedCurrentWeek.totalMiles}mi (live-synced)`);
      console.log(`💾 Next week new total: ${updatedNextWeek.totalMiles}mi (adjusted)`);

      // Use liveSyncedPlan as base to preserve all live updates across all weeks
      const updatedWeeks = liveSyncedPlan.weeks.map(week => {
        if (week.weekNumber === updatedCurrentWeek.weekNumber) {
          console.log(`  ✅ Saving live-synced week ${week.weekNumber}`);
          return updatedCurrentWeek;
        }
        if (week.weekNumber === updatedNextWeek.weekNumber) {
          console.log(`  ✅ Saving adjusted week ${week.weekNumber}`);
          return updatedNextWeek;
        }
        return week; // Keep live-synced versions of other weeks
      });

      const updatedPlan = { ...liveSyncedPlan, weeks: updatedWeeks };
      console.log(`💾 Saving updated plan to localStorage...`);
      saveTrainingPlan(updatedPlan);
      console.log(`✅ Plan saved successfully!`);
    },
  });

  // Apply adaptive training adjustment to a week
  const applyAdaptiveAdjustment = (
    weekNumber: number,
    adjustmentPercent: number,
    reason: string
  ) => {
    if (!trainingPlan) return;

    const adjustmentFactor = 1 + adjustmentPercent / 100;

    const updatedWeeks = trainingPlan.weeks.map((week) => {
      if (week.weekNumber !== weekNumber) return week;

      // Adjust each workout's distance
      const adjustedDays = week.days.map((day) => {
        if (!day.workout || !day.workout.distance) return day;

        const adjustedDistance =
          Math.round(day.workout.distance * adjustmentFactor * 10) / 10;

        return {
          ...day,
          workout: {
            ...day.workout,
            distance: adjustedDistance,
          },
        };
      });

      // Calculate new total mileage
      const newTotalMiles = adjustedDays.reduce((sum, day) => {
        return sum + (day.workout?.distance || 0);
      }, 0);

      return {
        ...week,
        days: adjustedDays,
        totalMiles: Math.round(newTotalMiles * 10) / 10,
      };
    });

    const updatedPlan = {
      ...trainingPlan,
      weeks: updatedWeeks,
    };

    saveTrainingPlan(updatedPlan);

    // Mark this week as having an accepted recommendation
    const newAccepted = new Set(acceptedRecommendations);
    newAccepted.add(weekNumber);
    setAcceptedRecommendations(newAccepted);
    localStorage.setItem(
      "acceptedRecommendations",
      JSON.stringify(Array.from(newAccepted))
    );

    alert(
      `✅ Week ${weekNumber} adjusted by ${
        adjustmentPercent > 0 ? "+" : ""
      }${adjustmentPercent}%\n\n${reason}`
    );
  };

  useEffect(() => {
    if (!trainingPlan) {
      navigate("/");
    }
  }, [trainingPlan, navigate]);

  // ✨ Fetch Strava activities for ENTIRE training plan (not just selected week)
  useEffect(() => {
    const fetchAllActivities = async () => {
      // ✅ Guard: Wait for auth
      if (authLoading) {
        console.log("⏳ [All Activities] Waiting for auth...");
        return;
      }

      // ✅ Guard: Check authenticated user
      if (!user?.uid) {
        console.log("🚫 [All Activities] No authenticated user");
        return;
      }

      // ✅ Guard: Check Strava connection
      if (!isStravaConnected) {
        console.log("🚫 [All Activities] Strava not connected");
        return;
      }

      if (!trainingPlan) {
        return;
      }

      try {
        // ✨ FIX: Fetch activities for Training Load (last 42 days) AND plan period
        const today = new Date();
        const planStart = new Date(trainingPlan.weeks[0].startDate);
        const planEnd = new Date(trainingPlan.weeks[trainingPlan.weeks.length - 1].endDate);

        // Calculate 42 days ago for Training Load calculation (CTL needs 42-day history)
        const fortyTwoDaysAgo = new Date(today);
        fortyTwoDaysAgo.setDate(fortyTwoDaysAgo.getDate() - 42);

        // Fetch from the EARLIER of: plan start OR 42 days ago
        // This ensures we always have Training Load data even for future-dated plans
        const fetchStart = planStart < fortyTwoDaysAgo ? planStart : fortyTwoDaysAgo;

        // Only fetch up to today (don't fetch future activities)
        const fetchEnd = planEnd > today ? today : planEnd;

        // Skip fetch if the result would be an empty range (shouldn't happen now)
        if (fetchStart > fetchEnd) {
          console.log("⚠️ [All Activities] No historical data to fetch yet");
          return;
        }

        console.log(`📡 [All Activities] Fetching activities: ${fetchStart.toISOString().split('T')[0]} to ${fetchEnd.toISOString().split('T')[0]} (includes 42-day history for Training Load)`);

        const response = await fetch(
          `${getApiBaseUrl()}/api/strava/sync`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              userId: user.uid,
              weekStart: fetchStart.toISOString().split('T')[0],
              weekEnd: fetchEnd.toISOString().split('T')[0],
            }),
          }
        );

        if (!response.ok) {
          console.error("❌ [All Activities] Failed to fetch:", response.statusText);
          return;
        }

        const data = await response.json();
        const activities = data.activities || [];

        console.log(`✅ [All Activities] Fetched ${activities.length} activities for entire plan`);
        setStravaActivities(activities);
      } catch (error) {
        console.error("❌ [All Activities] Error fetching activities:", error);
      }
    };

    fetchAllActivities();
  }, [isStravaConnected, trainingPlan, user?.uid, authLoading]); // ✨ Removed selectedWeek dependency

  // 📊 Calculate and save baseline when Strava activities are loaded
  useEffect(() => {
    const calculateAndSaveBaseline = async () => {
      if (!isStravaConnected || !user?.uid || stravaActivities.length === 0) {
        return;
      }

      // Check if baseline exists AND is fresh (less than 2 weeks old)
      const lastCalculated = localStorage.getItem('baselineTimestamp');
      const existingBaseline = localStorage.getItem('runnerBaseline');

      // Only skip if BOTH timestamp is recent AND baseline data actually exists
      if (lastCalculated && existingBaseline) {
        const daysSince = (Date.now() - new Date(lastCalculated).getTime()) / (1000 * 60 * 60 * 24);
        if (daysSince < 14) {
          console.log('📊 Baseline still fresh, skipping calculation');
          return;
        }
      }

      // Calculate baseline from activities
      const runActivities = stravaActivities.filter((a: any) => a.type === 'Run');
      if (runActivities.length < 10) {
        console.log('📊 Not enough activities yet for baseline (need 10+)');
        return;
      }

      try {
        console.log(`📊 Calculating baseline from ${runActivities.length} activities...`);
        const baseline = await calculateBaseline(runActivities, user.uid, 12);
        saveBaseline(baseline); // ✅ Save to localStorage so it persists
        console.log(`✅ Baseline calculated and saved: ${baseline.avgWeeklyMiles.toFixed(1)} mi/week, ${baseline.fitnessLevel} level`);
      } catch (error) {
        console.error('❌ Error calculating baseline:', error);
      }
    };

    calculateAndSaveBaseline();
  }, [stravaActivities, isStravaConnected, user?.uid]);

  // 🔐 AUTH LISTENER - Initialize user state before any Strava operations
  useEffect(() => {
    console.log("🔐 [TrainingPlan] Setting up auth listener...");
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      console.log("🔐 [TrainingPlan] Auth state changed:", currentUser?.uid || "no user");
      setUser(currentUser);
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Reload applied recommendations when a new one is accepted
  useEffect(() => {
    const stored = localStorage.getItem("appliedRecommendations");
    if (stored) {
      setAppliedRecommendations(JSON.parse(stored));
    }
  }, [showSuccessNotification]);

  // Check Strava connection status and fetch max HR (WITH CACHING)
  useEffect(() => {
    const checkStravaStatus = async () => {
      // ✅ Wait for auth to be ready
      if (authLoading) {
        console.log("⏳ [Strava Status Check] Waiting for auth to initialize...");
        return;
      }

      if (!user?.uid) {
        console.log("🚫 [Strava Status Check] No authenticated user, skipping check");
        return;
      }

      // ✅ Check cache - only fetch if cache expired
      const now = Date.now();
      if (now - lastCheckTime < CHECK_INTERVAL) {
        console.log(`⚡ [Strava Status Check] Using cached result (${Math.round((CHECK_INTERVAL - (now - lastCheckTime)) / 1000)}s remaining)`);
        return;
      }

      try {
        console.log("📡 [Strava Status Check] Fetching status from API...");
        const response = await fetch(
          `${getApiBaseUrl()}/api/strava/status?userId=${user.uid}`
        );
        const data = await response.json();
        console.log("✅ [Strava Status Check] Response:", data);
        setIsStravaConnected(data.connected || false);

        // ✅ Update cache timestamp
        setLastCheckTime(Date.now());

        // If connected, fetch max HR from past 3 months
        if (data.connected) {
          fetchStravaMaxHR(user.uid);
        }
      } catch (error) {
        console.error("❌ [Strava Status Check] Error:", error);
      }
    };

    const fetchStravaMaxHR = async (userId: string) => {
      try {
        console.log(
          "[Strava Max HR] Fetching activities from past 3 months..."
        );

        // Calculate date range (3 months ago to today)
        const today = new Date();
        const threeMonthsAgo = new Date();
        threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

        const weekStart = threeMonthsAgo.toISOString().split("T")[0];
        const weekEnd = today.toISOString().split("T")[0];

        console.log("[Strava Max HR] Date range:", weekStart, "to", weekEnd);

        // Use the correct /api/strava/sync endpoint
        const url = `${getApiBaseUrl()}/api/strava/sync`;
        console.log("[Strava Max HR] Fetching from:", url);

        const response = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            userId,
            weekStart,
            weekEnd,
          }),
        });

        console.log("[Strava Max HR] Response status:", response.status);

        if (!response.ok) {
          const errorText = await response.text();
          console.error(
            "[Strava Max HR] Failed to fetch activities:",
            errorText
          );
          return;
        }

        const data = await response.json();
        console.log("[Strava Max HR] Response data:", data);

        const activities = data.activities || [];
        console.log("[Strava Max HR] Activities count:", activities.length);

        // Log activities with heart rate
        const activitiesWithHR = activities.filter((a: any) => a.max_heartrate);
        console.log(
          "[Strava Max HR] Activities with HR data:",
          activitiesWithHR.length
        );

        if (activitiesWithHR.length > 0) {
          console.log(
            "[Strava Max HR] Sample HR values:",
            activitiesWithHR.slice(0, 3).map((a: any) => a.max_heartrate)
          );
        }

        // Find maximum heart rate
        const maxHR = activities.reduce((max: number, activity: any) => {
          if (activity.max_heartrate && activity.max_heartrate > max) {
            return activity.max_heartrate;
          }
          return max;
        }, 0);

        console.log("[Strava Max HR] Calculated max HR:", maxHR);

        if (maxHR > 0) {
          console.log("[Strava Max HR] Setting max HR state:", maxHR);
          setStravaMaxHR(Math.round(maxHR));
        } else {
          console.warn(
            "[Strava Max HR] No activities with heart rate data found"
          );
        }
      } catch (error) {
        console.error("[Strava Max HR] Error fetching max HR:", error);
      }
    };

    checkStravaStatus();
  }, [user?.uid, authLoading, lastCheckTime]); // Re-check when auth changes or cache expires

  if (!trainingPlan) {
    return null;
  }

  // Calculate heart rate zones using Karvonen formula (matches adaptive training zones)
  const calculateHeartRateZones = (
    maxHeartRate: number,
    restingHeartRate: number = 60
  ) => {
    const hrReserve = maxHeartRate - restingHeartRate;

    return {
      Zone1: {
        range: `${Math.round(restingHeartRate + hrReserve * 0.5)}-${Math.round(
          restingHeartRate + hrReserve * 0.6
        )}`,
        name: "Active Recovery",
        description: "Very easy, conversational pace",
      },
      Zone2: {
        range: `${Math.round(restingHeartRate + hrReserve * 0.6)}-${Math.round(
          restingHeartRate + hrReserve * 0.7
        )}`,
        name: "Base/Aerobic",
        description: "Easy, comfortable pace",
      },
      Zone3: {
        range: `${Math.round(restingHeartRate + hrReserve * 0.7)}-${Math.round(
          restingHeartRate + hrReserve * 0.8
        )}`,
        name: "Tempo",
        description: "Moderately hard, sustainable pace",
      },
      Zone4: {
        range: `${Math.round(restingHeartRate + hrReserve * 0.8)}-${Math.round(
          restingHeartRate + hrReserve * 0.9
        )}`,
        name: "Lactate Threshold",
        description: "Hard, race pace effort",
      },
      Zone5: {
        range: `${Math.round(restingHeartRate + hrReserve * 0.9)}-${Math.round(
          maxHeartRate
        )}`,
        name: "VO2 Max",
        description: "Very hard, maximum effort",
      },
    };
  };

  // Priority: User override > Strava max HR > Plan's max HR
  const effectiveMaxHR =
    userMaxHROverride || (isStravaConnected && stravaMaxHR ? stravaMaxHR : trainingPlan.maxHeartRate);

  // Handler to save Max HR override
  const handleSaveMaxHR = () => {
    const newMaxHR = parseInt(tempMaxHR, 10);
    if (newMaxHR >= 100 && newMaxHR <= 250) {
      setUserMaxHROverride(newMaxHR);
      localStorage.setItem("userMaxHROverride", newMaxHR.toString());
      setIsEditingMaxHR(false);
      setHrSettingsVersion(v => v + 1); // Force refresh of dependent components
      console.log(`✅ Max HR updated to ${newMaxHR} bpm`);
    }
  };

  // Handler to clear Max HR override (revert to automatic)
  const handleClearMaxHROverride = () => {
    setUserMaxHROverride(null);
    localStorage.removeItem("userMaxHROverride");
    setIsEditingMaxHR(false);
    setHrSettingsVersion(v => v + 1); // Force refresh of dependent components
    console.log("✅ Max HR override cleared, using automatic detection");
  };

  // Handler to save Resting HR
  const handleSaveRestingHR = () => {
    const newRestingHR = parseInt(tempRestingHR, 10);
    if (newRestingHR >= 30 && newRestingHR <= 100) {
      setUserRestingHR(newRestingHR);
      localStorage.setItem("userRestingHR", newRestingHR.toString());
      setIsEditingRestingHR(false);
      setHrSettingsVersion(v => v + 1); // Force refresh of dependent components
      console.log(`✅ Resting HR updated to ${newRestingHR} bpm`);
    }
  };

  // Handler to clear Resting HR (revert to default 60)
  const handleClearRestingHR = () => {
    setUserRestingHR(null);
    localStorage.removeItem("userRestingHR");
    setIsEditingRestingHR(false);
    setHrSettingsVersion(v => v + 1); // Force refresh of dependent components
    console.log("✅ Resting HR cleared, using default (60 bpm)");
  };

  // Effective Resting HR: User setting or default 60
  const effectiveRestingHR = userRestingHR || 60;

  const heartRateZones = calculateHeartRateZones(effectiveMaxHR, effectiveRestingHR);

  // Workout Type Legend Data with gradients
  const workoutTypes = [
    {
      value: "EasyRun",
      label: "Easy Run",
      gradient: "bg-gradient-to-br from-green-400 via-green-500 to-green-600",
      description: "Build aerobic base",
    },
    {
      value: "TempoRun",
      label: "Tempo Run",
      gradient:
        "bg-gradient-to-br from-yellow-400 via-orange-400 to-orange-500",
      description: "Lactate threshold",
    },
    {
      value: "Intervals",
      label: "Intervals",
      gradient: "bg-gradient-to-br from-orange-500 via-red-500 to-red-600",
      description: "High-intensity",
    },
    {
      value: "HillRepeats",
      label: "Hill Repeats",
      gradient: "bg-gradient-to-br from-green-600 via-green-700 to-green-800",
      description: "Strength & power",
    },
    {
      value: "LongRun",
      label: "Long Run",
      gradient:
        "bg-gradient-to-br from-purple-500 via-purple-600 to-purple-700",
      description: "Endurance builder",
    },
    {
      value: "Rest",
      label: "Rest",
      gradient: "bg-gradient-to-br from-gray-400 via-gray-500 to-gray-600",
      description: "Recovery day",
    },
    {
      value: "CrossTraining",
      label: "Cross Training",
      gradient: "bg-gradient-to-br from-cyan-500 via-teal-600 to-teal-700",
      description: "Alternative activity",
    },
  ];

  return (
    <div className="min-h-screen gradient-bg">
      <header className="flex items-center justify-between p-6">
        <Link
          to="/"
          className="flex items-center gap-3 text-secondary hover:text-primary transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          Back
        </Link>

        <div className="flex items-center gap-4">
          <UnitsToggle />
          <StravaConnectionButton />
          <CoachReviewButton trainingPlan={trainingPlan} />
          <button
            onClick={() =>
              exportPlanToFile(trainingPlan, stravaMaxHR || undefined)
            }
            className="flex items-center gap-2 px-4 py-2 bg-green-600 border border-green-500 rounded-xl hover:bg-green-700 text-white transition-colors"
            title="Save plan as file for offline use"
          >
            <Download className="w-4 h-4" />
            Save Plan
          </button>
          <button
            onClick={() => exportToICalendar(trainingPlan)}
            className="flex items-center gap-2 px-4 py-2 bg-secondary border border-custom rounded-xl hover:bg-card transition-colors"
            title="Export to Calendar (iCal, Google Calendar, Outlook)"
          >
            <Calendar className="w-4 h-4" />
            Calendar
          </button>
          <button
            onClick={() => exportToCSV(trainingPlan, stravaMaxHR || undefined)}
            className="flex items-center gap-2 px-4 py-2 bg-secondary border border-custom rounded-xl hover:bg-card transition-colors"
          >
            <FileText className="w-4 h-4" />
            CSV
          </button>
          <button
            onClick={() => exportToPDF(trainingPlan, stravaMaxHR || undefined)}
            className="flex items-center gap-2 accent px-4 py-2 rounded-xl text-white hover:accent-hover transition-colors"
          >
            <Download className="w-4 h-4" />
            PDF
          </button>
          <ThemeSelector
            isStravaConnected={isStravaConnected}
            showDebugInfo={showDebugInfo}
            onToggleDebugInfo={(show) => {
              setShowDebugInfo(show);
              localStorage.setItem("showDebugInfo", JSON.stringify(show));
            }}
          />
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 pb-8">
        {/* Plan Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">{trainingPlan.name}</h1>
          <div className="flex items-center gap-6 text-secondary">
            <span className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              {format(parseISO(trainingPlan.raceDate), "PPP")}
            </span>
            <span>
              {trainingPlan.raceDistance} • Peak:{" "}
              {formatDistance(
                Math.max(...trainingPlan.weeks.map((w) => w.totalMiles)),
                unit
              )}{" "}
              per week
            </span>
            {/* Max HR with inline edit */}
            <span className="inline-flex items-center gap-1">
              {isEditingMaxHR ? (
                <span className="inline-flex items-center gap-1 bg-gray-800/50 rounded-lg px-2 py-1">
                  <Heart className="w-4 h-4 text-red-400" />
                  <input
                    type="number"
                    value={tempMaxHR}
                    onChange={(e) => setTempMaxHR(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleSaveMaxHR();
                      if (e.key === "Escape") setIsEditingMaxHR(false);
                    }}
                    className="w-16 bg-gray-700 text-white text-center rounded px-1 py-0.5 text-sm border border-gray-600 focus:border-blue-500 focus:outline-none"
                    min={100}
                    max={250}
                    autoFocus
                  />
                  <span className="text-sm">bpm</span>
                  <button
                    onClick={handleSaveMaxHR}
                    className="p-1 text-green-400 hover:text-green-300 hover:bg-green-900/30 rounded"
                    title="Save"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setIsEditingMaxHR(false)}
                    className="p-1 text-gray-400 hover:text-gray-300 hover:bg-gray-700 rounded"
                    title="Cancel"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  {userMaxHROverride && (
                    <button
                      onClick={handleClearMaxHROverride}
                      className="text-xs text-orange-400 hover:text-orange-300 ml-1"
                      title="Clear override and use automatic detection"
                    >
                      Reset
                    </button>
                  )}
                </span>
              ) : (
                <button
                  onClick={() => {
                    setTempMaxHR(effectiveMaxHR.toString());
                    setIsEditingMaxHR(true);
                  }}
                  className="inline-flex items-center gap-1 hover:bg-gray-700/50 rounded-lg px-2 py-1 transition-colors group"
                  title="Click to edit Max HR"
                >
                  <span>❤️ Max HR: {effectiveMaxHR} bpm</span>
                  {userMaxHROverride && (
                    <span className="text-xs text-blue-400">(custom)</span>
                  )}
                  {!userMaxHROverride && isStravaConnected && stravaMaxHR && (
                    <span className="text-xs text-green-400">(Strava)</span>
                  )}
                  <Pencil className="w-3 h-3 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                </button>
              )}
            </span>
            {/* Resting HR with inline edit */}
            <span className="inline-flex items-center gap-1">
              {isEditingRestingHR ? (
                <span className="inline-flex items-center gap-1 bg-gray-800/50 rounded-lg px-2 py-1">
                  <span className="text-sm">💤 Rest HR:</span>
                  <input
                    type="number"
                    value={tempRestingHR}
                    onChange={(e) => setTempRestingHR(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleSaveRestingHR();
                      if (e.key === "Escape") setIsEditingRestingHR(false);
                    }}
                    className="w-14 bg-gray-700 text-white text-center rounded px-1 py-0.5 text-sm border border-gray-600 focus:border-blue-500 focus:outline-none"
                    min={30}
                    max={100}
                    autoFocus
                  />
                  <span className="text-sm">bpm</span>
                  <button
                    onClick={handleSaveRestingHR}
                    className="p-1 text-green-400 hover:text-green-300 hover:bg-green-900/30 rounded"
                    title="Save"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setIsEditingRestingHR(false)}
                    className="p-1 text-gray-400 hover:text-gray-300 hover:bg-gray-700 rounded"
                    title="Cancel"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  {userRestingHR && (
                    <button
                      onClick={handleClearRestingHR}
                      className="text-xs text-orange-400 hover:text-orange-300 ml-1"
                      title="Clear and use default (60 bpm)"
                    >
                      Reset
                    </button>
                  )}
                </span>
              ) : (
                <button
                  onClick={() => {
                    setTempRestingHR(effectiveRestingHR.toString());
                    setIsEditingRestingHR(true);
                  }}
                  className="inline-flex items-center gap-1 hover:bg-gray-700/50 rounded-lg px-2 py-1 transition-colors group"
                  title="Click to edit Resting HR (used for Karvonen HR zones)"
                >
                  <span>💤 Rest HR: {effectiveRestingHR} bpm</span>
                  {userRestingHR && (
                    <span className="text-xs text-blue-400">(custom)</span>
                  )}
                  {!userRestingHR && (
                    <span className="text-xs text-gray-400">(default)</span>
                  )}
                  <Pencil className="w-3 h-3 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                </button>
              )}
            </span>
            <span>• {trainingPlan.experienceLevel}</span>
          </div>
        </div>

        {/* Countdown and Mileage Graph */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {/* Race Day Countdown */}
          <div className="card-gradient rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <Clock className="w-6 h-6 accent" />
              <h3 className="text-xl font-bold">Race Day Countdown</h3>
            </div>

            {/* Orange background bar with dark progress overlay */}
            <div className="relative bg-gradient-to-r from-orange-400 via-orange-500 to-orange-600 rounded-xl overflow-hidden">
              {/* Dark progress overlay - sits on top of orange */}
              {(() => {
                const totalDays = 26 * 7; // 182 days for 26 weeks
                const daysRemaining = differenceInDays(
                  parseISO(trainingPlan.raceDate),
                  new Date()
                );
                const percentageComplete = Math.max(
                  0,
                  Math.min(100, ((totalDays - daysRemaining) / totalDays) * 100)
                );

                return (
                  <div className="absolute inset-0 overflow-hidden">
                    <div
                      className="h-full bg-black/40 transition-all duration-1000"
                      style={{ width: `${percentageComplete}%` }}
                    />
                  </div>
                );
              })()}

              {/* Content on top */}
              <div className="relative z-10 py-8 text-center">
                <div className="text-6xl font-bold text-white mb-2">
                  {differenceInDays(
                    parseISO(trainingPlan.raceDate),
                    new Date()
                  )}
                </div>
                <div className="text-lg text-white/90">days until race day</div>
                <div className="mt-4 text-sm text-white/80">
                  {format(
                    parseISO(trainingPlan.raceDate),
                    "EEEE, MMMM d, yyyy"
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Weekly Mileage Graph */}
          <div className="card-gradient rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <TrendingUp className="w-6 h-6 accent" />
              <h3 className="text-xl font-bold">Training Volume</h3>
              {graphHoverWeek !== null && (
                <div className="ml-auto text-sm font-medium accent">
                  Week {graphHoverWeek + 1}:{" "}
                  {formatDistance(
                    trainingPlan.weeks[graphHoverWeek].totalMiles,
                    unit
                  )}
                </div>
              )}
            </div>
            <div className="relative h-48">
              {/* Y-axis labels */}
              <div className="absolute left-0 top-0 bottom-8 flex flex-col justify-between text-xs text-secondary">
                <span>
                  {formatDistance(
                    Math.max(...trainingPlan.weeks.map((w) => w.totalMiles)),
                    unit
                  )}
                </span>
                <span>
                  {formatDistance(
                    Math.max(...trainingPlan.weeks.map((w) => w.totalMiles)) /
                      2,
                    unit
                  )}
                </span>
                <span>0</span>
              </div>

              {/* SVG Area Chart */}
              <div
                className="ml-12 h-full relative cursor-crosshair"
                onMouseMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const x = e.clientX - rect.left;
                  const weekIndex = Math.round(
                    (x / rect.width) * (trainingPlan.weeks.length - 1)
                  );
                  if (weekIndex >= 0 && weekIndex < trainingPlan.weeks.length) {
                    setGraphHoverWeek(weekIndex);
                  }
                }}
                onMouseLeave={() => setGraphHoverWeek(null)}
              >
                <svg
                  className="w-full h-full"
                  viewBox="0 0 520 180"
                  preserveAspectRatio="none"
                >
                  <defs>
                    <linearGradient
                      id="areaGradient"
                      x1="0%"
                      y1="0%"
                      x2="0%"
                      y2="100%"
                    >
                      <stop
                        offset="0%"
                        className="text-accent"
                        stopColor="currentColor"
                        stopOpacity="0.3"
                      />
                      <stop
                        offset="100%"
                        className="text-accent"
                        stopColor="currentColor"
                        stopOpacity="0.05"
                      />
                    </linearGradient>
                  </defs>

                  {/* Area fill */}
                  <path
                    d={(() => {
                      const maxMiles = Math.max(
                        ...trainingPlan.weeks.map((w) => w.totalMiles)
                      );
                      const width = 520;
                      const height = 180;
                      const maxIndex = trainingPlan.weeks.length - 1;
                      const points = trainingPlan.weeks.map((week, index) => {
                        const x = (index / maxIndex) * width;
                        const y =
                          height - (week.totalMiles / maxMiles) * height;
                        return `${x},${y}`;
                      });

                      return `M 0,${height} L ${points.join(
                        " L "
                      )} L ${width},${height} Z`;
                    })()}
                    fill="url(#areaGradient)"
                  />

                  {/* Line stroke */}
                  <path
                    d={(() => {
                      const maxMiles = Math.max(
                        ...trainingPlan.weeks.map((w) => w.totalMiles)
                      );
                      const width = 520;
                      const height = 180;
                      const maxIndex = trainingPlan.weeks.length - 1;
                      const points = trainingPlan.weeks.map((week, index) => {
                        const x = (index / maxIndex) * width;
                        const y =
                          height - (week.totalMiles / maxMiles) * height;
                        return `${x},${y}`;
                      });

                      return `M ${points.join(" L ")}`;
                    })()}
                    fill="none"
                    className="text-accent"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Data points */}
                  {trainingPlan.weeks.map((week, index) => {
                    const maxMiles = Math.max(
                      ...trainingPlan.weeks.map((w) => w.totalMiles)
                    );
                    const width = 520;
                    const height = 180;
                    const maxIndex = trainingPlan.weeks.length - 1;
                    const x = (index / maxIndex) * width;
                    const y = height - (week.totalMiles / maxMiles) * height;

                    return (
                      <circle
                        key={week.weekNumber}
                        cx={x}
                        cy={y}
                        r="4"
                        className="text-accent"
                        fill="currentColor"
                      >
                        <title>{`Week ${week.weekNumber}: ${formatDistance(
                          week.totalMiles,
                          unit
                        )}`}</title>
                      </circle>
                    );
                  })}

                  {/* Interactive vertical slider */}
                  {graphHoverWeek !== null && (
                    <line
                      x1={
                        (graphHoverWeek / (trainingPlan.weeks.length - 1)) * 520
                      }
                      y1="0"
                      x2={
                        (graphHoverWeek / (trainingPlan.weeks.length - 1)) * 520
                      }
                      y2="180"
                      stroke="#10b981"
                      strokeWidth="2"
                      strokeDasharray="4 4"
                      className="pointer-events-none"
                    />
                  )}
                </svg>
              </div>

              {/* X-axis labels */}
              <div className="ml-12 mt-2 flex justify-between text-xs text-secondary">
                <span>Week 1</span>
                <span>Week {Math.ceil(trainingPlan.weeks.length / 2)}</span>
                <span>Week {trainingPlan.weeks.length}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Heart Rate Zones */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold">Heart Rate Training Zones</h3>
            <div className="text-sm text-secondary flex flex-wrap items-center gap-4">
              {/* Max HR info */}
              {userMaxHROverride && (
                <span>
                  <span className="text-blue-400">⚙️ Max HR:</span>{" "}
                  <span className="font-bold text-primary">{userMaxHROverride} bpm</span>
                </span>
              )}
              {isStravaConnected && stravaMaxHR && (
                <span>
                  <span className="text-orange-500">📊 Strava Max:</span>{" "}
                  <span className={`font-bold ${userMaxHROverride ? 'text-secondary' : 'text-primary'}`}>
                    {stravaMaxHR} bpm
                  </span>
                </span>
              )}
              {/* Resting HR info */}
              <span>
                <span className="text-purple-400">💤 Resting HR:</span>{" "}
                <span className="font-bold text-primary">{effectiveRestingHR} bpm</span>
                {userRestingHR && <span className="text-xs text-blue-400 ml-1">(custom)</span>}
                {!userRestingHR && <span className="text-xs text-gray-400 ml-1">(default)</span>}
              </span>
              {/* Karvonen formula indicator */}
              <span className="text-xs text-gray-500">
                Using Karvonen formula
              </span>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {Object.entries(heartRateZones).map(([zone, info]) => (
              <div
                key={zone}
                className="card-gradient rounded-xl p-4 text-center"
              >
                <div className="text-sm font-medium text-secondary">{zone}</div>
                <div className="text-lg font-bold">{info.range}</div>
                <div className="text-sm font-medium">{info.name}</div>
                <div className="text-xs text-secondary mt-1">
                  {info.description}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Weekly Trend Visualization */}
        {isStravaConnected && stravaActivities.length > 0 && (() => {
          // Prepare week data for trend visualization
          const completedWeeksData = (liveSyncedPlan || trainingPlan).weeks
            .filter((week: any) => {
              // Check if week has any Strava activities
              const weekStart = new Date(week.startDate);
              const weekEnd = new Date(week.endDate);
              const weekActivities = stravaActivities.filter((activity: any) => {
                return activity.type === 'Run' && isActivityInWeek(activity, week.startDate, week.endDate);
              });
              return weekActivities.length > 0;
            })
            .map((week: any) => {
              const weekStart = new Date(week.startDate);
              const weekEnd = new Date(week.endDate);
              const weekActivities = stravaActivities.filter((activity: any) => {
                return activity.type === 'Run' && isActivityInWeek(activity, week.startDate, week.endDate);
              });

              // Calculate actual miles
              const actualMeters = weekActivities.reduce((sum: number, a: any) => sum + (a.distance || 0), 0);
              const actualMiles = actualMeters / 1609.34;

              // Calculate completion rate
              const plannedWorkouts = week.days.filter((d: any) => d.workout && d.workout.type !== 'Rest').length;
              const completionRate = plannedWorkouts > 0 ? weekActivities.length / plannedWorkouts : 0;

              // Calculate average heart rate
              const activitiesWithHR = weekActivities.filter((a: any) => a.average_heartrate);
              const avgHeartRate = activitiesWithHR.length > 0
                ? activitiesWithHR.reduce((sum: number, a: any) => sum + a.average_heartrate, 0) / activitiesWithHR.length
                : undefined;

              // ✨ Calculate zone-based TRIMP
              const calculateTRIMP = (activity: any) => {
                if (!activity.average_heartrate || !effectiveMaxHR) return 0;
                // Use new zone-based TRIMP calculation
                return calculateZoneTRIMPFromAverage(
                  activity.average_heartrate,
                  effectiveMaxHR,
                  activity.moving_time
                );
              };

              const activitiesWithTRIMP = weekActivities.map((a: any) => ({
                ...a,
                trimp: calculateTRIMP(a)
              }));

              const totalTRIMP = activitiesWithTRIMP.reduce((sum: number, a: any) => sum + a.trimp, 0);
              const avgTRIMP = weekActivities.length > 0 ? totalTRIMP / weekActivities.length : undefined;

              // Calculate elevation
              const totalElevation = weekActivities.reduce((sum: number, a: any) => sum + (a.total_elevation_gain || 0), 0);

              return {
                weekNumber: week.weekNumber,
                actualMiles,
                plannedMiles: week.totalMiles,
                completionRate,
                avgHeartRate,
                avgTRIMP,
                totalElevation
              };
            });

          return completedWeeksData.length >= 2 ? (
            <WeeklyTrendVisualization
              weeks={completedWeeksData}
              currentWeekNumber={(liveSyncedPlan || trainingPlan).weeks.findIndex((w: any) => {
                const weekStart = new Date(w.startDate);
                const today = new Date();
                return weekStart <= today && today <= new Date(w.endDate);
              }) + 1 || 1}
              unit={unit}
            />
          ) : null;
        })()}

        {/* Workout Type Legend */}
        <div className="mb-8">
          <h3 className="text-xl font-bold mb-4">Workout Map ( Legend )</h3>
          <div className="grid grid-cols-1 md:grid-cols-7 gap-4 mb-6">
            {workoutTypes.map((type) => (
              <div
                key={type.value}
                className={`${type.gradient} rounded-2xl p-6 relative overflow-hidden group hover:scale-105 transition-transform duration-300 cursor-pointer`}
              >
                {/* Decorative runner icon in background */}
                <div className="absolute bottom-2 right-2 opacity-20 text-white">
                  <svg
                    className="w-16 h-16"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path d="M13.49 5.48c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm-3.6 13.9l1-4.4 2.1 2v6h2v-7.5l-2.1-2 .6-3c1.3 1.5 3.3 2.5 5.5 2.5v-2c-1.9 0-3.5-1-4.3-2.4l-1-1.6c-.4-.6-1-1-1.7-1-.3 0-.5.1-.8.1l-5.2 2.2v4.7h2v-3.4l1.8-.7-1.6 8.1-4.9-1-.4 2 7 1.4z" />
                  </svg>
                </div>

                <div className="relative z-10">
                  <div className="text-white font-bold text-lg mb-1">
                    {type.label}
                  </div>
                  <div className="text-white/90 text-xs">
                    {type.description}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Debug Info - Toggleable */}
          {showDebugInfo && (
            <div className="mt-6 p-4 bg-yellow-100 dark:bg-yellow-900/20 rounded-xl border-2 border-yellow-500">
              <h4 className="font-bold text-yellow-900 dark:text-yellow-200 mb-2">
                🔍 Debug Info
              </h4>
              <div className="text-sm space-y-1">
                <p>
                  <strong>Strava Connected:</strong>{" "}
                  {isStravaConnected ? "✅ Yes" : "❌ No"}
                </p>
                <p>
                  <strong>User Authenticated:</strong>{" "}
                  {auth.currentUser ? "✅ Yes" : "❌ No"}
                </p>
                <p>
                  <strong>User ID:</strong> {auth.currentUser?.uid || "No user"}
                </p>
                <p>
                  <strong>View Mode:</strong> {viewMode}
                </p>
                <p>
                  <strong>Week:</strong>{" "}
                  {viewMode === "week-by-week"
                    ? (liveSyncedPlan || trainingPlan).weeks[currentWeekIndex].weekNumber
                    : selectedWeek || "Overview"}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* View Mode Toggle */}
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-bold">
            {viewMode === "overview"
              ? "Complete Plan Overview"
              : viewMode === "week-by-week"
              ? `Week ${(liveSyncedPlan || trainingPlan).weeks[currentWeekIndex].weekNumber} Details`
              : "All Weeks - Detailed View"}
          </h2>
          <div className="flex items-center gap-2 bg-secondary rounded-xl p-1">
            <button
              onClick={() => {
                setViewMode("overview");
                setSelectedWeek(null);
              }}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all text-sm ${
                viewMode === "overview"
                  ? "bg-accent text-white"
                  : "text-secondary hover:text-primary"
              }`}
            >
              <Grid3x3 className="w-4 h-4" />
              Overview
            </button>
            <button
              onClick={() => {
                setViewMode("all-weeks");
                setSelectedWeek(null);
              }}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all text-sm ${
                viewMode === "all-weeks"
                  ? "bg-accent text-white"
                  : "text-secondary hover:text-primary"
              }`}
            >
              <Calendar className="w-4 h-4" />
              All Weeks
            </button>
            <button
              onClick={() => {
                setViewMode("week-by-week");
                setSelectedWeek(null);
              }}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all text-sm ${
                viewMode === "week-by-week"
                  ? "bg-accent text-white"
                  : "text-secondary hover:text-primary"
              }`}
            >
              <ChevronRight className="w-4 h-4" />
              Navigate
            </button>
          </div>
        </div>

        {/* Overview Mode - Show all weeks */}
        {viewMode === "overview" && (
          <>
            {selectedWeek !== null && selectedWeekData && (
              <div className="mb-8">
                {/* Enhanced Weekly Summary Card with Strava Data */}
                {isStravaConnected && (() => {
                  const weekActivities = stravaActivities.filter((activity: any) => {
                    return activity.type === 'Run' && isActivityInWeek(activity, selectedWeekData.startDate, selectedWeekData.endDate);
                  });

                  if (weekActivities.length > 0) {
                    // Check if there's a recommendation for the next week
                    const hasRec = recommendation && nextWeekData && recommendation.weekNumber === selectedWeek;
                    const recType = hasRec ? (
                      recommendation.recommendation?.nextWeekAdjustment?.reductionPercent < 0 ? 'increase' :
                      recommendation.recommendation?.nextWeekAdjustment?.reductionPercent > 0 ? 'decrease' : 'maintain'
                    ) : null;

                    return (
                      <EnhancedWeeklySummaryCard
                        key={`summary-${selectedWeekData.weekNumber}-hr-v${hrSettingsVersion}`}
                        activities={weekActivities}
                        plannedWorkouts={selectedWeekData.days.filter((d: any) => d.workout && d.workout.type !== 'Rest').length}
                        plannedMiles={selectedWeekData.totalMiles}
                        weekNumber={selectedWeekData.weekNumber}
                        unit={unit}
                        targetHeartRate={trainingPlan.maxHeartRate * 0.7}
                        userMaxHR={effectiveMaxHR}
                        hasRecommendation={hasRec || false}
                        onShowRecommendation={() => {
                          // Scroll to recommendation modal
                          document.getElementById('recommendation-modal')?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        recommendationType={recType as any}
                        recommendationMessage={hasRec ? recommendation.recommendation.reasoning : undefined}
                        matchedWorkouts={matchedWorkouts}
                        showOnlyAdvancedMetrics={true}
                      />
                    );
                  }
                  return null;
                })()}

                {/* Training Load Indicator - ATL/CTL/TSB Analysis */}
                {isStravaConnected && (() => {
                  // Filter all activities (not just selected week) for cumulative load calculation
                  const runActivities = stravaActivities.filter((a: any) => a.type === 'Run');

                  // Need at least 7 days of activities for meaningful ATL/CTL/TSB
                  if (runActivities.length >= 7) {
                    try {
                      const loadMetrics = calculateTrainingLoadFromActivities(runActivities, effectiveMaxHR, effectiveRestingHR);
                      return (
                        <div className="mb-6" key={`training-load-hr-v${hrSettingsVersion}`}>
                          <TrainingLoadIndicator loadMetrics={loadMetrics} />
                        </div>
                      );
                    } catch (error) {
                      console.error('Error calculating training load:', error);
                      return null;
                    }
                  }
                  return null;
                })()}

                {/* Baseline Comparison Card - 12-week historical analysis */}
                {isStravaConnected && selectedWeekData && (() => {
                  const weekActivities = stravaActivities.filter((activity: any) => {
                    return activity.type === 'Run' && isActivityInWeek(activity, selectedWeekData.startDate, selectedWeekData.endDate);
                  });

                  // Calculate current week metrics
                  const currentWeekMeters = weekActivities.reduce((sum: number, a: any) => sum + (a.distance || 0), 0);
                  const currentWeekMiles = currentWeekMeters / 1609.34;
                  const currentWeekRuns = weekActivities.length;

                  // Load baseline (calculated async or from localStorage)
                  const baseline = loadBaseline();

                  // Calculate comparison if baseline exists
                  const comparison = baseline && currentWeekMiles > 0
                    ? compareToBaseline(currentWeekMiles, currentWeekRuns, baseline)
                    : null;

                  return (
                    <div className="mb-6">
                      <BaselineComparisonCard
                        baseline={baseline}
                        comparison={comparison}
                        currentWeekMiles={currentWeekMiles}
                        currentWeekRuns={currentWeekRuns}
                      />
                    </div>
                  );
                })()}

                {/* Enhanced Recommendation Summary - Shows applied adjustments */}
                {appliedRecommendations[selectedWeek] && (
                  <EnhancedRecommendationSummary
                    recommendation={appliedRecommendations[selectedWeek]}
                    currentWeekNumber={selectedWeek}
                    previousWeekData={(() => {
                      const weekActivities = stravaActivities.filter((activity: any) => {
                        return activity.type === 'Run' && isActivityInWeek(activity, selectedWeekData.startDate, selectedWeekData.endDate);
                      });

                      const actualMeters = weekActivities.reduce((sum: number, a: any) => sum + (a.distance || 0), 0);
                      const actualMiles = actualMeters / 1609.34;

                      return {
                        actualMiles,
                        plannedMiles: selectedWeekData.totalMiles,
                        avgTRIMP: undefined
                      };
                    })()}
                  />
                )}

                <WeekDetail
                  week={selectedWeekData}
                  nextWeek={nextWeekData || undefined}
                  onBack={() => setSelectedWeek(null)}
                  onUpdateWorkout={updateWorkout}
                  maxHeartRate={trainingPlan.maxHeartRate}
                  stravaMaxHR={stravaMaxHR || undefined}
                  onApplyAdaptiveAdjustment={applyAdaptiveAdjustment}
                  hasAcceptedRecommendation={
                    nextWeekData
                      ? acceptedRecommendations.has(nextWeekData.weekNumber)
                      : false
                  }
                  appliedRecommendation={appliedRecommendations[selectedWeek] || null}
                  matchedWorkouts={matchedWorkouts}
                />
              </div>
            )}
            <WeekOverview
              weeks={(liveSyncedPlan || trainingPlan).weeks}
              onWeekSelect={setSelectedWeek}
              selectedWeek={selectedWeek}
            />
          </>
        )}

        {/* All Weeks Mode - Show all weeks with daily details */}
        {viewMode === "all-weeks" && (
          <div className="space-y-8">
            {(liveSyncedPlan || trainingPlan).weeks.map((week, index) => {
              const plan = liveSyncedPlan || trainingPlan;
              // Only pass matchedWorkouts if this is the selected week
              const isSelectedWeek = selectedWeekData && week.weekNumber === selectedWeekData.weekNumber;
              return (
                <div key={week.weekNumber}>
                  <WeekDetail
                    week={week}
                    nextWeek={plan.weeks[index + 1]}
                    onBack={() => setViewMode("overview")}
                    onUpdateWorkout={updateWorkout}
                    maxHeartRate={trainingPlan.maxHeartRate}
                    stravaMaxHR={stravaMaxHR || undefined}
                    onApplyAdaptiveAdjustment={applyAdaptiveAdjustment}
                    hasAcceptedRecommendation={
                      plan.weeks[index + 1]
                        ? acceptedRecommendations.has(
                            plan.weeks[index + 1].weekNumber
                          )
                        : false
                    }
                    appliedRecommendation={appliedRecommendations[week.weekNumber] || null}
                    matchedWorkouts={isSelectedWeek ? matchedWorkouts : undefined}
                  />
                </div>
              );
            })}
          </div>
        )}

        {/* Week-by-Week Mode - Show one week at a time with navigation */}
        {viewMode === "week-by-week" && (() => {
          const plan = liveSyncedPlan || trainingPlan;
          return (
            <div>
              <div className="flex items-center justify-between mb-6">
                <button
                  onClick={() =>
                    setCurrentWeekIndex(Math.max(0, currentWeekIndex - 1))
                  }
                  disabled={currentWeekIndex === 0}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all ${
                    currentWeekIndex === 0
                      ? "bg-secondary text-secondary cursor-not-allowed opacity-50"
                      : "accent text-white hover:accent-hover"
                  }`}
                >
                  <ChevronLeft className="w-4 h-4" />
                  Previous Week
                </button>

                <span className="text-lg font-medium text-secondary">
                  Week {currentWeekIndex + 1} of {plan.weeks.length}
                </span>

                <button
                  onClick={() =>
                    setCurrentWeekIndex(
                      Math.min(
                        plan.weeks.length - 1,
                        currentWeekIndex + 1
                      )
                    )
                  }
                  disabled={currentWeekIndex === plan.weeks.length - 1}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all ${
                    currentWeekIndex === plan.weeks.length - 1
                      ? "bg-secondary text-secondary cursor-not-allowed opacity-50"
                      : "accent text-white hover:accent-hover"
                  }`}
                >
                  Next Week
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Enhanced Weekly Summary Card with Strava Data */}
              {isStravaConnected && (() => {
                const currentWeek = plan.weeks[currentWeekIndex];
                const weekActivities = stravaActivities.filter((activity: any) => {
                  return activity.type === 'Run' && isActivityInWeek(activity, currentWeek.startDate, currentWeek.endDate);
                });

                if (weekActivities.length > 0) {
                  const hasRec = recommendation && recommendation.weekNumber === currentWeek.weekNumber;
                  const recType = hasRec ? (
                    recommendation.recommendation?.nextWeekAdjustment?.reductionPercent < 0 ? 'increase' :
                    recommendation.recommendation?.nextWeekAdjustment?.reductionPercent > 0 ? 'decrease' : 'maintain'
                  ) : null;

                  return (
                    <EnhancedWeeklySummaryCard
                      key={`summary-week-${currentWeek.weekNumber}-hr-v${hrSettingsVersion}`}
                      activities={weekActivities}
                      plannedWorkouts={currentWeek.days.filter((d: any) => d.workout && d.workout.type !== 'Rest').length}
                      plannedMiles={currentWeek.totalMiles}
                      weekNumber={currentWeek.weekNumber}
                      unit={unit}
                      targetHeartRate={trainingPlan.maxHeartRate * 0.7}
                      userMaxHR={effectiveMaxHR}
                      hasRecommendation={hasRec || false}
                      onShowRecommendation={() => {
                        document.getElementById('recommendation-modal')?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      recommendationType={recType as any}
                      recommendationMessage={hasRec ? recommendation.recommendation.reasoning : undefined}
                      matchedWorkouts={selectedWeekData && currentWeek.weekNumber === selectedWeekData.weekNumber ? matchedWorkouts : undefined}
                      showOnlyAdvancedMetrics={true}
                    />
                  );
                }
                return null;
              })()}

              {/* Training Load Indicator - ATL/CTL/TSB Analysis */}
              {isStravaConnected && (() => {
                // Filter all activities (not just selected week) for cumulative load calculation
                const runActivities = stravaActivities.filter((a: any) => a.type === 'Run');

                // Need at least 7 days of activities for meaningful ATL/CTL/TSB
                if (runActivities.length >= 7) {
                  try {
                    const loadMetrics = calculateTrainingLoadFromActivities(runActivities, effectiveMaxHR, effectiveRestingHR);
                    return (
                      <div className="mb-6" key={`training-load-week-hr-v${hrSettingsVersion}`}>
                        <TrainingLoadIndicator loadMetrics={loadMetrics} />
                      </div>
                    );
                  } catch (error) {
                    console.error('Error calculating training load:', error);
                    return null;
                  }
                }
                return null;
              })()}

              {/* Baseline Comparison Card - 12-week historical analysis */}
              {isStravaConnected && (() => {
                const currentWeek = plan.weeks[currentWeekIndex];
                const weekActivities = stravaActivities.filter((activity: any) => {
                  return activity.type === 'Run' && isActivityInWeek(activity, currentWeek.startDate, currentWeek.endDate);
                });

                // Calculate current week metrics
                const currentWeekMeters = weekActivities.reduce((sum: number, a: any) => sum + (a.distance || 0), 0);
                const currentWeekMiles = currentWeekMeters / 1609.34;
                const currentWeekRuns = weekActivities.length;

                // Load baseline (calculated async or from localStorage)
                const baseline = loadBaseline();

                // Calculate comparison if baseline exists
                const comparison = baseline && currentWeekMiles > 0
                  ? compareToBaseline(currentWeekMiles, currentWeekRuns, baseline)
                  : null;

                return (
                  <div className="mb-6">
                    <BaselineComparisonCard
                      baseline={baseline}
                      comparison={comparison}
                      currentWeekMiles={currentWeekMiles}
                      currentWeekRuns={currentWeekRuns}
                    />
                  </div>
                );
              })()}

              <WeekDetail
                week={plan.weeks[currentWeekIndex]}
                nextWeek={plan.weeks[currentWeekIndex + 1]}
                onBack={() => setViewMode("overview")}
                onUpdateWorkout={updateWorkout}
                maxHeartRate={trainingPlan.maxHeartRate}
                stravaMaxHR={stravaMaxHR || undefined}
                onApplyAdaptiveAdjustment={applyAdaptiveAdjustment}
                hasAcceptedRecommendation={
                  plan.weeks[currentWeekIndex + 1]
                    ? acceptedRecommendations.has(
                        plan.weeks[currentWeekIndex + 1].weekNumber
                      )
                    : false
                }
                appliedRecommendation={appliedRecommendations[plan.weeks[currentWeekIndex].weekNumber] || null}
                matchedWorkouts={selectedWeekData && plan.weeks[currentWeekIndex].weekNumber === selectedWeekData.weekNumber ? matchedWorkouts : undefined}
              />
            </div>
          );
        })()}
      </main>

      {/* Adaptive Training Recommendation Modal */}
      {showModal && recommendation && (
        <RecommendationModal
          recommendation={recommendation}
          onAccept={handleAcceptRecommendation}
          onDismiss={handleDismissRecommendation}
        />
      )}

      {/* Success Notification */}
      {showSuccessNotification && recommendation && (
        <RecommendationSuccessNotification
          adjustedMiles={recommendation.recommendation.nextWeekAdjustment.adjustedMiles}
          onDismiss={handleDismissSuccess}
        />
      )}
    </div>
  );
}
