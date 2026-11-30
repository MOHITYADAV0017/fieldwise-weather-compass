import { format, parseISO } from "date-fns";
import { CloudSun, Droplets, Gauge, Sun, Thermometer, Wind } from "lucide-react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { DataCard } from "@/components/ks/DataCard";
import { WEATHER_SOURCE, weatherLabel, type WeatherData } from "@/services/weatherService";
import type { Cached } from "@/lib/cache";
import { WeatherIcon } from "./WeatherIcon";

type Props = { data?: Cached<WeatherData> | undefined; loading: boolean; error?: string | null };

const tip = { contentStyle: { background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12, color: "var(--popover-foreground)" } };

export function CurrentWeatherCard({ data, loading, error }: Props) {
  const c = data?.data.current;
  return (
    <DataCard title="Current weather" icon={<CloudSun className="size-5 text-primary" aria-hidden />} source={WEATHER_SOURCE} updatedAt={data?.savedAt} stale={data?.stale} loading={loading} error={error}>
      {c && (
        <div>
          <div className="flex items-center gap-4">
            <WeatherIcon code={c.weatherCode} className="size-16 text-warning" />
            <div>
              <p className="text-5xl font-extrabold tracking-tight">{Math.round(c.temperature)}°C</p>
              <p className="text-muted-foreground">{weatherLabel(c.weatherCode)} · feels {Math.round(c.feelsLike)}°</p>
            </div>
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-3">
            {[
              { i: Droplets, l: "Humidity", v: `${c.humidity}%` },
              { i: Gauge, l: "Rain now", v: `${c.precipitation} mm` },
              { i: Wind, l: "Wind", v: `${Math.round(c.windSpeed)} km/h` },
              { i: Sun, l: "UV index", v: c.uvIndex.toFixed(1) },
            ].map((s) => (
              <div key={s.l} className="rounded-xl bg-muted p-3">
                <dt className="flex items-center gap-1.5 text-xs text-muted-foreground"><s.i className="size-3.5" aria-hidden />{s.l}</dt>
                <dd className="mt-0.5 text-lg font-semibold">{s.v}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </DataCard>
  );
}

export function ForecastCard({ data, loading, error }: Props) {
  return (
    <DataCard title="7-day forecast" icon={<Thermometer className="size-5 text-primary" aria-hidden />} source={WEATHER_SOURCE} updatedAt={data?.savedAt} stale={data?.stale} loading={loading} error={error}>
      <ul className="grid grid-cols-1 gap-1 sm:grid-cols-7 sm:gap-2">
        {data?.data.daily.map((d, i) => (
          <li key={d.date} className="grid grid-cols-[4rem_2rem_1fr_auto] items-center gap-3 rounded-xl px-2 py-2 sm:flex sm:flex-col sm:gap-1 sm:bg-muted sm:py-3 sm:text-center">
            <span className="font-medium">{i === 0 ? "Today" : format(parseISO(d.date), "EEE")}</span>
            <WeatherIcon code={d.weatherCode} className="size-7 text-primary" />
            <span className="text-sm"><strong>{Math.round(d.tMax)}°</strong> <span className="text-muted-foreground">{Math.round(d.tMin)}°</span></span>
            <span className="flex items-center gap-1 text-xs text-water"><Droplets className="size-3" aria-hidden />{d.precipitation.toFixed(0)} mm</span>
          </li>
        ))}
      </ul>
    </DataCard>
  );
}

export function HourlyCharts({ data, loading, error }: Props) {
  const rows = (data?.data.hourly ?? []).map((h) => ({ ...h, label: format(parseISO(h.time), "HH:mm") }));
  return (
    <DataCard title="Next 24 hours" icon={<Gauge className="size-5 text-primary" aria-hidden />} source={WEATHER_SOURCE} updatedAt={data?.savedAt} stale={data?.stale} loading={loading} error={error}>
      <div className="grid gap-6 lg:grid-cols-2">
        <figure>
          <figcaption className="mb-2 text-sm font-medium text-muted-foreground">Temperature (°C)</figcaption>
          <div className="h-52" role="img" aria-label="Hourly temperature chart">
            <ResponsiveContainer>
              <AreaChart data={rows} margin={{ left: -20, right: 8 }}>
                <defs>
                  <linearGradient id="tg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--chart-3)" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="var(--chart-3)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} interval={3} />
                <YAxis tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
                <Tooltip {...tip} />
                <Area type="monotone" dataKey="temperature" name="Temp °C" stroke="var(--chart-3)" strokeWidth={2.5} fill="url(#tg)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </figure>
        <figure>
          <figcaption className="mb-2 text-sm font-medium text-muted-foreground">Rainfall (mm)</figcaption>
          <div className="h-52" role="img" aria-label="Hourly rainfall chart">
            <ResponsiveContainer>
              <BarChart data={rows} margin={{ left: -20, right: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} interval={3} />
                <YAxis tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} allowDecimals />
                <Tooltip {...tip} />
                <Bar dataKey="precipitation" name="Rain mm" fill="var(--chart-2)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </figure>
      </div>
    </DataCard>
  );
}

export { tip as chartTooltip };
