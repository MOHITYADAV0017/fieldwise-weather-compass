export interface Thresholds {
  frostC: number;
  heatC: number;
  windKmh: number;
  rainMm: number;
}

export const DEFAULT_THRESHOLDS: Thresholds = { frostC: 2, heatC: 42, windKmh: 40, rainMm: 50 };

/** Shape stored in user_settings.thresholds. */
export interface DbThresholds { frost: number; heatwave: number; wind: number; rain: number }

const num = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) ? v : d);

export function thresholdsFromDb(raw: unknown): Thresholds {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    frostC: num(r["frost"], DEFAULT_THRESHOLDS.frostC),
    heatC: num(r["heatwave"], DEFAULT_THRESHOLDS.heatC),
    windKmh: num(r["wind"], DEFAULT_THRESHOLDS.windKmh),
    rainMm: num(r["rain"], DEFAULT_THRESHOLDS.rainMm),
  };
}

export function thresholdsToDb(t: Thresholds): DbThresholds {
  return { frost: t.frostC, heatwave: t.heatC, wind: t.windKmh, rain: t.rainMm };
}
