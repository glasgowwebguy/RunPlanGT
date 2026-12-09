import jsPDF from "jspdf";
import { format, parseISO } from "date-fns";
import { TrainingPlanType, WorkoutTypes } from "@/shared/types";

// Calculate heart rate zones based on max heart rate
function calculateHeartRateZones(maxHeartRate: number) {
  return {
    Zone1: {
      range: `${Math.round(maxHeartRate * 0.5)}-${Math.round(
        maxHeartRate * 0.6
      )} bpm`,
      name: "Active Recovery",
      description: "Very easy, conversational pace",
    },
    Zone2: {
      range: `${Math.round(maxHeartRate * 0.6)}-${Math.round(
        maxHeartRate * 0.7
      )} bpm`,
      name: "Base/Aerobic",
      description: "Easy, comfortable pace",
    },
    Zone3: {
      range: `${Math.round(maxHeartRate * 0.7)}-${Math.round(
        maxHeartRate * 0.8
      )} bpm`,
      name: "Tempo",
      description: "Moderately hard, sustainable pace",
    },
    Zone4: {
      range: `${Math.round(maxHeartRate * 0.8)}-${Math.round(
        maxHeartRate * 0.9
      )} bpm`,
      name: "Lactate Threshold",
      description: "Hard, race pace effort",
    },
    Zone5: {
      range: `${Math.round(maxHeartRate * 0.9)}-${Math.round(
        maxHeartRate * 1.0
      )} bpm`,
      name: "VO2 Max",
      description: "Very hard, maximum effort",
    },
  };
}

export function exportToPDF(plan: TrainingPlanType, stravaMaxHR?: number) {
  const pdf = new jsPDF();
  const pageHeight = pdf.internal.pageSize.height;
  let yPos = 20;

  // Use Strava max HR if available, otherwise use plan's max HR
  const effectiveMaxHR = stravaMaxHR || plan.maxHeartRate;

  // Title
  pdf.setFontSize(20);
  pdf.text(plan.name, 20, yPos);
  yPos += 15;

  // Plan details
  pdf.setFontSize(12);
  pdf.text(`Race Date: ${format(parseISO(plan.raceDate), "PPP")}`, 20, yPos);
  yPos += 8;
  pdf.text(`Distance: ${plan.raceDistance}`, 20, yPos);
  yPos += 8;
  pdf.text(`Max Heart Rate: ${effectiveMaxHR} bpm`, 20, yPos);
  if (stravaMaxHR) {
    yPos += 6;
    pdf.setFontSize(9);
    pdf.text(`(from Strava data)`, 20, yPos);
    pdf.setFontSize(12);
  }
  yPos += 8;
  pdf.text(`Experience Level: ${plan.experienceLevel}`, 20, yPos);
  yPos += 15;

  // Heart Rate Zones
  pdf.setFontSize(14);
  pdf.text("Heart Rate Zones", 20, yPos);
  yPos += 10;
  pdf.setFontSize(10);

  const heartRateZones = calculateHeartRateZones(effectiveMaxHR);
  Object.entries(heartRateZones).forEach(([zone, info]) => {
    if (yPos > pageHeight - 20) {
      pdf.addPage();
      yPos = 20;
    }
    pdf.text(`${zone}: ${info.range} - ${info.name}`, 20, yPos);
    yPos += 6;
  });
  yPos += 10;

  // Weekly breakdown
  pdf.setFontSize(14);
  pdf.text("Training Schedule", 20, yPos);
  yPos += 10;

  plan.weeks.forEach((week) => {
    if (yPos > pageHeight - 50) {
      pdf.addPage();
      yPos = 20;
    }

    pdf.setFontSize(12);
    pdf.text(
      `Week ${week.weekNumber} (${week.phase}) - ${week.totalMiles} miles`,
      20,
      yPos
    );
    yPos += 8;
    pdf.text(
      `${format(parseISO(week.startDate), "MMM d")} - ${format(
        parseISO(week.endDate),
        "MMM d"
      )}`,
      20,
      yPos
    );
    yPos += 10;

    pdf.setFontSize(10);
    week.days.forEach((day) => {
      if (day.workout) {
        const workout = day.workout;
        let workoutText = `${day.dayName}: ${WorkoutTypes[workout.type]}`;
        if (workout.distance) {
          workoutText += ` - ${workout.distance}mi`;
        }
        if (workout.heartRateZone) {
          workoutText += ` (${workout.heartRateZone})`;
        }
        if (workout.isDoubleDay && workout.workout2) {
          workoutText += ` + ${WorkoutTypes[workout.workout2.type]}`;
          if (workout.workout2.distance) {
            workoutText += ` - ${workout.workout2.distance}mi`;
          }
        }

        pdf.text(workoutText, 25, yPos);
        yPos += 6;

        if (workout.description) {
          pdf.setFontSize(8);
          pdf.text(workout.description, 30, yPos);
          pdf.setFontSize(10);
          yPos += 5;
        }
      }
    });
    yPos += 5;
  });

  pdf.save(`${plan.name.replace(/\s+/g, "_")}_training_plan.pdf`);
}

export function exportToCSV(plan: TrainingPlanType, stravaMaxHR?: number) {
  // Use Strava max HR if available, otherwise use plan's max HR
  const effectiveMaxHR = stravaMaxHR || plan.maxHeartRate;

  // Helper to format workout info
  const formatWorkout = (workout: any) => {
    if (!workout) return "";

    let info =
      WorkoutTypes[workout.type as keyof typeof WorkoutTypes] || workout.type;
    if (workout.customName) {
      info = workout.customName;
    }

    if (workout.distance) {
      // Check if it's a minutes-based workout
      const isMinutes =
        [
          "CrossTraining",
          "Yoga",
          "StrengthAndConditioning",
          "Pilates",
        ].includes(workout.type) ||
        (workout.type === "Custom" && workout.useMinutes);
      info += ` (${workout.distance}${isMinutes ? "min" : "mi"})`;
    }

    if (workout.heartRateZone) {
      info += ` [${workout.heartRateZone}]`;
    }

    if (workout.isDoubleDay && workout.workout2) {
      const workout2TypeName =
        WorkoutTypes[workout.workout2.type as keyof typeof WorkoutTypes] ||
        workout.workout2.type;
      info += ` + ${workout2TypeName}`;
      if (workout.workout2.customName) {
        info = info.replace(workout2TypeName, workout.workout2.customName);
      }
      if (workout.workout2.distance) {
        const isMinutes2 =
          [
            "CrossTraining",
            "Yoga",
            "StrengthAndConditioning",
            "Pilates",
          ].includes(workout.workout2.type) ||
          (workout.workout2.type === "Custom" && workout.workout2.useMinutes);
        info += ` (${workout.workout2.distance}${isMinutes2 ? "min" : "mi"})`;
      }
      if (workout.workout2.heartRateZone) {
        info += ` [${workout.workout2.heartRateZone}]`;
      }
    }

    return info;
  };

  const csvLines: string[] = [];

  // ===== PLAN DETAILS SECTION =====
  csvLines.push("TRAINING PLAN DETAILS");
  csvLines.push("");
  csvLines.push(`Plan Name,"${plan.name}"`);
  csvLines.push(`Race Distance,${plan.raceDistance}`);
  csvLines.push(`Race Date,${format(parseISO(plan.raceDate), "PPP")}`);
  csvLines.push(`Experience Level,${plan.experienceLevel}`);
  csvLines.push(
    `Max Heart Rate,${effectiveMaxHR} bpm${
      stravaMaxHR ? " (from Strava data)" : ""
    }`
  );
  csvLines.push(`Training Days per Week,${plan.trainingDays}`);
  csvLines.push(`Selected Days,"${plan.selectedDays.join(", ")}"`);
  csvLines.push(`Long Run Day,${plan.longRunDay}`);
  csvLines.push(`Total Weeks,${plan.weeks.length}`);
  csvLines.push(
    `Peak Weekly Mileage,${Math.max(
      ...plan.weeks.map((w) => w.totalMiles)
    )} miles`
  );
  csvLines.push("");

  // ===== HEART RATE ZONES SECTION =====
  csvLines.push("HEART RATE ZONES");
  csvLines.push("");
  csvLines.push("Zone,Range,Name,Description");

  const heartRateZones = calculateHeartRateZones(effectiveMaxHR);
  Object.entries(heartRateZones).forEach(([zone, info]) => {
    csvLines.push(
      `${zone},"${info.range}","${info.name}","${info.description}"`
    );
  });
  csvLines.push("");
  csvLines.push("");

  // ===== WEEKLY SCHEDULE SECTION =====
  csvLines.push("TRAINING SCHEDULE");
  csvLines.push("");

  const headers = [
    "Week",
    "Phase",
    "Start Date",
    "End Date",
    "Total Miles",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ];

  csvLines.push(headers.join(","));

  const rows = plan.weeks.map((week) => {
    const dayMap: Record<string, string> = {};

    week.days.forEach((day) => {
      dayMap[day.dayName] = day.workout ? formatWorkout(day.workout) : "Rest";
    });

    return [
      week.weekNumber.toString(),
      week.phase,
      format(parseISO(week.startDate), "yyyy-MM-dd"),
      format(parseISO(week.endDate), "yyyy-MM-dd"),
      week.totalMiles.toString(),
      dayMap["Monday"] || "Rest",
      dayMap["Tuesday"] || "Rest",
      dayMap["Wednesday"] || "Rest",
      dayMap["Thursday"] || "Rest",
      dayMap["Friday"] || "Rest",
      dayMap["Saturday"] || "Rest",
      dayMap["Sunday"] || "Rest",
    ];
  });

  rows.forEach((row) => {
    csvLines.push(row.map((cell) => `"${cell}"`).join(","));
  });

  const csvContent = csvLines.join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  link.setAttribute("href", url);
  link.setAttribute(
    "download",
    `${plan.name.replace(/\s+/g, "_")}_training_plan.csv`
  );
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
