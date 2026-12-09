import { TrainingPlanType } from "@/shared/types";

// Export training plan as JSON file
export function exportPlanToFile(
  trainingPlan: TrainingPlanType,
  stravaMaxHR?: number
) {
  // If Strava max HR is provided, create a copy with updated maxHeartRate
  const planToExport = stravaMaxHR
    ? { ...trainingPlan, maxHeartRate: stravaMaxHR }
    : trainingPlan;

  const planData = JSON.stringify(planToExport, null, 2);
  const blob = new Blob([planData], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  const fileName = `${trainingPlan.name.replace(/[^a-z0-9]/gi, "_")}_plan.json`;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// Import training plan from JSON file
export function importPlanFromFile(
  file: File
): Promise<TrainingPlanType | null> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const planData = JSON.parse(content);

        // Basic validation
        if (
          !planData.id ||
          !planData.name ||
          !planData.weeks ||
          !Array.isArray(planData.weeks)
        ) {
          throw new Error("Invalid training plan format");
        }

        resolve(planData as TrainingPlanType);
      } catch (error) {
        console.error("Error parsing training plan:", error);
        reject(error);
      }
    };

    reader.onerror = () => {
      reject(new Error("Error reading file"));
    };

    reader.readAsText(file);
  });
}

// Export all training plans as a single backup file
export function exportAllPlans(plans: TrainingPlanType[]) {
  const backupData = {
    version: "1.0",
    exportDate: new Date().toISOString(),
    plans: plans,
  };

  const planData = JSON.stringify(backupData, null, 2);
  const blob = new Blob([planData], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  const fileName = `ultraplan_backup_${
    new Date().toISOString().split("T")[0]
  }.json`;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// Import multiple plans from backup file
export function importAllPlans(file: File): Promise<TrainingPlanType[] | null> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const backupData = JSON.parse(content);

        // Check if it's a backup file or a single plan
        if (backupData.plans && Array.isArray(backupData.plans)) {
          resolve(backupData.plans as TrainingPlanType[]);
        } else if (backupData.id && backupData.weeks) {
          // Single plan file
          resolve([backupData as TrainingPlanType]);
        } else {
          throw new Error("Invalid backup file format");
        }
      } catch (error) {
        console.error("Error parsing backup file:", error);
        reject(error);
      }
    };

    reader.onerror = () => {
      reject(new Error("Error reading file"));
    };

    reader.readAsText(file);
  });
}
