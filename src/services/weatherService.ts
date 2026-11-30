import { TTL, coordKey, fetchJson, withCache } from "@/lib/cache";
import type { GeoLocation } from "@/lib/locationStore";

export const WEATHER_SOURCE = "Open-Meteo Forecast API";

export interface WeatherData {
  current: {
    time: string;
    temperature: number;
    feelsLike: number;
    humidity: number;
    precipitation: number;
    windSpeed: number;
    weatherCode: number;
    uvIndex: number;
  };
  hourly: { time: string; temperature: number; precipitation: number; humidity: number }[];
  daily: {
    date: string;
    weatherCode: number;
    tMax: number;
    tMin: number;
    precipitation: number;
    windMax: number;
    uvMax: number;
  }[];
}

interface Raw {
  current: Record<string, number | string>;
  hourly: { time: string[]; temperature_2m: number[]; precipitation: number[]; relative_humidity_2m: number[]; uv_index: number[] };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_sum: number[];
    wind_speed_10m_max: number[];
    uv_index_max: number[];
  };
}

export async function getWeather(loc: GeoLocation) {
  return withCache<WeatherData>(`weather:${coordKey(loc.latitude, loc.longitude)}`, TTL.weather, async () => {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}` +
      `&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,wind_speed_10m,weather_code` +
      `&hourly=temperature_2m,precipitation,relative_humidity_2m,uv_index` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max,uv_index_max` +
      `&forecast_days=7&timezone=auto`;
    const r = await fetchJson<Raw>(url);
    const now = String(r.current["time"] ?? "");
    const hourIdx = Math.max(0, r.hourly.time.findIndex((t) => t >= now.slice(0, 13)));
    return {
      current: {
        time: now,
        temperature: Number(r.current["temperature_2m"]),
        feelsLike: Number(r.current["apparent_temperature"]),
        humidity: Number(r.current["relative_humidity_2m"]),
        precipitation: Number(r.current["precipitation"]),
        windSpeed: Number(r.current["wind_speed_10m"]),
        weatherCode: Number(r.current["weather_code"]),
        uvIndex: r.hourly.uv_index[hourIdx] ?? 0,
      },
      hourly: r.hourly.time.slice(hourIdx, hourIdx + 24).map((t, i) => ({
        time: t,
        temperature: r.hourly.temperature_2m[hourIdx + i] ?? 0,
        precipitation: r.hourly.precipitation[hourIdx + i] ?? 0,
        humidity: r.hourly.relative_humidity_2m[hourIdx + i] ?? 0,
      })),
      daily: r.daily.time.map((d, i) => ({
        date: d,
        weatherCode: r.daily.weather_code[i] ?? 0,
        tMax: r.daily.temperature_2m_max[i] ?? 0,
        tMin: r.daily.temperature_2m_min[i] ?? 0,
        precipitation: r.daily.precipitation_sum[i] ?? 0,
        windMax: r.daily.wind_speed_10m_max[i] ?? 0,
        uvMax: r.daily.uv_index_max[i] ?? 0,
      })),
    };
  });
}

export interface GeoResult {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  admin1?: string;
}

export async function searchLocations(q: string): Promise<GeoResult[]> {
  if (q.trim().length < 2) return [];
  const r = await fetchJson<{ results?: GeoResult[] }>(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q.trim())}&count=6&language=en&format=json`,
  );
  return r.results ?? [];
}

const CODES: Record<number, string> = {
  0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast", 45: "Fog", 48: "Rime fog",
  51: "Light drizzle", 53: "Drizzle", 55: "Heavy drizzle", 61: "Light rain", 63: "Rain", 65: "Heavy rain",
  71: "Light snow", 73: "Snow", 75: "Heavy snow", 80: "Rain showers", 81: "Rain showers", 82: "Violent showers",
  95: "Thunderstorm", 96: "Thunderstorm, hail", 99: "Thunderstorm, hail",
};
export const weatherLabel = (code: number) => CODES[code] ?? "—";
export type WeatherKind = "sun" | "partly" | "cloud" | "fog" | "rain" | "snow" | "storm";
export function weatherKind(code: number): WeatherKind {
  if (code <= 1) return "sun";
  if (code === 2) return "partly";
  if (code === 3) return "cloud";
  if (code < 50) return "fog";
  if (code >= 95) return "storm";
  if (code >= 71 && code <= 77) return "snow";
  return "rain";
}
