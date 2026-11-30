import { useSyncExternalStore } from "react";

export interface GeoLocation {
  id: number | string;
  name: string;
  admin1?: string;
  country?: string;
  latitude: number;
  longitude: number;
}

export const DEFAULT_LOCATION: GeoLocation = {
  id: 1264728,
  name: "Ludhiana",
  admin1: "Punjab",
  country: "India",
  latitude: 30.901,
  longitude: 75.8573,
};

const KEY = "ks_active_location";
const listeners = new Set<() => void>();
let cached: GeoLocation | null = null;

function get(): GeoLocation {
  if (cached) return cached;
  try {
    const raw = localStorage.getItem(KEY);
    cached = raw ? (JSON.parse(raw) as GeoLocation) : DEFAULT_LOCATION;
  } catch {
    cached = DEFAULT_LOCATION;
  }
  return cached;
}

export function setActiveLocation(loc: GeoLocation) {
  cached = loc;
  localStorage.setItem(KEY, JSON.stringify(loc));
  listeners.forEach((l) => l());
}

export function useActiveLocation(): GeoLocation {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    get,
    () => DEFAULT_LOCATION,
  );
}

export const formatPlace = (l: GeoLocation) => [l.name, l.admin1, l.country].filter(Boolean).join(", ");
