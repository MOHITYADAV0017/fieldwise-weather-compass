import { format, parseISO } from "date-fns";
import { Layers, PieChart as PieIcon } from "lucide-react";
import { Cell, Legend, Line, LineChart, Pie, PieChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { DataCard } from "@/components/ks/DataCard";
import type { Cached } from "@/lib/cache";
import {
  MOISTURE_DEPTHS, SOIL_COMPOSITION_SOURCE, SOIL_DYNAMIC_SOURCE, TEMP_DEPTHS, depthLabel, phLabel,
  type SoilComposition, type SoilDynamic,
} from "@/services/soilService";
import { chartTooltip } from "./WeatherSection";

function Gauge({ value, max, label, unit, color }: { value: number; max: number; label: string; unit: string; color: string }) {
  const pct = Math.max(0, Math.min(1, value / max));
  const r = 34, c = Math.PI * r;
  return (
    <div className="flex flex-col items-center" role="meter" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} aria-label={`${label}: ${value.toFixed(1)}${unit}`}>
      <svg viewBox="0 0 80 46" className="w-full max-w-24">
        <path d="M6 40 A34 34 0 0 1 74 40" fill="none" stroke="var(--muted)" strokeWidth="8" strokeLinecap="round" />
        <path d="M6 40 A34 34 0 0 1 74 40" fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" strokeDasharray={`${c * pct} ${c}`} />
      </svg>
      <span className="-mt-2 text-lg font-bold">{value.toFixed(1)}<span className="text-xs font-medium">{unit}</span></span>
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  );
}

const lineColors = ["var(--chart-3)", "var(--chart-1)", "var(--chart-2)", "var(--chart-4)", "var(--chart-5)"];

export function SoilDynamicCard({ data, loading, error, className }: { data?: Cached<SoilDynamic> | undefined; loading: boolean; error?: string | null; className?: string }) {
  const d = data?.data;
  const rows = (d?.series ?? []).map((r) => ({ ...r, label: format(parseISO(String(r["time"])), "HH:mm") }));
  return (
    <DataCard title="Soil temperature & moisture" icon={<Layers className="size-5 text-primary" aria-hidden />} className={className} source={SOIL_DYNAMIC_SOURCE} updatedAt={data?.savedAt} stale={data?.stale} loading={loading} error={error}>
      {d && (
        <div className="space-y-6">
          <div>
            <h3 className="mb-2 text-sm font-medium text-muted-foreground">Temperature by depth</h3>
            <div className="grid grid-cols-4 gap-2">
              {TEMP_DEPTHS.map((k) => <Gauge key={k} value={d.current.temperature[k] ?? 0} max={50} unit="°C" label={depthLabel(k)} color="var(--chart-3)" />)}
            </div>
          </div>
          <div>
            <h3 className="mb-2 text-sm font-medium text-muted-foreground">Moisture by depth (volumetric)</h3>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {MOISTURE_DEPTHS.map((k) => <Gauge key={k} value={(d.current.moisture[k] ?? 0) * 100} max={50} unit="%" label={depthLabel(k)} color="var(--water)" />)}
            </div>
          </div>
          <figure>
            <figcaption className="mb-2 text-sm font-medium text-muted-foreground">Soil temperature, last & next 24 h (°C)</figcaption>
            <div className="h-56" role="img" aria-label="Soil temperature line chart">
              <ResponsiveContainer>
                <LineChart data={rows} margin={{ left: -20, right: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} interval={7} />
                  <YAxis tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
                  <Tooltip {...chartTooltip} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  {TEMP_DEPTHS.map((k, i) => <Line key={k} dataKey={`t_${k}`} name={depthLabel(k)} stroke={lineColors[i]} dot={false} strokeWidth={2} />)}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </figure>
        </div>
      )}
    </DataCard>
  );
}

const phStops = "linear-gradient(90deg, var(--critical), var(--warning), var(--chart-1), var(--chart-2), var(--chart-5))";

export function SoilCompositionCard({ data, loading, error }: { data?: Cached<SoilComposition> | undefined; loading: boolean; error?: string | null }) {
  const d = data?.data;
  const pie = d ? [
    { name: "Sand", value: d.sand, fill: "var(--chart-3)" },
    { name: "Silt", value: d.silt, fill: "var(--earth)" },
    { name: "Clay", value: d.clay, fill: "var(--chart-4)" },
  ] : [];
  return (
    <DataCard title="Soil composition" icon={<PieIcon className="size-5 text-primary" aria-hidden />} source={SOIL_COMPOSITION_SOURCE} updatedAt={data?.savedAt} stale={data?.stale} loading={loading} error={error}>
      {d && (
        <div className="space-y-5">
          <div className="grid items-center gap-4 sm:grid-cols-[10rem_1fr]">
            <div className="relative mx-auto size-40" role="img" aria-label={`Sand ${d.sand.toFixed(0)}%, silt ${d.silt.toFixed(0)}%, clay ${d.clay.toFixed(0)}%`}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={pie} dataKey="value" innerRadius={48} outerRadius={72} paddingAngle={2} stroke="none">
                    {pie.map((p) => <Cell key={p.name} fill={p.fill} />)}
                  </Pie>
                  <Tooltip {...chartTooltip} formatter={(v: number) => `${v.toFixed(1)}%`} />
                </PieChart>
              </ResponsiveContainer>
              <span className="pointer-events-none absolute inset-0 grid place-items-center text-center text-xs font-semibold leading-tight">{d.texture}</span>
            </div>
            <ul className="space-y-2">
              {pie.map((p) => (
                <li key={p.name} className="flex items-center justify-between gap-2 rounded-xl bg-muted px-3 py-2">
                  <span className="flex items-center gap-2"><span className="size-3 rounded-full" style={{ background: p.fill }} aria-hidden />{p.name}</span>
                  <strong>{p.value.toFixed(0)}%</strong>
                </li>
              ))}
              <li className="px-1 text-sm">Texture: <strong>{d.texture}</strong></li>
            </ul>
          </div>
          <div>
            <div className="mb-1 flex justify-between text-sm"><span className="font-medium">pH {d.ph.toFixed(1)}</span><span className="text-muted-foreground">{phLabel(d.ph)}</span></div>
            <div className="relative h-4 rounded-full" style={{ background: phStops }} role="meter" aria-label={`Soil pH ${d.ph.toFixed(1)}`} aria-valuenow={d.ph} aria-valuemin={4} aria-valuemax={10}>
              <span className="absolute top-1/2 size-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-card bg-foreground shadow-card" style={{ left: `${Math.max(0, Math.min(100, ((d.ph - 4) / 6) * 100))}%` }} />
            </div>
            <div className="mt-1 flex justify-between text-xs text-muted-foreground"><span>4 Acidic</span><span>7 Neutral</span><span>10 Alkaline</span></div>
          </div>
          <div className="rounded-xl bg-muted p-3">
            <p className="text-xs text-muted-foreground">Organic carbon</p>
            <p className="text-lg font-semibold">{d.soc.toFixed(1)} g/kg <span className="text-sm font-normal text-muted-foreground">({d.soc < 5 ? "Low" : d.soc < 10 ? "Medium" : "High"})</span></p>
          </div>
        </div>
      )}
    </DataCard>
  );
}
