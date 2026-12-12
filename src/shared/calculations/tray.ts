/**
 * Sums tray check quantities with floating-point roundoff mitigation (3 decimal places).
 */
export function sumTray(quantities: Record<string, number | string>): number {
  const sum = Object.values(quantities).reduce((acc: number, val) => {
    const num = Number(val);
    return acc + (isNaN(num) ? 0 : num);
  }, 0);
  return Math.round(sum * 1000) / 1000;
}
