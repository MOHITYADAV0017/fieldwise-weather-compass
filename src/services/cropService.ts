/**
 * Crop recommendation.
 * TODO: replace `recommendCrops` with POST /api/recommend-crop (Python scikit-learn model).
 * Keep the CropInput / CropRecommendation shapes so the UI needs no changes.
 */
export type Season = "Kharif" | "Rabi" | "Zaid";

export interface CropInput {
  ph: number;
  moisture: number; // volumetric %
  temperature: number; // °C
  rainfall: number; // mm (7-day)
  n?: number;
  p?: number;
  k?: number;
  season: Season;
}

export interface CropRecommendation {
  crop: string;
  match: number; // 0-100
  reasons: string[];
}

interface Profile {
  crop: string;
  ph: [number, number];
  temp: [number, number];
  moisture: [number, number];
  rain: [number, number];
  seasons: Season[];
}

const CROPS: Profile[] = [
  { crop: "Rice", ph: [5.5, 7], temp: [22, 35], moisture: [30, 50], rain: [40, 200], seasons: ["Kharif"] },
  { crop: "Wheat", ph: [6, 7.5], temp: [10, 25], moisture: [18, 32], rain: [0, 30], seasons: ["Rabi"] },
  { crop: "Maize", ph: [5.8, 7.5], temp: [18, 32], moisture: [20, 35], rain: [10, 80], seasons: ["Kharif", "Zaid"] },
  { crop: "Cotton", ph: [6, 8], temp: [21, 35], moisture: [15, 30], rain: [10, 70], seasons: ["Kharif"] },
  { crop: "Chickpea", ph: [6, 8], temp: [10, 28], moisture: [12, 25], rain: [0, 20], seasons: ["Rabi"] },
  { crop: "Mustard", ph: [6, 7.8], temp: [8, 25], moisture: [12, 25], rain: [0, 20], seasons: ["Rabi"] },
  { crop: "Moong (Green gram)", ph: [6.2, 7.5], temp: [25, 38], moisture: [15, 28], rain: [0, 40], seasons: ["Zaid", "Kharif"] },
  { crop: "Watermelon", ph: [6, 7.5], temp: [24, 38], moisture: [15, 28], rain: [0, 25], seasons: ["Zaid"] },
  { crop: "Sugarcane", ph: [6, 7.8], temp: [20, 38], moisture: [25, 45], rain: [15, 150], seasons: ["Kharif", "Zaid"] },
  { crop: "Soybean", ph: [6, 7.5], temp: [20, 32], moisture: [22, 38], rain: [20, 120], seasons: ["Kharif"] },
  { crop: "Barley", ph: [6.5, 8.5], temp: [8, 24], moisture: [12, 25], rain: [0, 20], seasons: ["Rabi"] },
];

function fit(v: number, [lo, hi]: [number, number]) {
  if (v >= lo && v <= hi) return 1;
  const span = hi - lo || 1;
  const d = v < lo ? lo - v : v - hi;
  return Math.max(0, 1 - d / span);
}

export async function recommendCrops(input: CropInput): Promise<CropRecommendation[]> {
  return CROPS.map((c) => {
    const s = {
      ph: fit(input.ph, c.ph),
      temp: fit(input.temperature, c.temp),
      moisture: fit(input.moisture, c.moisture),
      rain: fit(input.rainfall, c.rain),
      season: c.seasons.includes(input.season) ? 1 : 0.35,
    };
    const score = s.ph * 0.2 + s.temp * 0.25 + s.moisture * 0.2 + s.rain * 0.1 + s.season * 0.25;
    const reasons: string[] = [];
    if (s.season === 1) reasons.push(`Suited to ${input.season} season`);
    if (s.temp === 1) reasons.push(`Temperature ${input.temperature.toFixed(0)}°C is in its ideal range`);
    if (s.ph === 1) reasons.push(`Soil pH ${input.ph.toFixed(1)} fits well`);
    if (s.moisture === 1) reasons.push(`Soil moisture is adequate`);
    if (reasons.length === 0) reasons.push("Partial match on current conditions");
    return { crop: c.crop, match: Math.round(score * 100), reasons };
  })
    .sort((a, b) => b.match - a.match)
    .slice(0, 5);
}

export function currentSeason(date = new Date()): Season {
  const m = date.getMonth() + 1;
  if (m >= 6 && m <= 10) return "Kharif";
  if (m >= 11 || m <= 3) return "Rabi";
  return "Zaid";
}
