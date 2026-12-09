import { TrainingPlanType } from "@/shared/types";

// Import 4-day plan templates
import fiveKBeginner4Days from "../data/templates/26-week-plans/4days/5K-beginner.json";
import fiveKIntermediate4Days from "../data/templates/26-week-plans/4days/5K-intermediate.json";
import fiveKAdvanced4Days from "../data/templates/26-week-plans/4days/5K-advanced.json";
import tenKBeginner4Days from "../data/templates/26-week-plans/4days/10K-beginner.json";
import tenKIntermediate4Days from "../data/templates/26-week-plans/4days/10K-intermediate.json";
import tenKAdvanced4Days from "../data/templates/26-week-plans/4days/10K-advanced.json";
import halfMarathonBeginner4Days from "../data/templates/26-week-plans/4days/HalfMarathon-beginner.json";
import halfMarathonIntermediate4Days from "../data/templates/26-week-plans/4days/HalfMarathon-intermediate.json";
import halfMarathonAdvanced4Days from "../data/templates/26-week-plans/4days/HalfMarathon-advanced.json";
import marathonBeginner4Days from "../data/templates/26-week-plans/4days/Marathon-beginner.json";
import marathonIntermediate4Days from "../data/templates/26-week-plans/4days/Marathon-intermediate.json";
import marathonAdvanced4Days from "../data/templates/26-week-plans/4days/Marathon-advanced.json";
import fiftyKIntermediate4Days from "../data/templates/26-week-plans/4days/50K-intermediate.json";
import fiftyKAdvanced4Days from "../data/templates/26-week-plans/4days/50K-advanced.json";
import fiftyMileIntermediate4Days from "../data/templates/26-week-plans/4days/50Mile-intermediate.json";
import fiftyMileAdvanced4Days from "../data/templates/26-week-plans/4days/50Mile-advanced.json";
import hundredKIntermediate4Days from "../data/templates/26-week-plans/4days/100K-intermediate.json";
import hundredKAdvanced4Days from "../data/templates/26-week-plans/4days/100K-advanced.json";
import hundredMileIntermediate4Days from "../data/templates/26-week-plans/4days/100Mile-intermediate.json";
import hundredMileAdvanced4Days from "../data/templates/26-week-plans/4days/100Mile-advanced.json";

// Import 5-day plan templates
import fiveKBeginner5Days from "../data/templates/26-week-plans/5days/5K-beginner.json";
import fiveKIntermediate5Days from "../data/templates/26-week-plans/5days/5K-intermediate.json";
import fiveKAdvanced5Days from "../data/templates/26-week-plans/5days/5K-advanced.json";
import tenKBeginner5Days from "../data/templates/26-week-plans/5days/10K-beginner.json";
import tenKIntermediate5Days from "../data/templates/26-week-plans/5days/10K-intermediate.json";
import tenKAdvanced5Days from "../data/templates/26-week-plans/5days/10K-advanced.json";
import halfMarathonBeginner5Days from "../data/templates/26-week-plans/5days/HalfMarathon-beginner.json";
import halfMarathonIntermediate5Days from "../data/templates/26-week-plans/5days/HalfMarathon-intermediate.json";
import halfMarathonAdvanced5Days from "../data/templates/26-week-plans/5days/HalfMarathon-advanced.json";
import marathonBeginner5Days from "../data/templates/26-week-plans/5days/Marathon-beginner.json";
import marathonIntermediate5Days from "../data/templates/26-week-plans/5days/Marathon-intermediate.json";
import marathonAdvanced5Days from "../data/templates/26-week-plans/5days/Marathon-advanced.json";
import fiftyKIntermediate5Days from "../data/templates/26-week-plans/5days/50K-intermediate.json";
import fiftyKAdvanced5Days from "../data/templates/26-week-plans/5days/50K-advanced.json";
import fiftyMileIntermediate5Days from "../data/templates/26-week-plans/5days/50Mile-intermediate.json";
import fiftyMileAdvanced5Days from "../data/templates/26-week-plans/5days/50Mile-advanced.json";
import hundredKIntermediate5Days from "../data/templates/26-week-plans/5days/100K-intermediate.json";
import hundredKAdvanced5Days from "../data/templates/26-week-plans/5days/100K-advanced.json";
import hundredMileIntermediate5Days from "../data/templates/26-week-plans/5days/100Mile-intermediate.json";
import hundredMileAdvanced5Days from "../data/templates/26-week-plans/5days/100Mile-advanced.json";

// Import 6-day plan templates
import fiveKBeginner6Days from "../data/templates/26-week-plans/6days/5K-beginner.json";
import fiveKIntermediate6Days from "../data/templates/26-week-plans/6days/5K-intermediate.json";
import fiveKAdvanced6Days from "../data/templates/26-week-plans/6days/5K-advanced.json";
import tenKBeginner6Days from "../data/templates/26-week-plans/6days/10K-beginner.json";
import tenKIntermediate6Days from "../data/templates/26-week-plans/6days/10K-intermediate.json";
import tenKAdvanced6Days from "../data/templates/26-week-plans/6days/10K-advanced.json";
import halfMarathonBeginner6Days from "../data/templates/26-week-plans/6days/HalfMarathon-beginner.json";
import halfMarathonIntermediate6Days from "../data/templates/26-week-plans/6days/HalfMarathon-intermediate.json";
import halfMarathonAdvanced6Days from "../data/templates/26-week-plans/6days/HalfMarathon-advanced.json";
import marathonBeginner6Days from "../data/templates/26-week-plans/6days/Marathon-beginner.json";
import marathonIntermediate6Days from "../data/templates/26-week-plans/6days/Marathon-intermediate.json";
import marathonAdvanced6Days from "../data/templates/26-week-plans/6days/Marathon-advanced.json";
import fiftyKIntermediate6Days from "../data/templates/26-week-plans/6days/50K-intermediate.json";
import fiftyKAdvanced6Days from "../data/templates/26-week-plans/6days/50K-advanced.json";
import fiftyMileIntermediate6Days from "../data/templates/26-week-plans/6days/50Mile-intermediate.json";
import fiftyMileAdvanced6Days from "../data/templates/26-week-plans/6days/50Mile-advanced.json";
import hundredKIntermediate6Days from "../data/templates/26-week-plans/6days/100K-intermediate.json";
import hundredKAdvanced6Days from "../data/templates/26-week-plans/6days/100K-advanced.json";
import hundredMileIntermediate6Days from "../data/templates/26-week-plans/6days/100Mile-intermediate.json";
import hundredMileAdvanced6Days from "../data/templates/26-week-plans/6days/100Mile-advanced.json";

// Import 7-day plan templates
import fiveKBeginner7Days from "../data/templates/26-week-plans/7days/5K-beginner.json";
import fiveKIntermediate7Days from "../data/templates/26-week-plans/7days/5K-intermediate.json";
import fiveKAdvanced7Days from "../data/templates/26-week-plans/7days/5K-advanced.json";
import tenKBeginner7Days from "../data/templates/26-week-plans/7days/10K-beginner.json";
import tenKIntermediate7Days from "../data/templates/26-week-plans/7days/10K-intermediate.json";
import tenKAdvanced7Days from "../data/templates/26-week-plans/7days/10K-advanced.json";
import halfMarathonBeginner7Days from "../data/templates/26-week-plans/7days/HalfMarathon-beginner.json";
import halfMarathonIntermediate7Days from "../data/templates/26-week-plans/7days/HalfMarathon-intermediate.json";
import halfMarathonAdvanced7Days from "../data/templates/26-week-plans/7days/HalfMarathon-advanced.json";
import marathonBeginner7Days from "../data/templates/26-week-plans/7days/Marathon-beginner.json";
import marathonIntermediate7Days from "../data/templates/26-week-plans/7days/Marathon-intermediate.json";
import marathonAdvanced7Days from "../data/templates/26-week-plans/7days/Marathon-advanced.json";
import fiftyKIntermediate7Days from "../data/templates/26-week-plans/7days/50K-intermediate.json";
import fiftyKAdvanced7Days from "../data/templates/26-week-plans/7days/50K-advanced.json";
import fiftyMileIntermediate7Days from "../data/templates/26-week-plans/7days/50Mile-intermediate.json";
import fiftyMileAdvanced7Days from "../data/templates/26-week-plans/7days/50Mile-advanced.json";
import hundredKIntermediate7Days from "../data/templates/26-week-plans/7days/100K-intermediate.json";
import hundredKAdvanced7Days from "../data/templates/26-week-plans/7days/100K-advanced.json";
import hundredMileIntermediate7Days from "../data/templates/26-week-plans/7days/100Mile-intermediate.json";
import hundredMileAdvanced7Days from "../data/templates/26-week-plans/7days/100Mile-advanced.json";

// Template registry - maps training days + race distance + experience level to template
const templateRegistry4Days: Record<string, any> = {
  "5K-Beginner": fiveKBeginner4Days,
  "5K-Intermediate": fiveKIntermediate4Days,
  "5K-Advanced": fiveKAdvanced4Days,
  "10K-Beginner": tenKBeginner4Days,
  "10K-Intermediate": tenKIntermediate4Days,
  "10K-Advanced": tenKAdvanced4Days,
  "HalfMarathon-Beginner": halfMarathonBeginner4Days,
  "HalfMarathon-Intermediate": halfMarathonIntermediate4Days,
  "HalfMarathon-Advanced": halfMarathonAdvanced4Days,
  "Marathon-Beginner": marathonBeginner4Days,
  "Marathon-Intermediate": marathonIntermediate4Days,
  "Marathon-Advanced": marathonAdvanced4Days,
  "50K-Intermediate": fiftyKIntermediate4Days,
  "50K-Advanced": fiftyKAdvanced4Days,
  "50Mile-Intermediate": fiftyMileIntermediate4Days,
  "50Mile-Advanced": fiftyMileAdvanced4Days,
  "100K-Intermediate": hundredKIntermediate4Days,
  "100K-Advanced": hundredKAdvanced4Days,
  "100Mile-Intermediate": hundredMileIntermediate4Days,
  "100Mile-Advanced": hundredMileAdvanced4Days,
};

const templateRegistry5Days: Record<string, any> = {
  "5K-Beginner": fiveKBeginner5Days,
  "5K-Intermediate": fiveKIntermediate5Days,
  "5K-Advanced": fiveKAdvanced5Days,
  "10K-Beginner": tenKBeginner5Days,
  "10K-Intermediate": tenKIntermediate5Days,
  "10K-Advanced": tenKAdvanced5Days,
  "HalfMarathon-Beginner": halfMarathonBeginner5Days,
  "HalfMarathon-Intermediate": halfMarathonIntermediate5Days,
  "HalfMarathon-Advanced": halfMarathonAdvanced5Days,
  "Marathon-Beginner": marathonBeginner5Days,
  "Marathon-Intermediate": marathonIntermediate5Days,
  "Marathon-Advanced": marathonAdvanced5Days,
  "50K-Intermediate": fiftyKIntermediate5Days,
  "50K-Advanced": fiftyKAdvanced5Days,
  "50Mile-Intermediate": fiftyMileIntermediate5Days,
  "50Mile-Advanced": fiftyMileAdvanced5Days,
  "100K-Intermediate": hundredKIntermediate5Days,
  "100K-Advanced": hundredKAdvanced5Days,
  "100Mile-Intermediate": hundredMileIntermediate5Days,
  "100Mile-Advanced": hundredMileAdvanced5Days,
};

const templateRegistry6Days: Record<string, any> = {
  "5K-Beginner": fiveKBeginner6Days,
  "5K-Intermediate": fiveKIntermediate6Days,
  "5K-Advanced": fiveKAdvanced6Days,
  "10K-Beginner": tenKBeginner6Days,
  "10K-Intermediate": tenKIntermediate6Days,
  "10K-Advanced": tenKAdvanced6Days,
  "HalfMarathon-Beginner": halfMarathonBeginner6Days,
  "HalfMarathon-Intermediate": halfMarathonIntermediate6Days,
  "HalfMarathon-Advanced": halfMarathonAdvanced6Days,
  "Marathon-Beginner": marathonBeginner6Days,
  "Marathon-Intermediate": marathonIntermediate6Days,
  "Marathon-Advanced": marathonAdvanced6Days,
  "50K-Intermediate": fiftyKIntermediate6Days,
  "50K-Advanced": fiftyKAdvanced6Days,
  "50Mile-Intermediate": fiftyMileIntermediate6Days,
  "50Mile-Advanced": fiftyMileAdvanced6Days,
  "100K-Intermediate": hundredKIntermediate6Days,
  "100K-Advanced": hundredKAdvanced6Days,
  "100Mile-Intermediate": hundredMileIntermediate6Days,
  "100Mile-Advanced": hundredMileAdvanced6Days,
};

const templateRegistry7Days: Record<string, any> = {
  "5K-Beginner": fiveKBeginner7Days,
  "5K-Intermediate": fiveKIntermediate7Days,
  "5K-Advanced": fiveKAdvanced7Days,
  "10K-Beginner": tenKBeginner7Days,
  "10K-Intermediate": tenKIntermediate7Days,
  "10K-Advanced": tenKAdvanced7Days,
  "HalfMarathon-Beginner": halfMarathonBeginner7Days,
  "HalfMarathon-Intermediate": halfMarathonIntermediate7Days,
  "HalfMarathon-Advanced": halfMarathonAdvanced7Days,
  "Marathon-Beginner": marathonBeginner7Days,
  "Marathon-Intermediate": marathonIntermediate7Days,
  "Marathon-Advanced": marathonAdvanced7Days,
  "50K-Intermediate": fiftyKIntermediate7Days,
  "50K-Advanced": fiftyKAdvanced7Days,
  "50Mile-Intermediate": fiftyMileIntermediate7Days,
  "50Mile-Advanced": fiftyMileAdvanced7Days,
  "100K-Intermediate": hundredKIntermediate7Days,
  "100K-Advanced": hundredKAdvanced7Days,
  "100Mile-Intermediate": hundredMileIntermediate7Days,
  "100Mile-Advanced": hundredMileAdvanced7Days,
};

/**
 * Load a full training plan template based on training days, race distance, and experience level
 * Returns the complete plan that coaches have pre-configured
 */
export function loadFullPlanTemplate(
  raceDistance: string,
  experienceLevel: string,
  trainingDays: number = 4
): TrainingPlanType | null {
  const key = `${raceDistance}-${experienceLevel}`;

  // Select the appropriate registry based on training days
  let registry: Record<string, any>;
  if (trainingDays === 5) {
    registry = templateRegistry5Days;
  } else if (trainingDays === 6) {
    registry = templateRegistry6Days;
  } else if (trainingDays === 7) {
    registry = templateRegistry7Days;
  } else {
    // Default to 4 days for any other value
    registry = templateRegistry4Days;
  }

  const template = registry[key];

  if (!template) {
    console.warn(
      `No template found for ${key} with ${trainingDays} training days`
    );
    return null;
  }

  // Return a deep copy to avoid mutations
  return JSON.parse(JSON.stringify(template)) as TrainingPlanType;
}
