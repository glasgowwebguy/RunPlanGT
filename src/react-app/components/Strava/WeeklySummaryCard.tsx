import { CheckCircle, TrendingUp, Mountain, Heart, Zap, Clock, Activity, AlertCircle, ThumbsUp } from 'lucide-react';
import { formatDistance } from '@/react-app/utils/unitConversion';
import { useState } from 'react';
import { ActualWorkoutData } from '@/shared/recommendationTypes';

interface StravaActivity {
  id: number;
  name: string;
  type: string;
  distance: number; // meters
  moving_time: number; // seconds
  average_heartrate?: number; // bpm
  max_heartrate?: number; // bpm
  total_elevation_gain?: number; // meters
  start_date: string;
}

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

interface WeeklySummaryCardProps {
  activities: StravaActivity[];
  plannedWorkouts: number;
  plannedMiles: number;
  weekNumber: number;
  unit?: 'miles' | 'kilometers';
  // For recommendation generation
  targetHeartRate?: number; // Expected average HR for this training load
  hasRecommendation?: boolean; // Whether adaptive recommendation exists
  onShowRecommendation?: () => void; // Callback to show recommendation modal
  recommendationType?: 'increase' | 'decrease' | 'maintain' | 'warning' | null;
  recommendationMessage?: string;
  matchedWorkouts?: MatchedWorkout[]; // ✨ Matched workouts for accurate completion calculation
}

export default function WeeklySummaryCard({
  activities,
  plannedWorkouts,
  plannedMiles,
  weekNumber,
  unit = 'miles',
  targetHeartRate,
  hasRecommendation = false,
  onShowRecommendation,
  recommendationType = null,
  recommendationMessage,
  matchedWorkouts = [],
}: WeeklySummaryCardProps) {
  const [showDetails, setShowDetails] = useState(true);

  // Filter to only running activities
  const runActivities = activities.filter((a) => a.type === 'Run');

  // Don't render if no activities
  if (runActivities.length === 0) {
    return null;
  }

  // Calculate statistics
  // ✨ FIX: Use matchedWorkouts to count ONLY completed planned workouts (exclude rest day bonus activities)
  const completedWorkouts = matchedWorkouts.length > 0
    ? matchedWorkouts.filter(mw => {
        // Count as completed if:
        // 1. Status is "completed"
        // 2. AND it's a planned workout (not a rest day with bonus activity)
        const isPlannedWorkout = mw.day.workout && mw.day.workout.type !== 'Rest';
        return mw.status === 'completed' && isPlannedWorkout;
      }).length
    : runActivities.length; // Fallback to old logic if no matchedWorkouts provided

  // Total distance (convert meters to miles/km)
  const totalDistanceMeters = runActivities.reduce((sum, a) => sum + a.distance, 0);
  const totalDistance = totalDistanceMeters / (unit === 'miles' ? 1609.34 : 1000);

  // Total elevation (sum in meters)
  const totalElevation = runActivities.reduce(
    (sum, a) => sum + (a.total_elevation_gain || 0),
    0
  );

  // Average HR (only from activities with HR data)
  const activitiesWithHR = runActivities.filter((a) => a.average_heartrate);
  const avgHR =
    activitiesWithHR.length > 0
      ? Math.round(
          activitiesWithHR.reduce((sum, a) => sum + (a.average_heartrate || 0), 0) /
            activitiesWithHR.length
        )
      : null;

  // Max HR (highest across all activities)
  const maxHRValues = runActivities
    .map((a) => a.max_heartrate || 0)
    .filter((hr) => hr > 0);
  const maxHR = maxHRValues.length > 0 ? Math.max(...maxHRValues) : null;

  // Total moving time (convert seconds to hours and minutes)
  const totalSeconds = runActivities.reduce((sum, a) => sum + a.moving_time, 0);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const timeDisplay = hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;

  // Completion rate
  const completionRate = (completedWorkouts / plannedWorkouts) * 100;
  const volumeRate = (totalDistance / plannedMiles) * 100;

  // Determine if we should show a quick insight or recommendation alert
  const showPositiveInsight = completionRate >= 80 && avgHR && !hasRecommendation;
  const showRecommendationAlert = hasRecommendation && recommendationType;

  // Get recommendation color and icon
  const getRecommendationStyle = () => {
    switch (recommendationType) {
      case 'increase':
        return {
          bg: 'bg-green-100 dark:bg-green-900/30',
          border: 'border-green-400 dark:border-green-700',
          text: 'text-green-800 dark:text-green-200',
          icon: <TrendingUp className="w-5 h-5" />,
        };
      case 'decrease':
        return {
          bg: 'bg-orange-100 dark:bg-orange-900/30',
          border: 'border-orange-400 dark:border-orange-700',
          text: 'text-orange-800 dark:text-orange-200',
          icon: <AlertCircle className="w-5 h-5" />,
        };
      case 'maintain':
        return {
          bg: 'bg-blue-100 dark:bg-blue-900/30',
          border: 'border-blue-400 dark:border-blue-700',
          text: 'text-blue-800 dark:text-blue-200',
          icon: <ThumbsUp className="w-5 h-5" />,
        };
      case 'warning':
        return {
          bg: 'bg-red-100 dark:bg-red-900/30',
          border: 'border-red-400 dark:border-red-700',
          text: 'text-red-800 dark:text-red-200',
          icon: <AlertCircle className="w-5 h-5" />,
        };
      default:
        return {
          bg: 'bg-gray-100 dark:bg-gray-900/30',
          border: 'border-gray-400 dark:border-gray-700',
          text: 'text-gray-800 dark:text-gray-200',
          icon: <Activity className="w-5 h-5" />,
        };
    }
  };

  const recStyle = getRecommendationStyle();

  return (
    <div className="mb-6 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-xl p-6 border-2 border-green-300 dark:border-green-700">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Activity className="w-5 h-5 text-green-600 dark:text-green-400" />
          <h3 className="text-lg font-bold text-green-800 dark:text-green-200">
            📊 Week {weekNumber} Summary
          </h3>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-sm text-green-700 dark:text-green-300">
            {completedWorkouts} activities
          </div>
          <button
            onClick={() => setShowDetails(!showDetails)}
            className="text-xs text-green-600 dark:text-green-400 hover:underline"
          >
            {showDetails ? 'Hide' : 'Show'} Details
          </button>
        </div>
      </div>

      {/* Statistics Grid */}
      {showDetails && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-4">
          {/* Completed Workouts */}
          <div className="bg-white/60 dark:bg-gray-800/60 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-400" />
              <div className="text-xs text-gray-600 dark:text-gray-400 font-medium">
                Completed
              </div>
            </div>
            <div className="text-2xl font-bold text-gray-900 dark:text-white">
              {completedWorkouts}/{plannedWorkouts}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {completionRate.toFixed(0)}% completion
            </div>
          </div>

          {/* Total Distance */}
          <div className="bg-white/60 dark:bg-gray-800/60 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <div className="text-xs text-gray-600 dark:text-gray-400 font-medium">
                Distance
              </div>
            </div>
            <div className="text-2xl font-bold text-gray-900 dark:text-white">
              {formatDistance(totalDistance, unit)}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {volumeRate.toFixed(0)}% of {formatDistance(plannedMiles, unit)}
            </div>
          </div>

          {/* Total Elevation */}
          <div className="bg-white/60 dark:bg-gray-800/60 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <Mountain className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              <div className="text-xs text-gray-600 dark:text-gray-400 font-medium">
                Elevation
              </div>
            </div>
            <div className="text-2xl font-bold text-gray-900 dark:text-white">
              {totalElevation > 0 ? totalElevation.toFixed(0) : 'N/A'}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {totalElevation > 0 ? 'meters gain' : 'no data'}
            </div>
          </div>

          {/* Average Heart Rate */}
          <div className="bg-white/60 dark:bg-gray-800/60 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <Heart className="w-4 h-4 text-red-600 dark:text-red-400" />
              <div className="text-xs text-gray-600 dark:text-gray-400 font-medium">
                Avg HR
              </div>
            </div>
            <div className="text-2xl font-bold text-gray-900 dark:text-white">
              {avgHR ? avgHR : 'N/A'}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {avgHR && targetHeartRate
                ? `${((avgHR / targetHeartRate - 1) * 100).toFixed(0)}% vs target`
                : avgHR
                ? 'bpm average'
                : 'no HR data'}
            </div>
          </div>

          {/* Max Heart Rate */}
          <div className="bg-white/60 dark:bg-gray-800/60 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <Zap className="w-4 h-4 text-orange-600 dark:text-orange-400" />
              <div className="text-xs text-gray-600 dark:text-gray-400 font-medium">
                Max HR
              </div>
            </div>
            <div className="text-2xl font-bold text-gray-900 dark:text-white">
              {maxHR ? maxHR : 'N/A'}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {maxHR ? 'bpm peak' : 'no HR data'}
            </div>
          </div>

          {/* Total Moving Time */}
          <div className="bg-white/60 dark:bg-gray-800/60 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <div className="text-xs text-gray-600 dark:text-gray-400 font-medium">
                Time
              </div>
            </div>
            <div className="text-2xl font-bold text-gray-900 dark:text-white">
              {timeDisplay}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              moving time
            </div>
          </div>
        </div>
      )}

      {/* Recommendation Alert */}
      {showRecommendationAlert && (
        <div
          className={`p-4 ${recStyle.bg} rounded-lg border-2 ${recStyle.border} ${recStyle.text}`}
        >
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0 mt-0.5">{recStyle.icon}</div>
            <div className="flex-1">
              <p className="text-sm font-medium mb-2">
                {recommendationMessage || 'Adaptive training recommendation available'}
              </p>
              <button
                onClick={onShowRecommendation}
                className={`text-sm font-semibold underline hover:no-underline ${recStyle.text}`}
              >
                View Recommendation →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Positive Insight (no recommendation) */}
      {showPositiveInsight && (
        <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg border border-green-200 dark:border-green-800">
          <p className="text-sm text-green-800 dark:text-green-200">
            ✅ <strong>Great week!</strong> You completed {completionRate.toFixed(0)}% of your
            planned workouts{avgHR ? ` with an average heart rate of ${avgHR} bpm` : ''}.
          </p>
        </div>
      )}
    </div>
  );
}
