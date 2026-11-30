/** localStorage cache with TTL and stale fallback. */
export interface Cached<T> {
  data: T;
  savedAt: number;
  /** true when the network failed and an expired copy is shown */
  stale: boolean;
}

const PREFIX = "ks_cache:";

export const TTL = {
  weather: 30 * 60 * 1000,
  soilDynamic: 60 * 60 * 1000,
  soilComposition: 30 * 24 * 60 * 60 * 1000,
  geocode: 7 * 24 * 60 * 60 * 1000,
} as const;

function read<T>(key: string): { data: T; savedAt: number } | null {
  if (typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as { data: T; savedAt: number }) : null;
  } catch {
    return null;
  }
}

function write<T>(key: string, data: T) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify({ data, savedAt: Date.now() }));
  } catch {
    /* storage full — ignore */
  }
}

export async function withCache<T>(key: string, ttl: number, fetcher: () => Promise<T>): Promise<Cached<T>> {
  const hit = read<T>(key);
  if (hit && Date.now() - hit.savedAt < ttl) return { ...hit, stale: false };
  try {
    const data = await fetcher();
    write(key, data);
    return { data, savedAt: Date.now(), stale: false };
  } catch (err) {
    if (hit) return { ...hit, stale: true };
    throw err;
  }
}

export async function fetchJson<T>(url: string, timeoutMs = 12000): Promise<T> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(t);
  }
}

export const coordKey = (lat: number, lon: number) => `${lat.toFixed(2)},${lon.toFixed(2)}`;
