import React, { useState, useEffect } from "react";
import { Activity, ChevronDown, ChevronUp, Loader2 } from "lucide-react";
import { stravaRateLimiter } from "@/react-app/utils/stravaRateLimiter";
import { isWeekInFuture } from "@/react-app/utils/dateValidation";
import type { WeekType } from "@/shared/types";
import { getApiBaseUrl } from "../../utils/apiConfig";

// Worker URL comes from VITE_WORKER_URL (see src/react-app/utils/apiConfig.ts)
const WORKER_URL = getApiBaseUrl();

interface StravaActivity {
  id: number;
  name: string;
  distance: number;
  moving_time: number;
  average_heartrate?: number;
  start_date: string;
}

interface WeeklyStravaSummaryProps {
  week: WeekType;
  userId: string;
  isExpanded: boolean;
  onToggle: () => void;
}

export default function WeeklyStravaSummary({
  week,
  userId,
  isExpanded,
  onToggle,
}: WeeklyStravaSummaryProps) {
  const [activities, setActivities] = useState<StravaActivity[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasFetched, setHasFetched] = useState(false);

  const weekStart = week.startDate || week.days[0].date;
  const weekEnd = week.endDate || week.days[week.days.length - 1].date;
  const weekStatus = isWeekInFuture(weekStart, weekEnd);

  // Fetch activities when expanded (if not already fetched)
  useEffect(() => {
    if (isExpanded && !hasFetched && !weekStatus.isFuture) {
      fetchActivities();
    }
  }, [isExpanded, hasFetched, weekStatus.isFuture]);

  const fetchActivities = async () => {
    const canProceed = stravaRateLimiter.canMakeRequest(true);
    if (!canProceed) {
      const timeUntilReset = stravaRateLimiter.getTimeUntilReset();
      const minutesUntilReset = Math.ceil(timeUntilReset.fifteenMin / 60000);
      setError(
        `Strava rate limit exceeded. Please wait ${minutesUntilReset} minutes.`
      );
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`${WORKER_URL}/api/strava/sync`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          weekStart,
          weekEnd,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to fetch activities");
      }

      const data = await response.json();
      stravaRateLimiter.recordRequest(true);

      setActivities(data.activities || []);
      setHasFetched(true);
    } catch (err: any) {
      console.error("Error fetching activities:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const completedWorkouts = activities.length;
  const totalDistance = activities.reduce(
    (sum, a) => sum + a.distance / 1609.34,
    0
  );
  const totalTime = activities.reduce((sum, a) => sum + a.moving_time, 0);

  return (
    <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
      <button
        onClick={onToggle}
        disabled={weekStatus.isFuture}
        className={`w-full px-4 py-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors ${
          weekStatus.isFuture ? "opacity-50 cursor-not-allowed" : ""
        }`}
      >
        <div className="flex items-center gap-3">
          <Activity className="w-5 h-5 text-orange-600" />
          <div className="text-left">
            <div className="font-medium text-gray-900 dark:text-white">
              Week {week.weekNumber} Strava Data
            </div>
            {!isExpanded && !weekStatus.isFuture && hasFetched && (
              <div className="text-xs text-gray-600 dark:text-gray-400">
                {completedWorkouts} activities · {totalDistance.toFixed(1)} mi
              </div>
            )}
            {weekStatus.isFuture && (
              <div className="text-xs text-yellow-600 dark:text-yellow-400">
                Future week - no data available
              </div>
            )}
          </div>
        </div>
        {!weekStatus.isFuture &&
          (isExpanded ? (
            <ChevronUp className="w-5 h-5" />
          ) : (
            <ChevronDown className="w-5 h-5" />
          ))}
      </button>

      {isExpanded && !weekStatus.isFuture && (
        <div className="px-4 py-3 bg-gray-50 dark:bg-gray-800/50 border-t border-gray-200 dark:border-gray-700">
          {loading && (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
              <span className="ml-2 text-sm text-gray-600 dark:text-gray-400">
                Loading activities...
              </span>
            </div>
          )}

          {error && (
            <div className="text-sm text-red-600 dark:text-red-400 py-2">
              {error}
            </div>
          )}

          {!loading && !error && activities.length === 0 && hasFetched && (
            <div className="text-sm text-gray-600 dark:text-gray-400 py-2">
              No activities recorded this week
            </div>
          )}

          {!loading && !error && activities.length > 0 && (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">
                    Activities
                  </div>
                  <div className="text-lg font-semibold">
                    {completedWorkouts}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">
                    Distance
                  </div>
                  <div className="text-lg font-semibold">
                    {totalDistance.toFixed(1)} mi
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">
                    Time
                  </div>
                  <div className="text-lg font-semibold">
                    {Math.floor(totalTime / 3600)}h{" "}
                    {Math.floor((totalTime % 3600) / 60)}m
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                {activities.slice(0, 3).map((activity) => (
                  <div
                    key={activity.id}
                    className="text-xs bg-white dark:bg-gray-900 rounded p-2"
                  >
                    <div className="font-medium text-gray-900 dark:text-white truncate">
                      {activity.name}
                    </div>
                    <div className="text-gray-600 dark:text-gray-400 mt-1">
                      {(activity.distance / 1609.34).toFixed(2)} mi ·{" "}
                      {Math.floor(activity.moving_time / 60)} min
                      {activity.average_heartrate &&
                        ` · ${Math.round(activity.average_heartrate)} bpm`}
                    </div>
                  </div>
                ))}
                {activities.length > 3 && (
                  <div className="text-xs text-gray-500 dark:text-gray-500 text-center">
                    +{activities.length - 3} more activities
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
