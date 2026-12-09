import { useState } from "react";
import { X, Save } from "lucide-react";
import {
  WorkoutType,
  WorkoutTypeType,
  HeartRateZoneType,
} from "@/shared/types";
import { useUnits } from "@/react-app/hooks/useUnits";
import {
  formatDistanceShort,
  formatDistance,
  getUnitShort,
} from "@/react-app/utils/unitConversion";

interface WorkoutEditorProps {
  workout: WorkoutType;
  onSave: (workout: WorkoutType) => void;
  onCancel: () => void;
}

export default function WorkoutEditor({
  workout,
  onSave,
  onCancel,
}: WorkoutEditorProps) {
  const { unit } = useUnits();
  const [editedWorkout, setEditedWorkout] = useState<WorkoutType>(workout);

  const workoutTypeOptions: { value: WorkoutTypeType; label: string }[] = [
    { value: "EasyRun", label: "Easy Run" },
    { value: "LongRun", label: "Long Run" },
    { value: "TempoRun", label: "Tempo Run" },
    { value: "Intervals", label: "Intervals" },
    { value: "HillRepeats", label: "Hill Repeats" },
    { value: "Rest", label: "Rest" },
    { value: "CrossTraining", label: "Cross Training" },
    { value: "Yoga", label: "Yoga" },
    { value: "StrengthAndConditioning", label: "Strength and Conditioning" },
    { value: "Pilates", label: "Pilates" },
    { value: "Custom", label: "Custom" },
  ];

  // Helper function to check if workout type uses minutes instead of distance
  const isMinutesBasedWorkout = (type: WorkoutTypeType) => {
    return [
      "CrossTraining",
      "Yoga",
      "StrengthAndConditioning",
      "Pilates",
    ].includes(type);
  };

  const heartRateZones: { value: HeartRateZoneType; label: string }[] = [
    { value: "Zone1", label: "ZONE1 - 93-111 bpm" },
    { value: "Zone2", label: "ZONE2 - 111-130 bpm" },
    { value: "Zone3", label: "ZONE3 - 130-148 bpm" },
    { value: "Zone4", label: "ZONE4 - 148-167 bpm" },
    { value: "Zone5", label: "ZONE5 - 167-185 bpm" },
  ];

  const calculateTotalDistance = () => {
    const distance1 = editedWorkout.distance || 0;
    const distance2 = editedWorkout.workout2?.distance || 0;
    return distance1 + distance2;
  };

  const handleSave = () => {
    onSave(editedWorkout);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="card-gradient rounded-2xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold">Edit Workout</h3>
          <button onClick={onCancel} className="p-1 hover:bg-secondary rounded">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          {/* Workout Type */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Type (Workout 1):
            </label>
            <select
              value={editedWorkout.type}
              onChange={(e) =>
                setEditedWorkout({
                  ...editedWorkout,
                  type: e.target.value as WorkoutTypeType,
                  customName:
                    e.target.value === "Custom"
                      ? editedWorkout.customName || ""
                      : null,
                })
              }
              className="w-full p-3 bg-secondary border border-custom rounded-xl focus:outline-none focus:ring-2 focus:ring-accent"
            >
              {workoutTypeOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {/* Custom Workout Name */}
          {editedWorkout.type === "Custom" && (
            <>
              <div>
                <label className="block text-sm font-medium mb-2">
                  Custom Workout Name:
                </label>
                <input
                  type="text"
                  value={editedWorkout.customName || ""}
                  onChange={(e) =>
                    setEditedWorkout({
                      ...editedWorkout,
                      customName: e.target.value,
                    })
                  }
                  className="w-full p-3 bg-secondary border border-custom rounded-xl focus:outline-none focus:ring-2 focus:ring-accent"
                  placeholder="e.g. Fartlek, Track Work, Recovery Jog"
                />
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="useMinutes"
                  checked={editedWorkout.useMinutes || false}
                  onChange={(e) =>
                    setEditedWorkout({
                      ...editedWorkout,
                      useMinutes: e.target.checked,
                    })
                  }
                  className="w-4 h-4 accent rounded"
                />
                <label htmlFor="useMinutes" className="text-sm font-medium">
                  Measure in minutes instead of distance
                </label>
              </div>
            </>
          )}

          {/* Distance */}
          <div>
            <label className="block text-sm font-medium mb-2">
              {isMinutesBasedWorkout(editedWorkout.type) ||
              (editedWorkout.type === "Custom" && editedWorkout.useMinutes)
                ? "Exercise (Workout 1):"
                : "Distance (Workout 1):"}
            </label>
            <input
              type="number"
              min="0"
              step="0.1"
              value={
                editedWorkout.distance
                  ? isMinutesBasedWorkout(editedWorkout.type) ||
                    (editedWorkout.type === "Custom" &&
                      editedWorkout.useMinutes)
                    ? editedWorkout.distance
                    : formatDistanceShort(editedWorkout.distance, unit)
                  : ""
              }
              onChange={(e) => {
                const value = parseFloat(e.target.value);
                setEditedWorkout({
                  ...editedWorkout,
                  distance:
                    e.target.value && value >= 0
                      ? isMinutesBasedWorkout(editedWorkout.type) ||
                        (editedWorkout.type === "Custom" &&
                          editedWorkout.useMinutes)
                        ? value
                        : unit === "kilometers"
                        ? Math.round((value / 1.60934) * 10) / 10
                        : value
                      : null,
                });
              }}
              className="w-full p-3 bg-secondary border border-custom rounded-xl focus:outline-none focus:ring-2 focus:ring-accent"
              placeholder={
                isMinutesBasedWorkout(editedWorkout.type) ||
                (editedWorkout.type === "Custom" && editedWorkout.useMinutes)
                  ? "minutes"
                  : getUnitShort(unit)
              }
            />
          </div>

          {/* Heart Rate Zone */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Zone (Workout 1):
            </label>
            <select
              value={editedWorkout.heartRateZone || ""}
              onChange={(e) =>
                setEditedWorkout({
                  ...editedWorkout,
                  heartRateZone: (e.target.value as HeartRateZoneType) || null,
                })
              }
              className="w-full p-3 bg-secondary border border-custom rounded-xl focus:outline-none focus:ring-2 focus:ring-accent"
            >
              <option value="">Select Zone</option>
              {heartRateZones.map((zone) => (
                <option key={zone.value} value={zone.value}>
                  {zone.label}
                </option>
              ))}
            </select>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Description (Workout 1):
            </label>
            <textarea
              value={editedWorkout.description}
              onChange={(e) =>
                setEditedWorkout({
                  ...editedWorkout,
                  description: e.target.value,
                })
              }
              className="w-full p-3 bg-secondary border border-custom rounded-xl focus:outline-none focus:ring-2 focus:ring-accent resize-none"
              rows={3}
              placeholder="Easy aerobic run - build base fitness"
            />
          </div>

          {/* Double Run Day */}
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="doubleRunDay"
              checked={editedWorkout.isDoubleDay}
              onChange={(e) =>
                setEditedWorkout({
                  ...editedWorkout,
                  isDoubleDay: e.target.checked,
                  workout2: e.target.checked
                    ? {
                        type: "EasyRun",
                        customName: null,
                        distance: null,
                        heartRateZone: null,
                        description: "Evening easy run",
                        useMinutes: false,
                      }
                    : null,
                })
              }
              className="w-4 h-4 accent rounded"
            />
            <label htmlFor="doubleRunDay" className="text-sm font-medium">
              Double Activity Day
            </label>
          </div>

          {/* Second Workout */}
          {editedWorkout.isDoubleDay && editedWorkout.workout2 && (
            <>
              <div>
                <label className="block text-sm font-medium mb-2">
                  Type (Workout 2):
                </label>
                <select
                  value={editedWorkout.workout2.type}
                  onChange={(e) =>
                    setEditedWorkout({
                      ...editedWorkout,
                      workout2: {
                        ...editedWorkout.workout2!,
                        type: e.target.value as WorkoutTypeType,
                        customName:
                          e.target.value === "Custom"
                            ? editedWorkout.workout2!.customName || ""
                            : null,
                      },
                    })
                  }
                  className="w-full p-3 bg-secondary border border-custom rounded-xl focus:outline-none focus:ring-2 focus:ring-accent"
                >
                  {workoutTypeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Custom Workout Name for Workout 2 */}
              {editedWorkout.workout2.type === "Custom" && (
                <>
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Custom Workout Name (Workout 2):
                    </label>
                    <input
                      type="text"
                      value={editedWorkout.workout2.customName || ""}
                      onChange={(e) =>
                        setEditedWorkout({
                          ...editedWorkout,
                          workout2: {
                            ...editedWorkout.workout2!,
                            customName: e.target.value,
                          },
                        })
                      }
                      className="w-full p-3 bg-secondary border border-custom rounded-xl focus:outline-none focus:ring-2 focus:ring-accent"
                      placeholder="e.g. Strides, Core Work, Yoga"
                    />
                  </div>

                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      id="useMinutes2"
                      checked={editedWorkout.workout2.useMinutes || false}
                      onChange={(e) =>
                        setEditedWorkout({
                          ...editedWorkout,
                          workout2: {
                            ...editedWorkout.workout2!,
                            useMinutes: e.target.checked,
                          },
                        })
                      }
                      className="w-4 h-4 accent rounded"
                    />
                    <label
                      htmlFor="useMinutes2"
                      className="text-sm font-medium"
                    >
                      Measure in minutes instead of distance
                    </label>
                  </div>
                </>
              )}

              <div>
                <label className="block text-sm font-medium mb-2">
                  {isMinutesBasedWorkout(editedWorkout.workout2.type) ||
                  (editedWorkout.workout2.type === "Custom" &&
                    editedWorkout.workout2.useMinutes)
                    ? "Exercise (Workout 2):"
                    : "Distance (Workout 2):"}
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  value={
                    editedWorkout.workout2?.distance
                      ? isMinutesBasedWorkout(
                          editedWorkout.workout2?.type || "EasyRun"
                        ) ||
                        (editedWorkout.workout2?.type === "Custom" &&
                          editedWorkout.workout2?.useMinutes)
                        ? editedWorkout.workout2.distance
                        : formatDistanceShort(
                            editedWorkout.workout2.distance,
                            unit
                          )
                      : ""
                  }
                  onChange={(e) => {
                    const value = parseFloat(e.target.value);
                    setEditedWorkout({
                      ...editedWorkout,
                      workout2: {
                        ...editedWorkout.workout2!,
                        distance:
                          e.target.value && value >= 0
                            ? isMinutesBasedWorkout(
                                editedWorkout.workout2?.type || "EasyRun"
                              ) ||
                              (editedWorkout.workout2?.type === "Custom" &&
                                editedWorkout.workout2?.useMinutes)
                              ? value
                              : unit === "kilometers"
                              ? Math.round((value / 1.60934) * 10) / 10
                              : value
                            : null,
                      },
                    });
                  }}
                  className="w-full p-3 bg-secondary border border-custom rounded-xl focus:outline-none focus:ring-2 focus:ring-accent"
                  placeholder={
                    isMinutesBasedWorkout(editedWorkout.workout2.type) ||
                    (editedWorkout.workout2?.type === "Custom" &&
                      editedWorkout.workout2?.useMinutes)
                      ? "minutes"
                      : getUnitShort(unit)
                  }
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Zone (Workout 2):
                </label>
                <select
                  value={editedWorkout.workout2.heartRateZone || ""}
                  onChange={(e) =>
                    setEditedWorkout({
                      ...editedWorkout,
                      workout2: {
                        ...editedWorkout.workout2!,
                        heartRateZone:
                          (e.target.value as HeartRateZoneType) || null,
                      },
                    })
                  }
                  className="w-full p-3 bg-secondary border border-custom rounded-xl focus:outline-none focus:ring-2 focus:ring-accent"
                >
                  <option value="">Select Zone</option>
                  {heartRateZones.map((zone) => (
                    <option key={zone.value} value={zone.value}>
                      {zone.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Description (Workout 2):
                </label>
                <textarea
                  value={editedWorkout.workout2.description}
                  onChange={(e) =>
                    setEditedWorkout({
                      ...editedWorkout,
                      workout2: {
                        ...editedWorkout.workout2!,
                        description: e.target.value,
                      },
                    })
                  }
                  className="w-full p-3 bg-secondary border border-custom rounded-xl focus:outline-none focus:ring-2 focus:ring-accent resize-none"
                  rows={2}
                  placeholder="Evening easy run"
                />
              </div>
            </>
          )}

          {/* Total Distance */}
          <div className="bg-secondary p-3 rounded-xl">
            <div className="text-sm font-medium">
              Total Distance:{" "}
              {calculateTotalDistance() > 0
                ? formatDistance(calculateTotalDistance(), unit)
                : "No distance set"}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4">
            <button
              onClick={handleSave}
              className="flex-1 flex items-center justify-center gap-2 accent py-3 rounded-xl font-medium text-white hover:accent-hover transition-colors"
            >
              <Save className="w-4 h-4" />
              Save
            </button>
            <button
              onClick={onCancel}
              className="flex-1 py-3 bg-secondary border border-custom rounded-xl font-medium hover:bg-card transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
