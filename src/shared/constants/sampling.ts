export const samplingFields = [
  ["previous", "Previous ABW (g)"],
  ["present", "Present ABW (g)"],
  ["weightGain", "Weight Gain (g)"],
  ["adg", "ADG (g/day)"],
  ["sr", "Est. SR (%)"],
  ["biomass", "Est. Biomass (kg)"],
  ["totalFeed", "Est. Total Feed Used (kg)"],
  ["fcr", "FCR"],
] as const;

export type SamplingFieldKey = (typeof samplingFields)[number][0];
