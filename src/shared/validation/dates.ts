export const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Validates whether string is in YYYY-MM-DD format.
 */
export function isValidDateString(date: string): boolean {
  if (!DATE_REGEX.test(date)) return false;
  const d = new Date(date);
  return !isNaN(d.getTime());
}

const TIME_24H_REGEX = /^(\d{1,2}):(\d{2})(?::\d{2})?$/;

/**
 * Formats a 24-hour time string (e.g. "16:00") into 12-hour AM/PM format (e.g. "4:00 PM").
 */
export function formatTime12h(time?: string | null): string {
  if (!time) return "";
  const trimmed = time.trim();
  if (!trimmed) return "";
  if (/\b(am|pm)\b/i.test(trimmed)) return trimmed;

  const match = TIME_24H_REGEX.exec(trimmed);
  if (!match) return trimmed;

  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return trimmed;
  }

  const period = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${hour12}:${String(minute).padStart(2, "0")} ${period}`;
}

/**
 * Formats a feeding timing name with its optional AM/PM time.
 */
export function formatTimingLabel(name: string, time?: string | null): string {
  const formattedTime = formatTime12h(time);
  return formattedTime ? `${name} (${formattedTime})` : name;
}
