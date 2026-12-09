import { useState, useEffect } from "react";
import { TrainingPlanType, WorkoutType } from "@/shared/types";
import { generateSimpleTrainingPlan } from "@/react-app/utils/simpleTrainingPlanGenerator";

export function useTrainingPlan() {
  const [trainingPlans, setTrainingPlans] = useState<TrainingPlanType[]>(() => {
    const saved = localStorage.getItem("ultraflow-training-plans");
    return saved ? JSON.parse(saved) : [];
  });

  const [currentPlanId, setCurrentPlanId] = useState<string | null>(() => {
    const savedCurrentId = localStorage.getItem("ultraflow-current-plan-id");
    return savedCurrentId || null;
  });

  // Get current active plan
  const trainingPlan =
    trainingPlans.find((plan) => plan.id === currentPlanId) || null;

  useEffect(() => {
    localStorage.setItem(
      "ultraflow-training-plans",
      JSON.stringify(trainingPlans)
    );
  }, [trainingPlans]);

  useEffect(() => {
    if (currentPlanId) {
      localStorage.setItem("ultraflow-current-plan-id", currentPlanId);
    } else {
      localStorage.removeItem("ultraflow-current-plan-id");
    }
  }, [currentPlanId]);

  const saveTrainingPlan = (plan: TrainingPlanType) => {
    setTrainingPlans((prevPlans) => {
      const existingIndex = prevPlans.findIndex((p) => p.id === plan.id);
      let updatedPlans;

      if (existingIndex >= 0) {
        // Update existing plan
        updatedPlans = [...prevPlans];
        updatedPlans[existingIndex] = plan;
      } else {
        // Check if we already have 4 plans - don't allow adding more
        if (prevPlans.length >= 4) {
          throw new Error(
            "Maximum of 4 training plans allowed. Please delete an existing plan first."
          );
        }

        // Add new plan
        updatedPlans = [...prevPlans, plan];
      }

      return updatedPlans;
    });

    // Set this as the current plan
    setCurrentPlanId(plan.id);
  };

  const deletePlan = (planId: string) => {
    setTrainingPlans((prevPlans) => {
      const updatedPlans = prevPlans.filter((plan) => plan.id !== planId);

      // If we deleted the current plan, set current to the most recent remaining plan
      if (currentPlanId === planId) {
        const newCurrentId =
          updatedPlans.length > 0
            ? updatedPlans[updatedPlans.length - 1].id
            : null;
        setCurrentPlanId(newCurrentId);
      }

      return updatedPlans;
    });
  };

  const setCurrentPlan = (planId: string | null) => {
    setCurrentPlanId(planId);
  };

  const clearAllPlans = () => {
    setTrainingPlans([]);
    setCurrentPlanId(null);
  };

  const updateWorkout = (
    weekNumber: number,
    dayIndex: number,
    updatedWorkout: WorkoutType
  ) => {
    if (!trainingPlan) return;

    // Recalculate weekly mileage for the updated week (only count running workouts, not exercise minutes)
    const isMinutesBasedWorkout = (workout: any) => {
      // Check if it's a predefined exercise type
      if (
        [
          "CrossTraining",
          "Yoga",
          "StrengthAndConditioning",
          "Pilates",
        ].includes(workout.type)
      ) {
        return true;
      }
      // Check if it's a Custom workout with useMinutes enabled
      if (workout.type === "Custom" && workout.useMinutes) {
        return true;
      }
      return false;
    };

    const calculateWeeklyMiles = (days: any[]) => {
      return days.reduce((total, day) => {
        if (day.workout) {
          // Only add distance if it's a running workout (not minutes-based)
          const distance1 = !isMinutesBasedWorkout(day.workout)
            ? day.workout.distance || 0
            : 0;
          const distance2 =
            day.workout.workout2 && !isMinutesBasedWorkout(day.workout.workout2)
              ? day.workout.workout2.distance || 0
              : 0;
          return total + distance1 + distance2;
        }
        return total;
      }, 0);
    };

    const updatedPlan = {
      ...trainingPlan,
      weeks: trainingPlan.weeks.map((week) => {
        if (week.weekNumber === weekNumber) {
          const updatedWeek = {
            ...week,
            days: week.days.map((day, index) => {
              if (index === dayIndex) {
                return {
                  ...day,
                  workout: updatedWorkout,
                };
              }
              return day;
            }),
          };

          // Recalculate total miles for this week
          updatedWeek.totalMiles = Math.round(
            calculateWeeklyMiles(updatedWeek.days)
          );

          return updatedWeek;
        }
        return week;
      }),
    };

    saveTrainingPlan(updatedPlan);
  };

  const canCreateNewPlan = () => {
    return trainingPlans.length < 4;
  };

  const importPlan = (plan: TrainingPlanType) => {
    try {
      saveTrainingPlan(plan);
      return true;
    } catch (error) {
      console.error("Error importing plan:", error);
      return false;
    }
  };

  const importPlans = (plans: TrainingPlanType[]) => {
    try {
      // Check if importing would exceed limit
      const availableSlots = 4 - trainingPlans.length;
      if (plans.length > availableSlots) {
        throw new Error(
          `Can only import ${availableSlots} more plan(s). You currently have ${trainingPlans.length} plan(s).`
        );
      }

      // Import all plans
      plans.forEach((plan) => saveTrainingPlan(plan));
      return true;
    } catch (error) {
      console.error("Error importing plans:", error);
      throw error;
    }
  };

  // Regenerate existing 5K plans using latest templates and logic
  const regenerateFiveKPlans = () => {
    setTrainingPlans((prevPlans) => {
      const updated = prevPlans.map((plan) => {
        if (plan.raceDistance !== "5K") return plan;

        // Determine plan duration based on number of weeks
        const planDuration = plan.weeks.length <= 16 ? 16 : 26;

        const regenerated = generateSimpleTrainingPlan({
          name: plan.name,
          raceDate: plan.raceDate,
          raceDistance: plan.raceDistance as any,
          maxHeartRate: plan.maxHeartRate,
          currentWeeklyMiles:
            plan.experienceLevel === "Beginner" && plan.currentWeeklyMiles < 1
              ? 1
              : plan.currentWeeklyMiles,
          targetWeeklyMiles: plan.targetWeeklyMiles,
          experienceLevel: plan.experienceLevel as any,
          planDuration: planDuration as 16 | 26,
          trainingDays: plan.trainingDays,
          longRunDay: plan.longRunDay as any,
          selectedDays: plan.selectedDays as any,
        });

        // Preserve original id and createdAt so it updates in place
        return {
          ...regenerated,
          id: plan.id,
          createdAt: plan.createdAt,
        } as TrainingPlanType;
      });
      return updated;
    });
  };

  return {
    trainingPlan, // Current active plan
    trainingPlans, // All plans
    saveTrainingPlan,
    deletePlan,
    setCurrentPlan,
    clearAllPlans,
    updateWorkout,
    canCreateNewPlan,
    importPlan,
    importPlans,
    regenerateFiveKPlans,
  };
}
