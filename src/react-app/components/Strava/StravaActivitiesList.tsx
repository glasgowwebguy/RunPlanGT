import React, { useState, useEffect, useRef } from "react";
import {
  Activity,
  Calendar,
  Clock,
  Heart,
  TrendingUp,
  RefreshCw,
  AlertTriangle,
  Info,
} from "lucide-react";
import {
  formatDuration,
  formatPace,
} from "@/react-app/utils/stravaWorkoutMatcher";
import { stravaRateLimiter } from "@/react-app/utils/stravaRateLimiter";
import {
  isWeekInFuture,
  getTodayFormatted,
} from "@/react-app/utils/dateValidation";
import { auth } from "@/firebase";
import { getApiBaseUrl } from "../../utils/apiConfig";

// Worker URL comes from VITE_WORKER_URL (see src/react-app/utils/apiConfig.ts)
const WORKER_URL = getApiBaseUrl();

interface StravaActivity {
  id: number;
  name: string;
  start_date: string;
  distance: number;
  type: string;
  moving_time: number;
  average_heartrate?: number;
  max_heartrate?: number;
}

interface StravaActivitiesListProps {
  userId: string;
  weekStart: string; // YYYY-MM-DD
  weekEnd: string; // YYYY-MM-DD
  onActivitiesLoaded?: (activities: StravaActivity[]) => void;
}

export default function StravaActivitiesList({
  userId,
  weekStart,
  weekEnd,
  onActivitiesLoaded,
}: StravaActivitiesListProps) {
  const [activities, setActivities] = useState<StravaActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [authenticatedUserId, setAuthenticatedUserId] = useState<string | null>(
    null
  );

  // Request deduplication refs
  const fetchInProgress = useRef(false);
  const lastFetchKey = useRef<string>("");
  const retryCount = useRef(0);
  const maxRetries = 3;

  // Check if week is in the future
  const weekStatus = isWeekInFuture(weekStart, weekEnd);

  // Listen for auth state changes
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      if (user?.uid) {
        console.log("🔐 [StravaActivitiesList] User authenticated:", user.uid);
        setAuthenticatedUserId(user.uid);
      } else {
        console.log("🚫 [StravaActivitiesList] No authenticated user");
        setAuthenticatedUserId(null);
        setError("Please sign in to sync Strava activities");
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // Fetch activities when auth is ready and week changes
  useEffect(() => {
    if (!authenticatedUserId) {
      console.log("⏳ [StravaActivitiesList] Waiting for authentication...");
      return;
    }

    // Only fetch if week is not entirely in the future
    if (!weekStatus.isFuture) {
      fetchActivities(authenticatedUserId);
    } else {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authenticatedUserId, weekStart, weekEnd, weekStatus.isFuture]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      fetchInProgress.current = false;
      lastFetchKey.current = "";
      retryCount.current = 0;
    };
  }, []);

  const fetchActivities = async (uid: string) => {
    // Generate unique fetch key for deduplication
    const fetchKey = `${uid}-${weekStart}-${weekEnd}`;

    // Prevent duplicate requests
    if (fetchInProgress.current || lastFetchKey.current === fetchKey) {
      console.log(
        "🚫 [StravaActivitiesList] Skipping duplicate fetch:",
        fetchKey
      );
      return;
    }

    // Check rate limits FIRST
    const canProceed = stravaRateLimiter.canMakeRequest(true);
    if (!canProceed) {
      const timeUntilReset = stravaRateLimiter.getTimeUntilReset();
      const minutesUntilReset = Math.ceil(timeUntilReset.fifteenMin / 60000);
      setError(
        `Strava rate limit exceeded. Please wait ${minutesUntilReset} minutes before fetching more activities.`
      );
      setLoading(false);
      return;
    }

    fetchInProgress.current = true;
    lastFetchKey.current = fetchKey;

    try {
      setLoading(true);
      setError(null);

      console.log("📡 [StravaActivitiesList] Fetching activities:", fetchKey);

      const response = await fetch(`${WORKER_URL}/api/strava/sync`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: uid,
          weekStart,
          weekEnd,
        }),
      });

      if (!response.ok) {
        const errorData = await response
          .json()
          .catch(() => ({ error: "Unknown error" }));
        const errorMessage = errorData.error || `HTTP ${response.status}`;

        // Don't retry on 4xx client errors
        if (response.status >= 400 && response.status < 500) {
          console.error(
            "❌ [StravaActivitiesList] Client error (no retry):",
            errorMessage
          );
          throw new Error(errorMessage);
        }

        // Retry on 5xx server errors with exponential backoff
        if (response.status >= 500 && retryCount.current < maxRetries) {
          retryCount.current++;
          const delay = Math.pow(2, retryCount.current) * 1000; // 2s, 4s, 8s
          console.warn(
            `⚠️ [StravaActivitiesList] Server error, retrying in ${delay}ms (attempt ${retryCount.current}/${maxRetries})`
          );

          fetchInProgress.current = false; // Allow retry

          setTimeout(() => {
            fetchActivities(uid);
          }, delay);
          return;
        }

        throw new Error(errorMessage);
      }

      const data = await response.json();

      // Reset retry count on success
      retryCount.current = 0;

      // Record successful request
      stravaRateLimiter.recordRequest(true);

      console.log(
        `✅ [StravaActivitiesList] Fetched ${
          data.activities?.length || 0
        } activities`
      );

      setActivities(data.activities || []);

      if (onActivitiesLoaded) {
        onActivitiesLoaded(data.activities || []);
      }
    } catch (err: any) {
      console.error(
        "❌ [StravaActivitiesList] Error fetching activities:",
        err
      );
      setError(err.message);
      retryCount.current = 0; // Reset on final failure
    } finally {
      setLoading(false);
      fetchInProgress.current = false;
    }
  };

  // Show warning if week is in the future
  if (weekStatus.isFuture) {
    return (
      <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
        <div className="flex items-start gap-2">
          <AlertTriangle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-yellow-900 dark:text-yellow-100">
              Cannot Fetch Future Activities
            </p>
            <p className="text-xs text-yellow-700 dark:text-yellow-300 mt-1">
              {weekStatus.message}
            </p>
            <p className="text-xs text-yellow-600 dark:text-yellow-400 mt-2">
              Today is: {getTodayFormatted()}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="strava-activities-loading p-4 bg-orange-50 dark:bg-orange-900/20 rounded-lg">
        <div className="flex items-center gap-2 text-orange-600">
          <Activity className="w-5 h-5 animate-spin" />
          <span>Loading Strava activities...</span>
        </div>
      </div>
    );
  }

  if (error) {
    const isRateLimitError = error.includes("rate limit");
    return (
      <div className="strava-activities-error p-4 bg-red-50 dark:bg-red-900/20 rounded-lg">
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-red-600">
              {isRateLimitError ? (
                <AlertTriangle className="w-5 h-5" />
              ) : (
                <Activity className="w-5 h-5" />
              )}
              <span className="text-sm font-medium">
                {isRateLimitError
                  ? "Rate Limit Reached"
                  : "Error loading activities"}
              </span>
            </div>
            {!isRateLimitError && authenticatedUserId && (
              <button
                onClick={() => fetchActivities(authenticatedUserId)}
                className="flex items-center gap-1 text-sm text-red-600 hover:text-red-700"
              >
                <RefreshCw className="w-4 h-4" />
                Retry
              </button>
            )}
          </div>
          <p className="text-xs text-red-700 dark:text-red-300">{error}</p>
          {isRateLimitError && (
            <p className="text-xs text-red-600 dark:text-red-400">
              Please wait a few minutes before fetching more data. Rate limits
              reset every 15 minutes.
            </p>
          )}
        </div>
      </div>
    );
  }

  if (activities.length === 0) {
    return (
      <div className="strava-activities-empty p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
        <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
          <Activity className="w-5 h-5" />
          <span>No Strava activities found for this week</span>
        </div>
      </div>
    );
  }

  return (
    <div className="strava-activities-list space-y-3">
      {/* Show info if week is partially in the future */}
      {weekStatus.partiallyFuture && (
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3 mb-3">
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-blue-700 dark:text-blue-300">
              {weekStatus.message}
            </p>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between mb-2">
        <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-2">
          <Activity className="w-4 h-4 text-orange-600" />
          Strava Activities ({activities.length})
        </h4>
        {authenticatedUserId && (
          <button
            onClick={() => fetchActivities(authenticatedUserId)}
            className="text-xs text-orange-600 hover:text-orange-700 flex items-center gap-1"
          >
            <RefreshCw className="w-3 h-3" />
            Refresh
          </button>
        )}
      </div>

      {activities.map((activity) => (
        <div
          key={activity.id}
          className="strava-activity-card p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 hover:shadow-md transition"
        >
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h5 className="font-medium text-gray-900 dark:text-gray-100">
                {activity.name}
              </h5>
              <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-gray-600 dark:text-gray-400">
                <div className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {new Date(activity.start_date).toLocaleDateString("en-GB", {
                    month: "short",
                    day: "numeric",
                  })}
                </div>
                <div className="flex items-center gap-1">
                  <TrendingUp className="w-3 h-3" />
                  {(activity.distance * 0.000621371).toFixed(2)} mi
                </div>
                <div className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {formatDuration(activity.moving_time)}
                </div>
                <div className="flex items-center gap-1">
                  <Activity className="w-3 h-3" />
                  {formatPace(activity.distance, activity.moving_time)}
                </div>
                {activity.average_heartrate && (
                  <div className="flex items-center gap-1">
                    <Heart className="w-3 h-3 text-red-500" />
                    {Math.round(activity.average_heartrate)} bpm
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
