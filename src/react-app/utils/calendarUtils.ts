import { TrainingPlanType } from "@/shared/types";
import { format, parseISO } from "date-fns";

// Generate iCal format for calendar import
export function generateICalendar(trainingPlan: TrainingPlanType): string {
  const now = new Date();
  const timestamp = format(now, "yyyyMMdd'T'HHmmss'Z'");

  let icalContent = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//RunPlan//Training Plan//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${trainingPlan.name}`,
    "X-WR-TIMEZONE:UTC",
  ].join("\r\n");

  // Add events for each workout
  trainingPlan.weeks.forEach((week) => {
    week.days.forEach((day) => {
      if (day.workout) {
        const workout = day.workout;
        const dateStr = format(parseISO(day.date), "yyyyMMdd");
        const summary =
          workout.customName || workout.type.replace(/([A-Z])/g, " $1").trim();

        let description = workout.description;
        if (workout.distance) {
          description += `\\nDistance: ${workout.distance} miles`;
        }
        if (workout.heartRateZone) {
          description += `\\nHeart Rate Zone: ${workout.heartRateZone}`;
        }

        icalContent +=
          "\r\n" +
          [
            "BEGIN:VEVENT",
            `UID:${trainingPlan.id}-${day.date}-${workout.id}@ultraplan.app`,
            `DTSTAMP:${timestamp}`,
            `DTSTART;VALUE=DATE:${dateStr}`,
            `DTEND;VALUE=DATE:${dateStr}`,
            `SUMMARY:${summary}`,
            `DESCRIPTION:${description.replace(/\n/g, "\\n")}`,
            `LOCATION:Training`,
            `STATUS:CONFIRMED`,
            `SEQUENCE:0`,
            "END:VEVENT",
          ].join("\r\n");
      }
    });
  });

  icalContent += "\r\nEND:VCALENDAR";
  return icalContent;
}

// Download iCal file
export function exportToICalendar(trainingPlan: TrainingPlanType) {
  const icalContent = generateICalendar(trainingPlan);
  const blob = new Blob([icalContent], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${trainingPlan.name.replace(/[^a-z0-9]/gi, "_")}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// Generate Google Calendar URL
export function getGoogleCalendarUrl(trainingPlan: TrainingPlanType): string {
  // For Google Calendar, we'll use the iCal file method
  // User needs to download and import the .ics file
  return "";
}

// Export to Outlook (uses same iCal format)
export function exportToOutlook(trainingPlan: TrainingPlanType) {
  // Outlook also uses .ics format
  exportToICalendar(trainingPlan);
}
