import type { Thresholds } from "@/lib/settingsStore";
import type { WeatherData } from "./weatherService";
import type { SoilDynamic } from "./soilService";

export type AlertType = "Frost" | "Drought" | "Heavy Rainfall" | "Heatwave" | "High Wind" | "Disease Risk";
export type Severity = "info" | "warning" | "critical";

export interface FarmAlert {
  id: string;
  type: AlertType;
  severity: Severity;
  date: string;
  value: string;
  threshold: string;
  action: string;
}

/** Client-side alert generation: compare forecast & soil data with the user's thresholds. */
export function generateAlerts(w: WeatherData, soil: SoilDynamic | null, t: Thresholds): FarmAlert[] {
  const out: FarmAlert[] = [];
  for (const d of w.daily) {
    if (d.tMin < t.frostC)
      out.push({
        id: `frost-${d.date}`, type: "Frost", date: d.date,
        severity: d.tMin < t.frostC - 3 ? "critical" : "warning",
        value: `${d.tMin.toFixed(1)}°C min`, threshold: `< ${t.frostC}°C`,
        action: "Irrigate lightly in the evening and cover nursery beds.",
      });
    if (d.tMax > t.heatC)
      out.push({
        id: `heat-${d.date}`, type: "Heatwave", date: d.date,
        severity: d.tMax > t.heatC + 3 ? "critical" : "warning",
        value: `${d.tMax.toFixed(1)}°C max`, threshold: `> ${t.heatC}°C`,
        action: "Irrigate early morning; avoid spraying in midday heat.",
      });
    if (d.windMax > t.windKmh)
      out.push({
        id: `wind-${d.date}`, type: "High Wind", date: d.date,
        severity: d.windMax > t.windKmh * 1.5 ? "critical" : "warning",
        value: `${d.windMax.toFixed(0)} km/h`, threshold: `> ${t.windKmh} km/h`,
        action: "Postpone spraying; stake tall crops.",
      });
    if (d.precipitation > t.rainMm)
      out.push({
        id: `rain-${d.date}`, type: "Heavy Rainfall", date: d.date,
        severity: d.precipitation > t.rainMm * 1.5 ? "critical" : "warning",
        value: `${d.precipitation.toFixed(0)} mm`, threshold: `> ${t.rainMm} mm/day`,
        action: "Clear field drainage and delay fertiliser application.",
      });
  }
  const weekRain = w.daily.reduce((s, d) => s + d.precipitation, 0);
  const topMoist = soil ? (soil.current.moisture["3_to_9cm"] ?? 1) : 1;
  if (weekRain < 2 && topMoist < 0.15)
    out.push({
      id: "drought", type: "Drought", date: w.daily[0]?.date ?? "",
      severity: topMoist < 0.08 ? "critical" : "warning",
      value: `${weekRain.toFixed(1)} mm / 7 days, ${(topMoist * 100).toFixed(0)}% moisture`,
      threshold: "< 2 mm and < 15% moisture",
      action: "Plan irrigation; mulch to reduce evaporation.",
    });
  const next = w.hourly;
  const humid = next.filter((h) => h.humidity > 85 && h.temperature >= 18 && h.temperature <= 30).length;
  if (humid >= 8)
    out.push({
      id: "disease", type: "Disease Risk", date: w.daily[0]?.date ?? "",
      severity: humid >= 16 ? "warning" : "info",
      value: `${humid} humid hours in next 24h`, threshold: "≥ 8 h at >85% RH, 18–30°C",
      action: "Scout for fungal disease; consider preventive spray.",
    });
  const rank: Record<Severity, number> = { critical: 0, warning: 1, info: 2 };
  return out.sort((a, b) => rank[a.severity] - rank[b.severity] || a.date.localeCompare(b.date));
}
