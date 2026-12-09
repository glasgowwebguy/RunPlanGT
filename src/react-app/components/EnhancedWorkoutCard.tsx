import { Edit2, CheckCircle, XCircle, Clock, TrendingUp, Loader2, Heart, Mountain } from "lucide-react";
import { WorkoutType } from "@/shared/types";
import { ActualWorkoutData } from "@/shared/recommendationTypes";
import { formatDistance } from "@/react-app/utils/unitConversion";
import { useUnits } from "@/react-app/hooks/useUnits";

interface EnhancedWorkoutCardProps {
  workout: WorkoutType;
  dayName: string;
  date: string;
  actual?: ActualWorkoutData;
  status: "planned" | "completed" | "missed" | "rest" | "syncing";
  onEdit?: () => void;
  isSyncing?: boolean; // Additional syncing flag for real-time updates
}

export default function EnhancedWorkoutCard({
  workout,
  dayName,
  date,
  actual,
  status,
  onEdit,
  isSyncing = false,
}: EnhancedWorkoutCardProps) {
  const { unit } = useUnits();
  const isCompleted = status === "completed";
  const isMissed = status === "missed";
  const isRest = status === "rest" || workout.type === "Rest";
  const isSyncingState = status === "syncing" || isSyncing;

  // Show actual data if completed, otherwise show planned
  const displayDistance = isCompleted && actual ? actual.distance : workout.distance || 0;

  // Get card border color and effects based on status
  const getBorderColor = () => {
    if (isSyncingState) return "border-blue-500/50";
    if (isCompleted) return "border-green-500/50";
    if (isMissed) return "border-red-500/50";
    if (isRest) return "border-slate-600";
    return "border-slate-700";
  };

  // Get card className with animations
  const getCardClassName = () => {
    const base = "bg-slate-800 rounded-lg p-4 border transition-all";

    if (isSyncingState) {
      return `${base} ${getBorderColor()} animate-pulse hover:border-slate-600`;
    }

    return `${base} ${getBorderColor()} hover:border-slate-600`;
  };

  // Get status badge
  const getStatusBadge = () => {
    if (isSyncingState) {
      return (
        <div className="flex items-center gap-1 text-xs font-semibold text-blue-400">
          <Loader2 className="w-3 h-3 animate-spin" />
          Syncing...
        </div>
      );
    }
    if (isCompleted) {
      return (
        <div className="flex items-center gap-1 text-xs font-semibold text-green-400">
          <CheckCircle className="w-3 h-3" />
          Completed
        </div>
      );
    }
    if (isMissed) {
      return (
        <div className="flex items-center gap-1 text-xs font-semibold text-red-400">
          <XCircle className="w-3 h-3" />
          Missed
        </div>
      );
    }
    return null;
  };

  // Get workout type color
  const getWorkoutTypeColor = () => {
    switch (workout.type) {
      case "EasyRun":
        return "bg-green-900/30 text-green-300";
      case "TempoRun":
        return "bg-orange-900/30 text-orange-300";
      case "Intervals":
      case "HillRepeats":
        return "bg-red-900/30 text-red-300";
      case "LongRun":
        return "bg-purple-900/30 text-purple-300";
      case "Rest":
        return "bg-slate-800 text-slate-400";
      default:
        return "bg-blue-900/30 text-blue-300";
    }
  };

  if (isRest) {
    return (
      <div className={`bg-slate-800 rounded-lg p-4 border ${getBorderColor()}`}>
        <div className="text-slate-400 text-sm mb-2">{dayName}</div>
        <div className="text-center py-6">
          <div className="text-slate-500 text-lg font-medium">Rest Day</div>
        </div>
      </div>
    );
  }

  return (
    <div className={getCardClassName()}>
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="text-slate-400 text-sm font-medium">{dayName}</div>
        {getStatusBadge()}
      </div>

      {/* Workout Type Badge */}
      <div className="mb-3">
        <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${getWorkoutTypeColor()}`}>
          {workout.customName || workout.type}
        </span>
      </div>

      {/* Distance */}
      <div className="mb-3">
        <div className="flex items-baseline gap-2">
          <span className="text-white font-bold text-2xl">
            {formatDistance(displayDistance, unit)}
          </span>
          {isCompleted && actual && actual.distance !== (workout.distance || 0) && (
            <span className="text-slate-500 text-sm line-through">
              {formatDistance(workout.distance || 0, unit)}
            </span>
          )}
        </div>
      </div>

      {/* Heart Rate Zone */}
      {workout.heartRateZone && (
        <div className="mb-3">
          <span className="text-xs font-semibold px-2 py-1 rounded bg-blue-900/30 text-blue-300">
            {workout.heartRateZone}
          </span>
        </div>
      )}

      {/* Description */}
      <p className="text-slate-400 text-sm mb-3 line-clamp-2">{workout.description}</p>

      {/* Actual Data (if completed) */}
      {isCompleted && actual && (
        <div className="mt-4 pt-4 border-t border-slate-700">
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <div className="text-slate-500 mb-1">Duration</div>
              <div className="text-slate-300 font-semibold flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {formatDuration(actual.duration)}
              </div>
            </div>
            <div>
              <div className="text-slate-500 mb-1">Elevation</div>
              <div className="text-slate-300 font-semibold flex items-center gap-1">
                <TrendingUp className="w-3 h-3" />
                {actual.elevationGain}m
              </div>
            </div>
            {actual.averageHeartrate && (
              <div>
                <div className="text-slate-500 mb-1">Avg HR</div>
                <div className="text-slate-300 font-semibold">{actual.averageHeartrate} bpm</div>
              </div>
            )}
            <div>
              <div className="text-slate-500 mb-1">Pace</div>
              <div className="text-slate-300 font-semibold">{actual.pace.toFixed(2)} min/{unit === "miles" ? "mi" : "km"}</div>
            </div>
          </div>

          {/* Match Quality Indicator */}
          {actual.matchQuality && (
            <div className="mt-3 flex items-center gap-2">
              <div className={`text-xs px-2 py-1 rounded ${
                actual.matchQuality === "perfect" ? "bg-green-900/30 text-green-400" :
                actual.matchQuality === "good" ? "bg-blue-900/30 text-blue-400" :
                "bg-yellow-900/30 text-yellow-400"
              }`}>
                {actual.matchQuality === "perfect" && "✓ Perfect Match"}
                {actual.matchQuality === "good" && "~ Good Match"}
                {actual.matchQuality === "partial" && "≈ Partial Match"}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Missed Workout Indicator */}
      {isMissed && (
        <div className="mt-4 pt-4 border-t border-slate-700">
          <div className="text-xs text-red-400/80 flex items-center gap-1">
            <XCircle className="w-3 h-3" />
            Workout was not completed
          </div>
        </div>
      )}

      {/* Edit Button (only for non-completed workouts) */}
      {onEdit && !isCompleted && !isMissed && (
        <button
          onClick={onEdit}
          className="mt-4 w-full text-slate-400 hover:text-white hover:bg-slate-700 text-sm py-2 rounded-lg flex items-center justify-center gap-2 transition-colors border border-slate-700"
        >
          <Edit2 className="w-4 h-4" />
          Edit Workout
        </button>
      )}
    </div>
  );
}

// Helper function to format duration
function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  }
  return `${minutes}:${secs.toString().padStart(2, "0")}`;
}
