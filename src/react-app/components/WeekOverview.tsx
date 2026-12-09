import { format, parseISO } from "date-fns";
import { WeekType } from "@/shared/types";
import { useUnits } from "@/react-app/hooks/useUnits";
import {
  formatDistance,
  convertDistance,
} from "@/react-app/utils/unitConversion";

interface WeekOverviewProps {
  weeks: WeekType[];
  onWeekSelect: (weekNumber: number) => void;
  selectedWeek: number | null;
}

export default function WeekOverview({
  weeks,
  onWeekSelect,
  selectedWeek,
}: WeekOverviewProps) {
  const { unit } = useUnits();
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

  const getWorkoutTypeIcons = (week: WeekType) => {
    const workoutTypes = week.days
      .filter((day) => day.workout)
      .map((day) => day.workout!.type);

    const typeColors: Record<string, string> = {
      LongRun: "bg-green-500",
      EasyRun: "bg-blue-500",
      TempoRun: "bg-orange-500",
      Intervals: "bg-red-500",
      HillRepeats: "bg-purple-500",
      Rest: "bg-gray-500",
      StrenghAndConditioning: "bg-yellow-500",
    };

    return (
      <div className="flex gap-1 mt-2">
        {workoutTypes.map((type, index) => (
          <div
            key={index}
            className={`w-3 h-3 rounded ${typeColors[type] || "bg-gray-500"}`}
            title={type}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
      {weeks.map((week) => {
        const isRaceWeek = week.weekNumber === 26;
        const hasRaceDay = week.days.some(
          (day) => day.workout?.description === "Race Day"
        );

        const isSelected = selectedWeek === week.weekNumber;

        return (
          <button
            key={week.weekNumber}
            onClick={() => onWeekSelect(week.weekNumber)}
            className={`rounded-xl p-4 text-left hover:glow transition-all duration-300 group ${
              isRaceWeek && hasRaceDay
                ? "bg-red-600 border-2 border-red-400"
                : "card-gradient"
            } ${
              isSelected
                ? "ring-4 ring-blue-500 ring-offset-2 ring-offset-background scale-105 shadow-2xl"
                : ""
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span
                className={`px-2 py-1 rounded-full text-xs font-medium text-white ${getPhaseColor(
                  week.phase
                )}`}
              >
                {week.phase}
              </span>
              <span
                className={`text-xs ${
                  isRaceWeek && hasRaceDay ? "text-red-100" : "text-secondary"
                }`}
              >
                Week {week.weekNumber}
              </span>
            </div>

            {isRaceWeek && hasRaceDay && (
              <div className="text-center mb-2">
                <div className="text-xs font-bold text-white bg-red-700 px-2 py-1 rounded-full">
                  RACE WEEK
                </div>
              </div>
            )}

            <div className="mb-2">
              <div className="text-sm text-secondary">
                {format(parseISO(week.startDate), "MMM d")} -{" "}
                {format(parseISO(week.endDate), "MMM d")}
              </div>
            </div>

            <div className="mb-2">
              {isRaceWeek && hasRaceDay ? (
                <span className="text-lg font-bold text-white">Race Day</span>
              ) : (
                <span className="text-lg font-bold">
                  {formatDistance(week.totalMiles, unit)}
                </span>
              )}
            </div>

            {getWorkoutTypeIcons(week)}
          </button>
        );
      })}
    </div>
  );
}
