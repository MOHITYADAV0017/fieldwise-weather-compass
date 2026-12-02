import { TTL, coordKey, fetchJson, withCache } from "@/lib/cache";
import type { GeoLocation } from "@/lib/locationStore";

export const SOIL_DYNAMIC_SOURCE = "Open-Meteo (land-surface model)";
export const SOIL_COMPOSITION_SOURCE = "ISRIC SoilGrids v2.0 (0–5 cm)";

export const TEMP_DEPTHS = ["0cm", "6cm", "18cm", "54cm"] as const;
export const MOISTURE_DEPTHS = ["0_to_1cm", "1_to_3cm", "3_to_9cm", "9_to_27cm", "27_to_81cm"] as const;
export const depthLabel = (d: string) => d.replace("_to_", "–").replace("cm", " cm");

export interface SoilDynamic {
  current: { temperature: Record<string, number>; moisture: Record<string, number> };
  series: Record<string, number | string>[];
}

export async function getSoilDynamic(loc: GeoLocation) {
  return withCache<SoilDynamic>(`soildyn:${coordKey(loc.latitude, loc.longitude)}`, TTL.soilDynamic, async () => {
    const vars = [...TEMP_DEPTHS.map((d) => `soil_temperature_${d}`), ...MOISTURE_DEPTHS.map((d) => `soil_moisture_${d}`)];
    const r = await fetchJson<{ hourly: Record<string, (number | null)[] | string[]> }>(
      `https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&hourly=${vars.join(",")}&past_days=1&forecast_days=2&timezone=auto`,
    );
    const times = (r.hourly["time"] ?? []) as string[];
    const nowIso = new Date().toISOString().slice(0, 13);
    let idx = times.findIndex((t) => t.slice(0, 13) >= nowIso);
    if (idx < 0) idx = times.length - 1;
    const val = (k: string, i: number) => Number((r.hourly[k] as (number | null)[] | undefined)?.[i] ?? 0);
    const temperature: Record<string, number> = {};
    TEMP_DEPTHS.forEach((d) => (temperature[d] = val(`soil_temperature_${d}`, idx)));
    const moisture: Record<string, number> = {};
    MOISTURE_DEPTHS.forEach((d) => (moisture[d] = val(`soil_moisture_${d}`, idx)));
    const start = Math.max(0, idx - 24);
    const series = times.slice(start, idx + 24).map((t, j) => {
      const row: Record<string, number | string> = { time: t };
      TEMP_DEPTHS.forEach((d) => (row[`t_${d}`] = val(`soil_temperature_${d}`, start + j)));
      MOISTURE_DEPTHS.forEach((d) => (row[`m_${d}`] = Math.round(val(`soil_moisture_${d}`, start + j) * 1000) / 10));
      return row;
    });
    return { current: { temperature, moisture }, series };
  });
}

export interface SoilComposition {
  sand: number; // %
  silt: number; // %
  clay: number; // %
  ph: number;
  soc: number; // g/kg
  texture: string;
}

interface SGLayer {
  name: string;
  unit_measure: { d_factor: number };
  depths: { values: { mean: number | null } }[];
}

async function querySoilGrids(
  lat: number,
  lon: number,
): Promise<Omit<SoilComposition, "texture"> | null> {
  const props = ["sand", "silt", "clay", "phh2o", "soc"].map((p) => `property=${p}`).join("&");
  const r = await fetchJson<{ properties: { layers: SGLayer[] } }>(
    `https://rest.isric.org/soilgrids/v2.0/properties/query?lon=${lon.toFixed(4)}&lat=${lat.toFixed(4)}&${props}&depth=0-5cm&value=mean`,
    20000,
  );
  const read = (n: string): number | null => {
    const l = r.properties.layers.find((x) => x.name === n);
    const v = l?.depths[0]?.values.mean;
    return l && v != null ? v / l.unit_measure.d_factor : null;
  };
  const sand = read("sand");
  const silt = read("silt");
  const clay = read("clay");
  const ph = read("phh2o");
  const soc = read("soc");
  if (sand == null || silt == null || clay == null || ph == null || soc == null) return null;
  return { sand: sand / 10, silt: silt / 10, clay: clay / 10, ph, soc };
}

function ring(loc: GeoLocation, km: number) {
  const dLat = km / 111;
  const dLon = km / (111 * Math.cos((loc.latitude * Math.PI) / 180));
  return [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ].map(([a, b]) => ({ lat: loc.latitude + a * dLat, lon: loc.longitude + b * dLon, km }));
}

/** Rough typical values for north-west India, used only when SoilGrids has no data. */
function regionalEstimate(loc: GeoLocation): SoilComposition | null {
  const inNwIndia =
    loc.latitude >= 24 && loc.latitude <= 32 && loc.longitude >= 68 && loc.longitude <= 79.5;
  if (!inNwIndia) return null;
  const sand = 60;
  const silt = 25;
  const clay = 15;
  return {
    sand,
    silt,
    clay,
    ph: 8.0,
    soc: 4,
    texture: `${textureClass(sand, silt, clay)} (regional estimate, not measured)`,
  };
}

export async function getSoilComposition(loc: GeoLocation) {
  try {
    return await withCache<SoilComposition>(
      `soilcomp2:${coordKey(loc.latitude, loc.longitude)}`,
      TTL.soilComposition,
      async () => {
        const points = [
          { lat: loc.latitude, lon: loc.longitude, km: 0 },
          ...ring(loc, 10),
          ...ring(loc, 25),
        ];
        for (const p of points) {
          const s = await querySoilGrids(p.lat, p.lon);
          if (s) {
            const base = textureClass(s.sand, s.silt, s.clay);
            const texture = p.km === 0 ? base : `${base} (nearest data ~${p.km} km away)`;
            return { ...s, texture };
          }
        }
        throw new Error("No SoilGrids data near this location");
      },
    );
  } catch (err) {
    const est = regionalEstimate(loc);
    if (!est) throw err;
    // Short-lived cache so a later SoilGrids recovery is picked up.
    return withCache<SoilComposition>(
      `soilcomp-est:${coordKey(loc.latitude, loc.longitude)}`,
      TTL.soilDynamic,
      async () => est,
    );
  }
}

/** USDA soil texture triangle. */
export function textureClass(sand: number, silt: number, clay: number): string {
  if (silt + 1.5 * clay < 15) return "Sand";
  if (silt + 1.5 * clay >= 15 && silt + 2 * clay < 30) return "Loamy sand";
  if ((clay >= 7 && clay < 20 && sand > 52 && silt + 2 * clay >= 30) || (clay < 7 && silt < 50 && silt + 2 * clay >= 30)) return "Sandy loam";
  if (clay >= 7 && clay < 27 && silt >= 28 && silt < 50 && sand <= 52) return "Loam";
  if ((silt >= 50 && clay >= 12 && clay < 27) || (silt >= 50 && silt < 80 && clay < 12)) return "Silt loam";
  if (silt >= 80 && clay < 12) return "Silt";
  if (clay >= 20 && clay < 35 && silt < 28 && sand > 45) return "Sandy clay loam";
  if (clay >= 27 && clay < 40 && sand > 20 && sand <= 45) return "Clay loam";
  if (clay >= 27 && clay < 40 && sand <= 20) return "Silty clay loam";
  if (clay >= 35 && sand > 45) return "Sandy clay";
  if (clay >= 40 && silt >= 40) return "Silty clay";
  return "Clay";
}

export function phLabel(ph: number) {
  if (ph < 5.5) return "Strongly acidic";
  if (ph < 6.5) return "Slightly acidic";
  if (ph <= 7.5) return "Neutral";
  if (ph <= 8.5) return "Slightly alkaline";
  return "Strongly alkaline";
}
