import { CheckCircle, TrendingUp, Mountain, Heart, Zap, Clock, Activity, AlertCircle, ThumbsUp, BarChart3, TrendingDown } from 'lucide-react';
import { formatDistance } from '@/react-app/utils/unitConversion';
import { useState } from 'react';
import { BarChart, HRZoneChart, PaceDistributionChart } from '../Charts/TrainingMetricsChart';
import { calculateZoneTRIMPFromAverage } from '@/react-app/utils/activityFeatures';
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
  targetHeartRate?: number;
  hasRecommendation?: boolean;
  onShowRecommendation?: () => void;
  recommendationType?: 'increase' | 'decrease' | 'maintain' | 'warning' | null;
  recommendationMessage?: string;
  matchedWorkouts?: MatchedWorkout[];
  userMaxHR?: number; // For HR zone calculation
  weekTRIMP?: number; // Total TRIMP for the week
  showOnlyAdvancedMetrics?: boolean; // Show only advanced metrics section (no header/basic stats)
}

export default function EnhancedWeeklySummaryCard({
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
  userMaxHR = 190, // Default max HR
  weekTRIMP,
  showOnlyAdvancedMetrics = false
}: WeeklySummaryCardProps) {
  const [showDetails, setShowDetails] = useState(true);
  const [showAdvancedMetrics, setShowAdvancedMetrics] = useState(showOnlyAdvancedMetrics);

  // Filter to only running activities
  const runActivities = activities.filter((a) => a.type === 'Run');

  // Don't render if no activities
  if (runActivities.length === 0) {
    return null;
  }

  // Calculate statistics
  const completedWorkouts = matchedWorkouts.length > 0
    ? matchedWorkouts.filter(mw => {
        const isPlannedWorkout = mw.day.workout && mw.day.workout.type !== 'Rest';
        return mw.status === 'completed' && isPlannedWorkout;
      }).length
    : runActivities.length;

  const totalDistanceMeters = runActivities.reduce((sum, a) => sum + a.distance, 0);
  const totalDistance = totalDistanceMeters / (unit === 'miles' ? 1609.34 : 1000);

  const totalElevation = runActivities.reduce(
    (sum, a) => sum + (a.total_elevation_gain || 0),
    0
  );

  const activitiesWithHR = runActivities.filter((a) => a.average_heartrate);
  const avgHR =
    activitiesWithHR.length > 0
      ? Math.round(
          activitiesWithHR.reduce((sum, a) => sum + (a.average_heartrate || 0), 0) /
            activitiesWithHR.length
        )
      : null;

  const maxHRValues = runActivities
    .map((a) => a.max_heartrate || 0)
    .filter((hr) => hr > 0);
  const maxHR = maxHRValues.length > 0 ? Math.max(...maxHRValues) : null;

  const totalSeconds = runActivities.reduce((sum, a) => sum + a.moving_time, 0);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const timeDisplay = hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;

  const completionRate = (completedWorkouts / plannedWorkouts) * 100;
  const volumeRate = (totalDistance / plannedMiles) * 100;

  // ✨ Calculate zone-based TRIMP for each activity
  const calculateTRIMP = (activity: StravaActivity) => {
    if (!activity.average_heartrate || !userMaxHR) return 0;

    // Use new zone-based TRIMP calculation
    return calculateZoneTRIMPFromAverage(
      activity.average_heartrate,
      userMaxHR,
      activity.moving_time
    );
  };

  const activitiesWithTRIMP = runActivities.map(a => ({
    ...a,
    trimp: calculateTRIMP(a)
  }));

  const totalTRIMP = activitiesWithTRIMP.reduce((sum, a) => sum + a.trimp, 0);
  const avgTRIMP = runActivities.length > 0 ? totalTRIMP / runActivities.length : 0;

  // Calculate HR zones distribution (simplified)
  const calculateHRZones = () => {
    if (!avgHR || !userMaxHR) return null;

    // Simplified zone distribution based on average HR
    const avgHRPercent = (avgHR / userMaxHR) * 100;

    // Rough distribution based on average HR
    if (avgHRPercent < 60) {
      return { zone1: 70, zone2: 20, zone3: 10, zone4: 0, zone5: 0 };
    } else if (avgHRPercent < 70) {
      return { zone1: 40, zone2: 50, zone3: 10, zone4: 0, zone5: 0 };
    } else if (avgHRPercent < 80) {
      return { zone1: 20, zone2: 40, zone3: 35, zone4: 5, zone5: 0 };
    } else if (avgHRPercent < 90) {
      return { zone1: 10, zone2: 20, zone3: 30, zone4: 35, zone5: 5 };
    } else {
      return { zone1: 5, zone2: 10, zone3: 20, zone4: 40, zone5: 25 };
    }
  };

  const hrZones = calculateHRZones();

  // Calculate pace distribution
  const calculatePaceDistribution = () => {
    const paces = runActivities.map(a => {
      const distanceMiles = a.distance / 1609.34;
      const timeMinutes = a.moving_time / 60;
      return distanceMiles > 0 ? timeMinutes / distanceMiles : 0;
    }).filter(p => p > 0 && p < 20); // Filter out invalid paces

    if (paces.length === 0) return [];

    // Create pace ranges (e.g., 7:00-7:30, 7:30-8:00, etc.)
    const minPace = Math.floor(Math.min(...paces));
    const maxPace = Math.ceil(Math.max(...paces));
    const ranges: Array<{ range: string; count: number; percentage: number }> = [];

    for (let pace = minPace; pace < maxPace; pace += 0.5) {
      const count = paces.filter(p => p >= pace && p < pace + 0.5).length;
      if (count > 0) {
        const mins = Math.floor(pace);
        const secs = Math.round((pace - mins) * 60);
        const nextMins = Math.floor(pace + 0.5);
        const nextSecs = Math.round(((pace + 0.5) - nextMins) * 60);
        ranges.push({
          range: `${mins}:${secs.toString().padStart(2, '0')}-${nextMins}:${nextSecs.toString().padStart(2, '0')}`,
          count,
          percentage: (count / paces.length) * 100
        });
      }
    }

    return ranges;
  };

  const paceDistribution = calculatePaceDistribution();

  // Prepare TRIMP bar chart data
  const trimpChartData = activitiesWithTRIMP
    .filter(a => a.trimp > 0)
    .slice(0, 7) // Show up to 7 most recent
    .map(a => ({
      label: new Date(a.start_date).toLocaleDateString('en-US', { weekday: 'short' }),
      value: a.trimp,
      color: a.trimp > avgTRIMP * 1.5 ? 'bg-red-500' :
             a.trimp > avgTRIMP ? 'bg-orange-500' :
             'bg-blue-500',
      subLabel: `${(a.distance / 1609.34).toFixed(1)}mi`
    }));

  const showPositiveInsight = completionRate >= 80 && avgHR && !hasRecommendation;
  const showRecommendationAlert = hasRecommendation && recommendationType;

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

  // If showOnlyAdvancedMetrics is true, render only the advanced metrics section
  if (showOnlyAdvancedMetrics) {
    return (
      <div className="mb-6 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-xl p-6 border-2 border-green-300 dark:border-green-700">
        {/* Advanced Metrics Toggle */}
        <button
          onClick={() => setShowAdvancedMetrics(!showAdvancedMetrics)}
          className="w-full mb-4 px-4 py-2 bg-white/40 dark:bg-gray-800/40 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-white/60 dark:hover:bg-gray-800/60 transition-colors flex items-center justify-center gap-2"
        >
          <BarChart3 className="w-4 h-4" />
          {showAdvancedMetrics ? 'Hide' : 'Show'} Advanced Metrics
          {showAdvancedMetrics ? <TrendingDown className="w-4 h-4" /> : <TrendingUp className="w-4 h-4" />}
        </button>

        {/* Advanced Metrics Section */}
        {showAdvancedMetrics && (
          <div className="space-y-4">
            {/* TRIMP Chart */}
            {trimpChartData.length > 0 && (
              <div className="bg-white/60 dark:bg-gray-800/60 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                      Training Load (TRIMP)
                    </h4>
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-500">
                    Avg: {avgTRIMP.toFixed(1)}
                  </div>
                </div>
                <BarChart
                  data={trimpChartData}
                  height={100}
                  showLabels={true}
                  showValues={true}
                />
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-2 italic">
                  TRIMP measures training intensity and duration. Higher values indicate harder efforts.
                </p>
              </div>
            )}

            {/* HR Zone Distribution */}
            {hrZones && avgHR && (
              <div className="bg-white/60 dark:bg-gray-800/60 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Heart className="w-4 h-4 text-red-600 dark:text-red-400" />
                  <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                    Heart Rate Zone Distribution
                  </h4>
                </div>
                <HRZoneChart zones={hrZones} />
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-3 italic">
                  Estimated distribution based on avg HR of {avgHR} bpm ({((avgHR/userMaxHR)*100).toFixed(0)}% of max)
                </p>
              </div>
            )}

            {/* Pace Distribution */}
            {paceDistribution.length > 0 && (
              <div className="bg-white/60 dark:bg-gray-800/60 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Zap className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                  <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                    Pace Distribution
                  </h4>
                </div>
                <PaceDistributionChart paces={paceDistribution} />
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-2 italic">
                  Shows the range of paces you ran this week. Variety is good!
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // Default mode: Show full summary with header and basic stats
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
        <>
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

          {/* Advanced Metrics Toggle */}
          <button
            onClick={() => setShowAdvancedMetrics(!showAdvancedMetrics)}
            className="w-full mb-4 px-4 py-2 bg-white/40 dark:bg-gray-800/40 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-white/60 dark:hover:bg-gray-800/60 transition-colors flex items-center justify-center gap-2"
          >
            <BarChart3 className="w-4 h-4" />
            {showAdvancedMetrics ? 'Hide' : 'Show'} Advanced Metrics
            {showAdvancedMetrics ? <TrendingDown className="w-4 h-4" /> : <TrendingUp className="w-4 h-4" />}
          </button>

          {/* Advanced Metrics Section */}
          {showAdvancedMetrics && (
            <div className="space-y-4 mb-4">
              {/* TRIMP Chart */}
              {trimpChartData.length > 0 && (
                <div className="bg-white/60 dark:bg-gray-800/60 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Activity className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                      <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                        Training Load (TRIMP)
                      </h4>
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-500">
                      Avg: {avgTRIMP.toFixed(1)}
                    </div>
                  </div>
                  <BarChart
                    data={trimpChartData}
                    height={100}
                    showLabels={true}
                    showValues={true}
                  />
                  <p className="text-xs text-gray-600 dark:text-gray-400 mt-2 italic">
                    TRIMP measures training intensity and duration. Higher values indicate harder efforts.
                  </p>
                </div>
              )}

              {/* HR Zone Distribution */}
              {hrZones && avgHR && (
                <div className="bg-white/60 dark:bg-gray-800/60 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Heart className="w-4 h-4 text-red-600 dark:text-red-400" />
                    <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                      Heart Rate Zone Distribution
                    </h4>
                  </div>
                  <HRZoneChart zones={hrZones} />
                  <p className="text-xs text-gray-600 dark:text-gray-400 mt-3 italic">
                    Estimated distribution based on avg HR of {avgHR} bpm ({((avgHR/userMaxHR)*100).toFixed(0)}% of max)
                  </p>
                </div>
              )}

              {/* Pace Distribution */}
              {paceDistribution.length > 0 && (
                <div className="bg-white/60 dark:bg-gray-800/60 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Zap className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                    <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                      Pace Distribution
                    </h4>
                  </div>
                  <PaceDistributionChart paces={paceDistribution} />
                  <p className="text-xs text-gray-600 dark:text-gray-400 mt-2 italic">
                    Shows the range of paces you ran this week. Variety is good!
                  </p>
                </div>
              )}
            </div>
          )}
        </>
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
            {avgTRIMP > 0 && ` Average training load: ${avgTRIMP.toFixed(0)} TRIMP.`}
          </p>
        </div>
      )}
    </div>
  );
}
