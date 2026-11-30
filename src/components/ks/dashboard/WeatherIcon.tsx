import { Cloud, CloudFog, CloudLightning, CloudRain, CloudSun, Snowflake, Sun } from "lucide-react";
import { weatherKind } from "@/services/weatherService";

const map = { sun: Sun, partly: CloudSun, cloud: Cloud, fog: CloudFog, rain: CloudRain, snow: Snowflake, storm: CloudLightning };
export function WeatherIcon({ code, className }: { code: number; className?: string }) {
  const I = map[weatherKind(code)];
  return <I className={className} aria-hidden />;
}
