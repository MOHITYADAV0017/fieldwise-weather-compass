export interface Thresholds {
  frostC: number;
  heatC: number;
  windKmh: number;
  rainMm: number;
}

export const DEFAULT_THRESHOLDS: Thresholds = { frostC: 2, heatC: 42, windKmh: 40, rainMm: 50 };

export function getThresholds(): Thresholds {
  try {
    const raw = localStorage.getItem("ks_thresholds");
    return raw ? { ...DEFAULT_THRESHOLDS, ...(JSON.parse(raw) as Partial<Thresholds>) } : DEFAULT_THRESHOLDS;
  } catch {
    return DEFAULT_THRESHOLDS;
  }
}
