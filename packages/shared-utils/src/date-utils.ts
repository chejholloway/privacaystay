import {
  format,
  parseISO,
  differenceInDays,
  addDays,
  isAfter,
  isBefore,
} from "date-fns";

/**
 * Format a date string for display
 */
export function formatDate(
  dateString: string,
  formatStr: string = "MMM dd, yyyy"
): string {
  try {
    const date = parseISO(dateString);
    return format(date, formatStr);
  } catch (error) {
    console.error("Error formatting date:", error);
    return dateString;
  }
}

/**
 * Calculate the number of nights between check-in and check-out dates
 */
export function calculateNights(checkIn: string, checkOut: string): number {
  try {
    const checkInDate = parseISO(checkIn);
    const checkOutDate = parseISO(checkOut);
    return differenceInDays(checkOutDate, checkInDate);
  } catch (error) {
    console.error("Error calculating nights:", error);
    return 0;
  }
}

/**
 * Check if a date range is valid (check-out after check-in)
 */
export function isValidDateRange(checkIn: string, checkOut: string): boolean {
  try {
    const checkInDate = parseISO(checkIn);
    const checkOutDate = parseISO(checkOut);
    return isAfter(checkOutDate, checkInDate);
  } catch (_error) {
    return false;
  }
}

/**
 * Get date range as array of date strings
 */
export function getDateRange(startDate: string, endDate: string): string[] {
  const dates: string[] = [];
  const start = parseISO(startDate);
  const end = parseISO(endDate);

  let currentDate = start;
  while (
    isBefore(currentDate, end) ||
    currentDate.getTime() === end.getTime()
  ) {
    dates.push(format(currentDate, "yyyy-MM-dd"));
    currentDate = addDays(currentDate, 1);
  }

  return dates;
}

/**
 * Format date range for display
 */
export function formatDateRange(checkIn: string, checkOut: string): string {
  const checkInFormatted = formatDate(checkIn, "MMM dd");
  const checkOutFormatted = formatDate(checkOut, "MMM dd, yyyy");
  return `${checkInFormatted} - ${checkOutFormatted}`;
}
