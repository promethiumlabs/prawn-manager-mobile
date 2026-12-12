/**
 * Calculates Days of Culture (DOC) from stocking date to active date.
 * Clamps negative values to 0.
 * Formula: Math.max(0, Math.floor((Date.parse(date) - Date.parse(stocking)) / 86400000))
 * Supports both string representations and Date instances.
 */
export function calculateDoc(
  stockingDate: string | Date,
  recordDate: string | Date
): number {
  const stockingMs =
    typeof stockingDate === "string" ? Date.parse(stockingDate) : stockingDate.getTime();
  const recordMs =
    typeof recordDate === "string" ? Date.parse(recordDate) : recordDate.getTime();

  if (isNaN(stockingMs) || isNaN(recordMs)) {
    return 0;
  }

  return Math.max(0, Math.floor((recordMs - stockingMs) / 86400000));
}

// Alias matching Web and Mobile naming
export const doc = calculateDoc;
