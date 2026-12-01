import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { MapPin } from "lucide-react";
import { formatPlace, useActiveLocation } from "@/lib/locationStore";
import { DEFAULT_THRESHOLDS } from "@/lib/settingsStore";
import { settingsService } from "@/services/settingsService";
import { getWeather } from "@/services/weatherService";
import { getSoilComposition, getSoilDynamic } from "@/services/soilService";
import { currentSeason, recommendCrops } from "@/services/cropService";
import { generateAlerts, saveAlerts } from "@/services/alertService";
import { CurrentWeatherCard, ForecastCard, HourlyCharts } from "@/components/ks/dashboard/WeatherSection";
import { SoilCompositionCard, SoilDynamicCard } from "@/components/ks/dashboard/SoilSection";
import { AlertsCard, CropCard } from "@/components/ks/dashboard/AdviceCards";
import { useAuth } from "@/hooks/useAuth";

export const Route = createFileRoute("/_app/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — KrishiSense" },
      { name: "description", content: "Live weather, soil conditions, crop suggestions and alerts for your farm." },
      { property: "og:title", content: "Dashboard — KrishiSense" },
      { property: "og:description", content: "Live weather, soil conditions, crop suggestions and alerts." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dashboard,
});

const errMsg = (what: string) => `${what} is unavailable right now and no saved copy exists yet. Please try again later.`;

function Dashboard() {
  const loc = useActiveLocation();
  const { user } = useAuth();
  const key = [loc.latitude, loc.longitude];
  const weather = useQuery({ queryKey: ["weather", ...key], queryFn: () => getWeather(loc), retry: 1 });
  const soilDyn = useQuery({ queryKey: ["soilDyn", ...key], queryFn: () => getSoilDynamic(loc), retry: 1 });
  const soilComp = useQuery({ queryKey: ["soilComp", ...key], queryFn: () => getSoilComposition(loc), retry: 1, staleTime: Infinity });
  const season = currentSeason();

  const w = weather.data?.data;
  const crops = useQuery({
    queryKey: ["crops", ...key, season, !!soilComp.data, !!soilDyn.data, !!w],
    enabled: !!w,
    queryFn: () =>
      recommendCrops({
        ph: soilComp.data?.data.ph ?? 7,
        moisture: (soilDyn.data?.data.current.moisture["9_to_27cm"] ?? 0.25) * 100,
        temperature: w?.current.temperature ?? 25,
        rainfall: w?.daily.reduce((s, d) => s + d.precipitation, 0) ?? 0,
        season,
      }),
  });
  const settings = useQuery({ queryKey: ["settings", user?.id], queryFn: settingsService.get, enabled: !!user });
  const thresholds = settings.data?.thresholds ?? DEFAULT_THRESHOLDS;
  const alerts = w && !settings.isLoading ? generateAlerts(w, soilDyn.data?.data ?? null, thresholds) : undefined;
  const place = formatPlace(loc);
  const alertSig = alerts?.map((a) => a.id).join(",");
  useEffect(() => {
    if (user && alerts && alerts.length) void saveAlerts(user.id, place, alerts);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, place, alertSig]);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <p className="text-muted-foreground">Namaste{user ? `, ${user.name.split(" ")[0]}` : ""}</p>
        <h1 className="flex items-center gap-2 text-2xl font-bold sm:text-3xl"><MapPin className="size-6 shrink-0 text-primary" aria-hidden /><span className="min-w-0 truncate">{formatPlace(loc)}</span></h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <CurrentWeatherCard data={weather.data} loading={weather.isLoading} error={weather.isError ? errMsg("Weather") : null} />
        <ForecastCard data={weather.data} loading={weather.isLoading} error={weather.isError ? errMsg("Forecast") : null} />
        <AlertsCard alerts={alerts} loading={weather.isLoading || settings.isLoading} />
      </div>
      <HourlyCharts data={weather.data} loading={weather.isLoading} error={weather.isError ? errMsg("Hourly data") : null} />

      <h2 className="pt-2 text-xl font-bold">Soil</h2>
      <div className="grid gap-6 lg:grid-cols-5">
        <SoilDynamicCard data={soilDyn.data} loading={soilDyn.isLoading} error={soilDyn.isError ? errMsg("Soil data") : null} className="lg:col-span-3" />
        <div className="space-y-6 lg:col-span-2">
          <SoilCompositionCard data={soilComp.data} loading={soilComp.isLoading} error={soilComp.isError ? "Soil map data isn't available for this spot (SoilGrids can be slow or have gaps over towns and water). Try a nearby farm location." : null} />
          <CropCard crops={crops.data} season={season} loading={weather.isLoading || crops.isLoading} />
        </div>
      </div>
    </div>
  );
}
