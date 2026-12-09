import { useState, useEffect } from "react";
import { ArrowLeft, Target, AlertTriangle, CheckCircle } from "lucide-react";
import { Link, useNavigate } from "react-router";
import { generateSimpleTrainingPlan } from "@/react-app/utils/simpleTrainingPlanGenerator";
import { useTrainingPlan } from "@/react-app/hooks/useTrainingPlan";
import ThemeSelector from "@/react-app/components/ThemeSelector";
import UnitsToggle from "@/react-app/components/UnitsToggle";
import { useUnits } from "@/react-app/hooks/useUnits";
import {
  getUnitLabel,
  convertDistance,
} from "@/react-app/utils/unitConversion";
import {
  validateExperienceLevel,
  getRecommendedMileageRange,
  type ValidationResult,
} from "@/react-app/utils/experienceLevelValidator";

export default function CreatePlan() {
  const navigate = useNavigate();
  const { saveTrainingPlan, canCreateNewPlan } = useTrainingPlan();
  const { unit } = useUnits();

  const [formData, setFormData] = useState({
    name: "",
    raceDate: "",
    raceDistance: "Marathon" as
      | "5K"
      | "10K"
      | "HalfMarathon"
      | "Marathon"
      | "50K"
      | "50Mile"
      | "100K"
      | "100Mile",
    maxHeartRate: 0,
    currentWeeklyMiles: 25,
    targetWeeklyMiles: 40,
    experienceLevel: "Beginner" as "Beginner" | "Intermediate" | "Advanced",
    planDuration: 26 as 16 | 26,
    trainingDaysOption: "4days" as "4days" | "custom",
    trainingDays: 4,
    longRunDay: "Sunday" as
      | "Monday"
      | "Tuesday"
      | "Wednesday"
      | "Thursday"
      | "Friday"
      | "Saturday"
      | "Sunday",
    selectedDays: ["Tuesday", "Wednesday", "Saturday", "Sunday"] as (
      | "Monday"
      | "Tuesday"
      | "Wednesday"
      | "Thursday"
      | "Friday"
      | "Saturday"
      | "Sunday"
    )[],
  });

  const [isGenerating, setIsGenerating] = useState(false);
  const [previousUnit, setPreviousUnit] = useState(unit);
  const [validationResult, setValidationResult] =
    useState<ValidationResult | null>(null);

  // Calculate min and max dates for race date picker
  const today = new Date();
  const minDate = today.toISOString().split("T")[0];
  const maxDate = new Date(
    today.getFullYear(),
    today.getMonth() + 18,
    today.getDate()
  )
    .toISOString()
    .split("T")[0];

  // Validate experience level when relevant fields change
  useEffect(() => {
    // Convert to miles for validation if currently in kilometers
    const milesForValidation =
      unit === "kilometers"
        ? convertDistance(formData.currentWeeklyMiles, "kilometers", "miles")
        : formData.currentWeeklyMiles;

    const result = validateExperienceLevel(
      formData.raceDistance,
      formData.experienceLevel,
      milesForValidation,
      formData.currentWeeklyMiles,
      unit
    );
    setValidationResult(result);
  }, [
    formData.raceDistance,
    formData.experienceLevel,
    formData.currentWeeklyMiles,
    unit,
  ]);

  // Convert mileage values when unit changes
  useEffect(() => {
    if (previousUnit !== unit) {
      if (unit === "kilometers") {
        // Converting from miles to kilometers - round up to avoid falling below thresholds
        setFormData((prev) => ({
          ...prev,
          currentWeeklyMiles: Math.ceil(
            convertDistance(prev.currentWeeklyMiles, "miles", "kilometers")
          ),
          targetWeeklyMiles: Math.ceil(
            convertDistance(prev.targetWeeklyMiles, "miles", "kilometers")
          ),
        }));
      } else {
        // Converting from kilometers to miles - round to nearest
        setFormData((prev) => ({
          ...prev,
          currentWeeklyMiles: Math.round(
            convertDistance(prev.currentWeeklyMiles, "kilometers", "miles")
          ),
          targetWeeklyMiles: Math.round(
            convertDistance(prev.targetWeeklyMiles, "kilometers", "miles")
          ),
        }));
      }
      setPreviousUnit(unit);
    }
  }, [unit, previousUnit]);

  // Check if race distance is an ultra
  const isUltraDistance = (
    distance:
      | "5K"
      | "10K"
      | "HalfMarathon"
      | "Marathon"
      | "50K"
      | "50Mile"
      | "100K"
      | "100Mile"
  ) => {
    return ["50K", "50Mile", "100K", "100Mile"].includes(distance);
  };

  // Get base mileage recommendations for a given race distance (Advanced level)
  // These represent the actual peak mileage the plan will achieve
  const getBaseMileageForDistance = (
    distance:
      | "5K"
      | "10K"
      | "HalfMarathon"
      | "Marathon"
      | "50K"
      | "50Mile"
      | "100K"
      | "100Mile"
  ): { current: number; target: number } => {
    switch (distance) {
      case "5K":
        return { current: 18, target: 30 }; // Plan peaks at ~30 miles
      case "10K":
        return { current: 22, target: 40 }; // Plan peaks at ~40 miles
      case "HalfMarathon":
        return { current: 20, target: 40 }; // Plan peaks at ~40 miles
      case "Marathon":
        return { current: 25, target: 50 }; // Plan peaks at ~50 miles
      case "50K":
        return { current: 50, target: 70 }; // Plan peaks at ~70 miles
      case "50Mile":
        return { current: 35, target: 75 }; // Plan peaks at ~75 miles
      case "100K":
        return { current: 60, target: 85 }; // Plan peaks at ~85 miles
      case "100Mile":
        return { current: 70, target: 95 }; // Plan peaks at ~95 miles
      default:
        return { current: 25, target: 50 };
    }
  };

  // Apply experience level factor to mileage
  const applyExperienceFactor = (
    baseMiles: { current: number; target: number },
    experienceLevel: "Beginner" | "Intermediate" | "Advanced"
  ): { current: number; target: number } => {
    let factor = 1.0;
    if (experienceLevel === "Beginner") {
      factor = 0.7;
    } else if (experienceLevel === "Intermediate") {
      factor = 0.85;
    }
    return {
      current: Math.round(baseMiles.current * factor),
      target: Math.round(baseMiles.target * factor),
    };
  };

  // Auto-set target weekly miles based on race distance
  const handleRaceDistanceChange = (
    distance:
      | "5K"
      | "10K"
      | "HalfMarathon"
      | "Marathon"
      | "50K"
      | "50Mile"
      | "100K"
      | "100Mile"
  ) => {
    // For 5K, aim at Beginner runners by default
    // For ultras, prevent Beginner selection
    const newExperienceLevel = isUltraDistance(distance)
      ? formData.experienceLevel === "Beginner"
        ? "Intermediate"
        : formData.experienceLevel
      : distance === "5K"
      ? "Beginner"
      : formData.experienceLevel;

    // Get recommended mileage range from validation thresholds (always in miles)
    const mileageRange = getRecommendedMileageRange(
      distance,
      newExperienceLevel
    );

    if (mileageRange) {
      // Current Weekly Miles = minimum of validation range
      // Target Weekly Miles = maximum of validation range (or capped at 100 for Advanced)
      const targetMiles = mileageRange.max === 999 ? 100 : mileageRange.max;
      const currentMiles =
        distance === "5K" && newExperienceLevel === "Beginner"
          ? 1
          : mileageRange.min;

      // Convert to current unit if needed
      const finalCurrentMiles =
        unit === "kilometers"
          ? Math.ceil(convertDistance(currentMiles, "miles", "kilometers"))
          : currentMiles;
      const finalTargetMiles =
        unit === "kilometers"
          ? Math.ceil(convertDistance(targetMiles, "miles", "kilometers"))
          : targetMiles;

      setFormData({
        ...formData,
        raceDistance: distance,
        experienceLevel: newExperienceLevel,
        currentWeeklyMiles: finalCurrentMiles,
        targetWeeklyMiles: finalTargetMiles,
      });
    } else {
      // Fallback to old method if no range found
      const baseMiles = getBaseMileageForDistance(distance);
      const adjustedMiles = applyExperienceFactor(
        baseMiles,
        newExperienceLevel
      );

      // Convert to current unit if needed
      const finalCurrentMiles =
        unit === "kilometers"
          ? Math.ceil(
              convertDistance(adjustedMiles.current, "miles", "kilometers")
            )
          : adjustedMiles.current;
      const finalTargetMiles =
        unit === "kilometers"
          ? Math.ceil(
              convertDistance(adjustedMiles.target, "miles", "kilometers")
            )
          : adjustedMiles.target;

      setFormData({
        ...formData,
        raceDistance: distance,
        targetWeeklyMiles: finalTargetMiles,
        currentWeeklyMiles: finalCurrentMiles,
        experienceLevel: newExperienceLevel,
      });
    }
  };

  // Handle experience level change
  const handleExperienceLevelChange = (
    experienceLevel: "Beginner" | "Intermediate" | "Advanced"
  ) => {
    // Get recommended mileage range from validation thresholds (always in miles)
    const mileageRange = getRecommendedMileageRange(
      formData.raceDistance,
      experienceLevel
    );

    if (mileageRange) {
      // Current Weekly Miles = minimum of validation range
      // Target Weekly Miles = maximum of validation range (or capped at 100 for Advanced)
      const targetMiles = mileageRange.max === 999 ? 100 : mileageRange.max;
      const currentMiles =
        formData.raceDistance === "5K" && experienceLevel === "Beginner"
          ? 1
          : mileageRange.min;

      // Convert to current unit if needed
      const finalCurrentMiles =
        unit === "kilometers"
          ? Math.ceil(convertDistance(currentMiles, "miles", "kilometers"))
          : currentMiles;
      const finalTargetMiles =
        unit === "kilometers"
          ? Math.ceil(convertDistance(targetMiles, "miles", "kilometers"))
          : targetMiles;

      setFormData({
        ...formData,
        experienceLevel: experienceLevel,
        currentWeeklyMiles: finalCurrentMiles,
        targetWeeklyMiles: finalTargetMiles,
      });
    } else {
      // Fallback to old method if no range found
      const baseMiles = getBaseMileageForDistance(formData.raceDistance);
      const adjustedMiles = applyExperienceFactor(baseMiles, experienceLevel);

      // Convert to current unit if needed
      const finalCurrentMiles =
        unit === "kilometers"
          ? Math.ceil(
              convertDistance(adjustedMiles.current, "miles", "kilometers")
            )
          : adjustedMiles.current;
      const finalTargetMiles =
        unit === "kilometers"
          ? Math.ceil(
              convertDistance(adjustedMiles.target, "miles", "kilometers")
            )
          : adjustedMiles.target;

      setFormData({
        ...formData,
        experienceLevel: experienceLevel,
        targetWeeklyMiles: finalTargetMiles,
        currentWeeklyMiles: finalCurrentMiles,
      });
    }
  };

  const handleTrainingDaysOptionChange = (option: "4days" | "custom") => {
    if (option === "4days") {
      setFormData({
        ...formData,
        trainingDaysOption: option,
        trainingDays: 4,
        selectedDays: ["Tuesday", "Wednesday", "Saturday", "Sunday"],
      });
    } else {
      setFormData({
        ...formData,
        trainingDaysOption: option,
        trainingDays: 0,
        selectedDays: [],
      });
    }
  };

  const handleDayToggle = (
    day:
      | "Monday"
      | "Tuesday"
      | "Wednesday"
      | "Thursday"
      | "Friday"
      | "Saturday"
      | "Sunday"
  ) => {
    const newSelectedDays = formData.selectedDays.includes(day)
      ? formData.selectedDays.filter((d) => d !== day)
      : [...formData.selectedDays, day];

    setFormData({
      ...formData,
      selectedDays: newSelectedDays,
      trainingDays: newSelectedDays.length,
    });
  };

  // Content validation - check for inappropriate language
  const containsInappropriateContent = (text: string): boolean => {
    const inappropriateWords = [
      "fuck",
      "fucked",
      "fucking",
      "fucker",
      "fck",
      "f*ck",
      "shit",
      "shite",
      "sh1t",
      "s*it",
      "ass",
      "arse",
      "asshole",
      "bitch",
      "b1tch",
      "biatch",
      "dick",
      "d1ck",
      "cock",
      "pussy",
      "puss",
      "cunt",
      "sex",
      "sexx",
      "porn",
      "porno",
      "p0rn",
      "xxx",
      "nude",
      "nudes",
      "naked",
      "viagra",
      "cialis",
      "penis",
      "pen1s",
      "vagina",
      "anal",
      "oral",
      "hentai",
      "sexy",
      "horny",
      "slut",
      "whore",
      "bastard",
      "damn",
      "damned",
      "hell",
      "piss",
      "wank",
    ];

    const lowerText = text.toLowerCase().replace(/[^a-z0-9\s]/gi, "");

    // Check for exact word matches and common leetspeak variations
    for (const word of inappropriateWords) {
      const regex = new RegExp(`\\b${word}\\b`, "i");
      if (regex.test(lowerText)) {
        return true;
      }
      // Also check without word boundaries for partial matches in compound words
      if (lowerText.includes(word)) {
        return true;
      }
    }

    return false;
  };

  const handleGenerate = () => {
    if (
      !formData.name ||
      !formData.raceDate ||
      formData.selectedDays.length < 3
    ) {
      alert(
        "Please fill in all required fields and select at least 3 training days."
      );
      return;
    }

    // Check for inappropriate content in plan name
    if (containsInappropriateContent(formData.name)) {
      alert(
        "⚠️ Your plan name contains inappropriate language. Please use a different name."
      );
      return;
    }

    if (!canCreateNewPlan()) {
      alert(
        "You have reached the maximum of 4 training plans. Please delete an existing plan first."
      );
      return;
    }

    setIsGenerating(true);

    // Simulate generation time
    setTimeout(() => {
      try {
        const plan = generateSimpleTrainingPlan(formData);
        saveTrainingPlan(plan);
        setIsGenerating(false);
        navigate("/plan");
      } catch (error) {
        setIsGenerating(false);
        alert(
          error instanceof Error
            ? error.message
            : "Failed to create training plan"
        );
      }
    }, 1000);
  };

  const daysOfWeek: (
    | "Monday"
    | "Tuesday"
    | "Wednesday"
    | "Thursday"
    | "Friday"
    | "Saturday"
    | "Sunday"
  )[] = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ];
  // Race distances with unit-aware labels
  const getRaceDistances = () => {
    if (unit === "kilometers") {
      return [
        { value: "5K", label: "5K (5 km)" },
        { value: "10K", label: "10K (10 km)" },
        { value: "HalfMarathon", label: "Half Marathon (21.1 km)" },
        { value: "Marathon", label: "Marathon (42.2 km)" },
        { value: "50K", label: "50K Ultra (50 km)" },
        { value: "50Mile", label: "50 Mile Ultra (80 km)" },
        { value: "100K", label: "100K Ultra (100 km)" },
        { value: "100Mile", label: "100 Mile Ultra (161 km)" },
      ];
    } else {
      return [
        { value: "5K", label: "5K (3.1 miles)" },
        { value: "10K", label: "10K (6.2 miles)" },
        { value: "HalfMarathon", label: "Half Marathon (13.1 miles)" },
        { value: "Marathon", label: "Marathon (26.2 miles)" },
        { value: "50K", label: "50K Ultra (31 miles)" },
        { value: "50Mile", label: "50 Mile Ultra (50 miles)" },
        { value: "100K", label: "100K Ultra (62 miles)" },
        { value: "100Mile", label: "100 Mile Ultra (100 miles)" },
      ];
    }
  };

  const raceDistances = getRaceDistances();

  return (
    <div className="min-h-screen gradient-bg">
      <header className="flex items-center justify-between p-6">
        <Link
          to="/"
          className="flex items-center gap-3 text-secondary hover:text-primary transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Home
        </Link>
        <div className="flex items-center gap-4">
          <UnitsToggle />
          <ThemeSelector />
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-6 py-8">
        <div className="card-gradient rounded-3xl p-8">
          <div className="text-center mb-8">
            <div className="w-16 h-16 accent rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Target className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-2xl font-bold mb-2">
              Create Your Training Plan
            </h1>
            <p className="text-secondary">
              Generate a personalized training schedule for your race
            </p>
          </div>

          <div className="space-y-6">
            {/* Plan Name */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Plan Name
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder="e.g. Highland Fling Race"
                className="w-full p-4 bg-secondary border border-custom rounded-xl focus:outline-none focus:ring-2 focus:ring-accent"
              />
            </div>

            {/* Race Distance */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Race Distance
              </label>
              <select
                value={formData.raceDistance}
                onChange={(e) =>
                  handleRaceDistanceChange(e.target.value as any)
                }
                className="w-full p-4 bg-secondary border border-custom rounded-xl focus:outline-none focus:ring-2 focus:ring-accent"
              >
                {raceDistances.map((distance) => (
                  <option key={distance.value} value={distance.value}>
                    {distance.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Plan Duration */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Plan Duration
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, planDuration: 26 })}
                  className={`p-4 rounded-xl font-medium transition-all ${
                    formData.planDuration === 26
                      ? "accent text-white shadow-lg"
                      : "bg-secondary border border-custom hover:bg-card"
                  }`}
                >
                  <div className="text-lg font-bold">26 Weeks</div>
                  <div className="text-xs mt-1 opacity-80">
                    Full training cycle
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, planDuration: 16 })}
                  className={`p-4 rounded-xl font-medium transition-all ${
                    formData.planDuration === 16
                      ? "accent text-white shadow-lg"
                      : "bg-secondary border border-custom hover:bg-card"
                  }`}
                >
                  <div className="text-lg font-bold">16 Weeks</div>
                  <div className="text-xs mt-1 opacity-80">
                    Accelerated plan
                  </div>
                </button>
              </div>
              <p className="text-xs text-secondary mt-2">
                {formData.planDuration === 26
                  ? "Comprehensive 26-week plan with gradual progression"
                  : "Condensed 16-week plan for experienced runners"}
              </p>
            </div>

            {/* Race Date */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Target Race Date
              </label>
              <input
                type="date"
                value={formData.raceDate}
                min={minDate}
                max={maxDate}
                onChange={(e) =>
                  setFormData({ ...formData, raceDate: e.target.value })
                }
                className="w-full p-4 bg-secondary border border-custom rounded-xl focus:outline-none focus:ring-2 focus:ring-accent"
              />
              <p className="text-xs text-secondary mt-2">
                Race date must be within the next 18 months
              </p>
            </div>

            {/* Weekly Miles */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Current Weekly {getUnitLabel(unit)}
                </label>
                <input
                  type="number"
                  min="1"
                  value={formData.currentWeeklyMiles}
                  onChange={(e) => {
                    const value = parseInt(e.target.value);
                    setFormData({
                      ...formData,
                      currentWeeklyMiles: value > 0 ? value : 0,
                    });
                  }}
                  className="w-full p-4 bg-secondary border border-custom rounded-xl focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">
                  Target Weekly {getUnitLabel(unit)}
                </label>
                <input
                  type="number"
                  min="1"
                  value={formData.targetWeeklyMiles}
                  onChange={(e) => {
                    const value = parseInt(e.target.value);
                    setFormData({
                      ...formData,
                      targetWeeklyMiles: value > 0 ? value : 0,
                    });
                  }}
                  className="w-full p-4 bg-secondary border border-custom rounded-xl focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>
            </div>

            {/* Validation Message */}
            {validationResult && (
              <div
                className={`p-4 rounded-xl flex items-start gap-3 ${
                  validationResult.isSuggestedStarting
                    ? "bg-blue-500/10 border border-blue-500/20"
                    : validationResult.isAppropriate
                    ? "bg-green-500/10 border border-green-500/20"
                    : "bg-yellow-500/10 border border-yellow-500/20"
                }`}
              >
                {validationResult.isSuggestedStarting ? (
                  <CheckCircle className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
                ) : validationResult.isAppropriate ? (
                  <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
                )}
                <div className="flex-1">
                  <p
                    className={`text-sm ${
                      validationResult.isSuggestedStarting
                        ? "text-blue-600 dark:text-blue-400"
                        : validationResult.isAppropriate
                        ? "text-green-600 dark:text-green-400"
                        : "text-yellow-600 dark:text-yellow-400"
                    }`}
                  >
                    {validationResult.message}
                  </p>
                  {validationResult.suggestedLevel && (
                    <button
                      type="button"
                      onClick={() =>
                        handleExperienceLevelChange(
                          validationResult.suggestedLevel!
                        )
                      }
                      className="mt-2 text-xs font-medium underline hover:no-underline text-yellow-600 dark:text-yellow-400"
                    >
                      Switch to {validationResult.suggestedLevel} Level
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Novice hint for very low weekly volume in 5K Beginner */}
            {formData.raceDistance === "5K" &&
              formData.experienceLevel === "Beginner" &&
              formData.currentWeeklyMiles <= 5 && (
                <div className="mt-2 p-3 rounded-lg bg-blue-500/10 border border-blue-500/20 text-xs text-blue-600 dark:text-blue-400">
                  Starting from 1–5 miles/week? Consider a gentle, walk-run
                  approach for the first few weeks and increase gradually. The
                  plan will scale volume safely.
                </div>
              )}

            {/* Max Heart Rate */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Max Heart Rate
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={formData.maxHeartRate || ""}
                onChange={(e) => {
                  // Only allow digits, strip everything else
                  const sanitized = e.target.value.replace(/[^0-9]/g, "");

                  if (sanitized === "") {
                    setFormData({ ...formData, maxHeartRate: 0 });
                    return;
                  }

                  const value = parseInt(sanitized);
                  if (value > 290) {
                    setFormData({ ...formData, maxHeartRate: 290 });
                  } else {
                    setFormData({ ...formData, maxHeartRate: value });
                  }
                }}
                placeholder="e.g. 189"
                className="w-full p-4 bg-secondary border border-custom rounded-xl focus:outline-none focus:ring-2 focus:ring-accent"
              />
            </div>

            {/* Experience Level */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Experience Level
              </label>
              <select
                value={formData.experienceLevel}
                onChange={(e) =>
                  handleExperienceLevelChange(e.target.value as any)
                }
                className="w-full p-4 bg-secondary border border-custom rounded-xl focus:outline-none focus:ring-2 focus:ring-accent"
              >
                {!isUltraDistance(formData.raceDistance) && (
                  <option value="Beginner">Beginner (0-2 years)</option>
                )}
                <option value="Intermediate">Intermediate (2-5 years)</option>
                <option value="Advanced">Advanced (5+ years)</option>
              </select>
              {isUltraDistance(formData.raceDistance) && (
                <p className="text-xs text-secondary mt-2">
                  Note: Beginner level is only available for Half Marathon and
                  Marathon distances
                </p>
              )}
              <p className="text-xs text-secondary mt-2">
                Mileage recommendations update automatically based on experience
                level
              </p>
            </div>

            {/* Long Run Day */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Long Run Day
              </label>
              <select
                value={formData.longRunDay}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    longRunDay: e.target.value as any,
                  })
                }
                className="w-full p-4 bg-secondary border border-custom rounded-xl focus:outline-none focus:ring-2 focus:ring-accent"
              >
                <option value="Monday">Monday</option>
                <option value="Tuesday">Tuesday</option>
                <option value="Wednesday">Wednesday</option>
                <option value="Thursday">Thursday</option>
                <option value="Friday">Friday</option>
                <option value="Saturday">Saturday</option>
                <option value="Sunday">Sunday</option>
              </select>
            </div>

            {/* Training Days */}
            <div>
              <label className="block text-sm font-medium mb-4">
                Training Days
              </label>

              {/* Training Days Option */}
              <div className="grid grid-cols-2 gap-3 mb-4">
                <button
                  type="button"
                  onClick={() => handleTrainingDaysOptionChange("4days")}
                  className={`p-3 rounded-xl font-medium transition-all ${
                    formData.trainingDaysOption === "4days"
                      ? "accent text-white"
                      : "bg-secondary border border-custom hover:bg-card"
                  }`}
                >
                  4 Days
                </button>
                <button
                  type="button"
                  onClick={() => handleTrainingDaysOptionChange("custom")}
                  className={`p-3 rounded-xl font-medium transition-all ${
                    formData.trainingDaysOption === "custom"
                      ? "accent text-white"
                      : "bg-secondary border border-custom hover:bg-card"
                  }`}
                >
                  Custom (7 Days)
                </button>
              </div>

              {/* Day Selection */}
              {formData.trainingDaysOption === "custom" && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                  {daysOfWeek.map((day) => (
                    <button
                      key={day}
                      type="button"
                      onClick={() => handleDayToggle(day)}
                      className={`p-3 rounded-xl font-medium transition-all ${
                        formData.selectedDays.includes(day)
                          ? "accent text-white"
                          : "bg-secondary border border-custom hover:bg-card"
                      }`}
                    >
                      {day.slice(0, 3)}
                    </button>
                  ))}
                </div>
              )}

              {/* Selected Days Summary */}
              <div className="bg-secondary p-3 rounded-xl">
                <p className="text-sm">
                  <span className="font-medium">Selected Days:</span>{" "}
                  {formData.selectedDays.join(", ")} (
                  {formData.selectedDays.length} days)
                </p>
                <p className="text-sm mt-1">
                  <span className="font-medium">Long Run:</span>{" "}
                  {formData.longRunDay}
                </p>
              </div>
            </div>

            {/* Generate Button */}
            <button
              onClick={handleGenerate}
              disabled={isGenerating}
              className="w-full accent py-4 rounded-xl font-semibold text-white hover:accent-hover transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isGenerating
                ? "Generating Training Plan..."
                : "Complete Form to Generate Plan"}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
