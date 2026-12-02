import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { Loader2, RefreshCw, Sprout } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useActiveLocation } from "@/lib/locationStore";
import { getWeather } from "@/services/weatherService";
import { getSoilComposition, getSoilDynamic } from "@/services/soilService";
import { Button } from "@/components/ui/button";
import {
  recommendCrops,
  currentSeason,
  type CropRecommendation,
  type Season,
} from "@/services/cropService";

export const Route = createFileRoute("/_app/crop-advisor")({
  head: () => ({
    meta: [
      { title: "Crop Advisor — KrishiSense" },
      { name: "description", content: "Enter soil and weather values for ranked crop suggestions." },
      { property: "og:title", content: "Crop Advisor — KrishiSense" },
      { property: "og:description", content: "Enter soil and weather values for ranked crop suggestions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

const SEASONS: Season[] = ["Kharif", "Rabi", "Zaid"];

const inputClass =
  "h-11 w-full rounded-xl border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50";

function Field({
  label,
  hint,
  value,
  onChange,
  disabled,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  return (
    <label className="block text-sm">
      <span className="font-medium">{label}</span>
      {hint ? <span className="ml-1 text-xs text-muted-foreground">{hint}</span> : null}
      <input
        type="number"
        inputMode="decimal"
        step="any"
        className={`${inputClass} mt-1`}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

function Page() {
  const [season, setSeason] = useState<Season>(currentSeason());
  const [useRegional, setUseRegional] = useState(true);
  const [vals, setVals] = useState({
    ph: "6.5",
    temperature: "25",
    rainfall: "20",
    humidity: "65",
    moisture: "25",
    n: "50",
    p: "53",
    k: "48",
  });
  const [results, setResults] = useState<CropRecommendation[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loc = useActiveLocation();
  const qc = useQueryClient();
  const [filling, setFilling] = useState(false);
  const [filledFrom, setFilledFrom] = useState<string | null>(null);
  const [fillNote, setFillNote] = useState<string | null>(null);

  const autoFill = useCallback(async () => {
    setFilling(true);
    setFillNote(null);
    const key = [loc.latitude, loc.longitude];
    const [w, sd, sc] = await Promise.allSettled([
      qc.fetchQuery({ queryKey: ["weather", ...key], queryFn: () => getWeather(loc) }),
      qc.fetchQuery({ queryKey: ["soilDyn", ...key], queryFn: () => getSoilDynamic(loc) }),
      qc.fetchQuery({ queryKey: ["soilComp", ...key], queryFn: () => getSoilComposition(loc), staleTime: Infinity }),
    ]);
    const next: Partial<Record<"temperature" | "humidity" | "rainfall" | "ph" | "moisture", string>> = {};
    const fix = (n: number, d = 1) => (Number.isFinite(n) ? String(Math.round(n * 10 ** d) / 10 ** d) : undefined);
    if (w.status === "fulfilled") {
      const d = w.value.data;
      const t = fix(d.current.temperature); if (t) next.temperature = t;
      const h = fix(d.current.humidity, 0); if (h) next.humidity = h;
      const r = fix(d.daily.slice(0, 7).reduce((a, x) => a + x.precipitation, 0)); if (r) next.rainfall = r;
    }
    if (sc.status === "fulfilled") { const ph = fix(sc.value.data.ph); if (ph) next.ph = ph; }
    if (sd.status === "fulfilled") { const m = fix((sd.value.data.current.moisture["3_to_9cm"] ?? NaN) * 100); if (m) next.moisture = m; }
    setVals((s) => ({ ...s, ...next }));
    const failed = [w, sd, sc].some((r) => r.status === "rejected");
    if (Object.keys(next).length) setFilledFrom(loc.name);
    if (failed) setFillNote("Some values couldn't be fetched, so their defaults were kept.");
    setFilling(false);
  }, [loc, qc]);

  useEffect(() => { void autoFill(); }, [autoFill]);

  const set = (key: keyof typeof vals) => (v: string) => setVals((s) => ({ ...s, [key]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const num = (s: string) => (s.trim() === "" ? NaN : Number(s));
    const ph = num(vals.ph);
    const temperature = num(vals.temperature);
    const rainfall = num(vals.rainfall);
    const humidity = num(vals.humidity);
    const moisture = num(vals.moisture);

    if ([ph, temperature, rainfall, humidity, moisture].some((n) => Number.isNaN(n))) {
      setError("Please fill pH, temperature, rainfall, humidity and moisture.");
      return;
    }
    if (ph < 3 || ph > 10) {
      setError("Soil pH should be between 3 and 10.");
      return;
    }
    if (humidity < 0 || humidity > 100) {
      setError("Humidity should be between 0 and 100 %.");
      return;
    }

    setLoading(true);
    try {
      const res = await recommendCrops({
        ph,
        temperature,
        rainfall,
        humidity,
        moisture,
        ...(useRegional ? {} : { n: num(vals.n), p: num(vals.p), k: num(vals.k) }),
        season,
      });
      setResults(res);
    } catch {
      setError("Could not get recommendations. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const fromModel = results?.[0]?.source === "model";

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="flex items-center gap-2 text-2xl font-bold">
        <Sprout className="size-6 text-primary" aria-hidden />
        Crop Advisor
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Enter your soil and weather values to get ranked crop suggestions from our ML model.
      </p>

      <form onSubmit={submit} className="mt-6 space-y-5 rounded-2xl border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground" aria-live="polite">
          <span className="min-w-0">
            {filling ? (
              <span className="inline-flex items-center gap-1.5"><Loader2 className="size-3.5 animate-spin" aria-hidden />Fetching values for {loc.name}…</span>
            ) : filledFrom ? `Auto-filled from ${filledFrom} · Open-Meteo & SoilGrids` : "Using default values"}
            {fillNote && !filling ? <span className="block text-warning-foreground">{fillNote}</span> : null}
          </span>
          <Button type="button" variant="outline" size="sm" className="h-9" onClick={() => void autoFill()} disabled={filling}>
            <RefreshCw className={`size-4 ${filling ? "animate-spin" : ""}`} aria-hidden />Refresh from location
          </Button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Soil pH" hint="(3–10)" value={vals.ph} onChange={set("ph")} />
          <Field label="Temperature" hint="(°C)" value={vals.temperature} onChange={set("temperature")} />
          <Field label="Rainfall" hint="(mm, 7-day)" value={vals.rainfall} onChange={set("rainfall")} />
          <Field label="Humidity" hint="(%)" value={vals.humidity} onChange={set("humidity")} />
          <Field label="Soil moisture" hint="(% volumetric)" value={vals.moisture} onChange={set("moisture")} />
          <label className="block text-sm">
            <span className="font-medium">Season</span>
            <select
              className={`${inputClass} mt-1`}
              value={season}
              onChange={(e) => setSeason(e.target.value as Season)}
            >
              {SEASONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="rounded-xl bg-muted p-4">
          <label className="flex cursor-pointer items-center gap-3 text-sm font-medium">
            <input
              type="checkbox"
              className="size-4 accent-primary"
              checked={useRegional}
              onChange={(e) => setUseRegional(e.target.checked)}
            />
                       Use regional average N-P-K if you do not know your soil nutrients
          </label>
          <div className="mt-3 grid gap-4 sm:grid-cols-3">
            <Field label="Nitrogen (N)" value={vals.n} onChange={set("n")} disabled={useRegional} />
            <Field label="Phosphorus (P)" value={vals.p} onChange={set("p")} disabled={useRegional} />
            <Field label="Potassium (K)" value={vals.k} onChange={set("k")} disabled={useRegional} />
          </div>
        </div>

        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}

        <Button type="submit" className="h-11 w-full" disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="mr-2 size-4 animate-spin" aria-hidden />
              Asking the model... (first request can take up to 50 s)
            </>
          ) : (
            "Get crop recommendations"
          )}
        </Button>
      </form>

      {results ? (
        <section className="mt-6 rounded-2xl border bg-card p-5" aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">Recommended crops - {season}</h2>
            <span className="rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">
              {fromModel ? "ML model (Random Forest)" : "Offline fallback (rule-based)"}
            </span>
          </div>

          <ol className="mt-4 space-y-4">
            {results.map((r, i) => (
              <li key={r.crop} className="rounded-xl border p-4">
                <div className="flex justify-between text-sm">
                  <span className="font-semibold">
                    {i + 1}. {r.crop}
                  </span>
                  <span className="font-semibold">{r.match}%</span>
                </div>
                <div
                  className="mt-2 h-2.5 rounded-full bg-muted"
                  role="progressbar"
                  aria-valuenow={r.match}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${r.crop} match ${r.match} percent`}
                >
                  <div className="h-full rounded-full bg-primary" style={{ width: `${r.match}%` }} />
                </div>
                <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                  {r.reasons.map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>

          <p className="mt-4 text-xs text-muted-foreground">
            Advisory only. Recommendations are based on a model trained on a public crop dataset
            and on regional or entered values. Confirm with your local agriculture officer.
          </p>
        </section>
      ) : null}
    </div>
  );
}
