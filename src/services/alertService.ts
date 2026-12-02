import { supabase } from "@/integrations/supabase/client";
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

// ---- Stored alerts (Supabase `alerts` table) ----

export interface StoredAlert {
  id: string; location_name: string | null; type: string; severity: string;
  value: number | null; threshold: number | null; message: string | null; is_read: boolean; created_at: string;
}

const firstNum = (s: string) => { const m = s.match(/-?\d+(\.\d+)?/); return m ? Number(m[0]) : null; };

/** Message format "YYYY-MM-DD · action"; the date prefix is part of the de-duplication key. */
export const alertMessage = (a: FarmAlert) => `${a.date} · ${a.action}`;
export const alertKey = (location: string, type: string, message: string | null) =>
  `${location}|${type}|${(message ?? "").slice(0, 10)}`;

/** Keep only alerts not already stored for the same location, type and date. */
export function newAlertsOnly(location: string, alerts: FarmAlert[], existing: Pick<StoredAlert, "location_name" | "type" | "message">[]) {
  const seen = new Set(existing.map((e) => alertKey(e.location_name ?? "", e.type, e.message)));
  const out: FarmAlert[] = [];
  for (const a of alerts) {
    const k = alertKey(location, a.type, alertMessage(a));
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(a);
  }
  return out;
}

let queue: Promise<unknown> = Promise.resolve();

/** Saves run one after another so two quick renders can't insert the same alert twice. */
export function saveAlerts(userId: string, location: string, alerts: FarmAlert[]): Promise<number> {
  const run = queue.then(() => saveAlertsNow(userId, location, alerts));
  queue = run.catch(() => 0);
  return run;
}

async function saveAlertsNow(userId: string, location: string, alerts: FarmAlert[]): Promise<number> {
  if (!alerts.length) return 0;
  {
    const { data: existing, error } = await supabase.from("alerts").select("location_name,type,message")
      .eq("location_name", location).gte("created_at", new Date(Date.now() - 21 * 864e5).toISOString());
    if (error) return 0;
    const fresh = newAlertsOnly(location, alerts, existing);
    if (!fresh.length) return 0;
    const { error: e2 } = await supabase.from("alerts").insert(fresh.map((a) => ({
      user_id: userId, location_name: location, type: a.type, severity: a.severity,
      value: firstNum(a.value), threshold: firstNum(a.threshold), message: alertMessage(a),
    })));
    return e2 ? 0 : fresh.length;
  }
}

export async function listStoredAlerts(): Promise<StoredAlert[]> {
  const { data, error } = await supabase.from("alerts").select("*").order("created_at", { ascending: false }).limit(200);
  if (error) throw new Error("Couldn't load your alerts.");
  return data;
}

export async function markAlertsRead(ids: string[]): Promise<void> {
  if (!ids.length) return;
  const { error } = await supabase.from("alerts").update({ is_read: true }).in("id", ids);
  if (error) throw new Error("Couldn't update alerts.");
}
