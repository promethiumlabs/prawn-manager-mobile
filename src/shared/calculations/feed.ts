import type { DailyRecord } from "../types/records.types";

/**
 * Sums all feed quantities for a given record.
 * Handles numbers and numeric strings.
 */
export function sumFeed(quantities: Record<string, number | string>): number {
  return Object.values(quantities).reduce((acc: number, val) => {
    const num = Number(val);
    return acc + (isNaN(num) ? 0 : num);
  }, 0);
}

/**
 * Calculates total cumulative feed up to and including the given date for a specific pond.
 * Matches: date <= targetDate
 */
export function cumulative(
  feedRecords: DailyRecord[],
  pondId: string,
  date: string
): number {
  return feedRecords
    .filter((x) => x.pondId === pondId && x.date <= date)
    .reduce((n, x) => n + sumFeed(x.quantities), 0);
}

/**
 * Calculates the live displayed accumulated feed while editing.
 * Avoids double-counting today's feed by subtracting the saved record's contribution
 * from the historical cumulative total before adding the live uncommitted total.
 */
export function calculateLiveCumulative(
  feedRecords: DailyRecord[],
  pondId: string,
  date: string,
  existingRecord: DailyRecord | null | undefined,
  liveQuantities: Record<string, number | string>
): number {
  const currentLiveTotal = sumFeed(liveQuantities);
  const existingSavedTotal = existingRecord ? sumFeed(existingRecord.quantities) : 0;
  const historicalTotalWithExisting = cumulative(feedRecords, pondId, date);
  return historicalTotalWithExisting - existingSavedTotal + currentLiveTotal;
}
