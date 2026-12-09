/**
 * Date validation utilities for Strava data fetching
 * Users can only fetch data for dates up to today
 */

export const TODAY = new Date(); // Current date from requirements

/**
 * Check if a date is in the future (cannot fetch Strava data)
 * @param dateString - Date string in YYYY-MM-DD format
 * @returns true if date is in the future
 */
export function isFutureDate(dateString: string): boolean {
  const checkDate = new Date(dateString);
  return checkDate > TODAY;
}

/**
 * Check if a week contains any future dates
 * @param weekStart - Week start date in YYYY-MM-DD format
 * @param weekEnd - Week end date in YYYY-MM-DD format
 * @returns Object with isFuture flag and helper message
 */
export function isWeekInFuture(
  weekStart: string,
  weekEnd: string
): {
  isFuture: boolean;
  message?: string;
  partiallyFuture: boolean;
} {
  const startDate = new Date(weekStart);
  const endDate = new Date(weekEnd);

  if (startDate > TODAY) {
    return {
      isFuture: true,
      partiallyFuture: false,
      message: `This week starts on ${weekStart}, which is in the future. Strava data only available up to ${
        TODAY.toISOString().split("T")[0]
      }.`,
    };
  }

  if (endDate > TODAY) {
    return {
      isFuture: false,
      partiallyFuture: true,
      message: `This week extends into the future. Only Strava data up to ${
        TODAY.toISOString().split("T")[0]
      } will be available.`,
    };
  }

  return {
    isFuture: false,
    partiallyFuture: false,
  };
}

/**
 * Get the maximum date that can be used for Strava fetching
 */
export function getMaxFetchDate(): string {
  return TODAY.toISOString().split("T")[0];
}

/**
 * Format today's date for display
 */
export function getTodayFormatted(): string {
  return TODAY.toLocaleDateString("en-GB", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}
