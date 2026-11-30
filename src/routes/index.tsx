import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Bell, CloudSun, Layers, PieChart, Sprout, WifiOff, MapPin, LineChart, Lightbulb } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/ks/Logo";
import { ThemeToggle } from "@/components/ks/ThemeToggle";
import { LocationSearch } from "@/components/ks/LocationSearch";
import { AboutDataModal } from "@/components/ks/AboutDataModal";
import { setActiveLocation } from "@/lib/locationStore";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "KrishiSense — Weather + Soil Intelligence for Smarter Farming" },
      { name: "description", content: "Free live weather, soil moisture and temperature at multiple depths, soil composition and crop advice for any farm location." },
      { property: "og:title", content: "KrishiSense — Weather + Soil Intelligence" },
      { property: "og:description", content: "Live weather, soil data and crop advice for smarter farming." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const features = [
  { icon: CloudSun, title: "Live Weather", text: "Current conditions, hourly charts and a 7-day forecast for your exact farm." },
  { icon: Layers, title: "Multi-depth Soil Data", text: "Soil temperature and moisture from the surface down to 81 cm." },
  { icon: PieChart, title: "Soil Composition", text: "Sand, silt and clay mix, texture class, pH and organic carbon." },
  { icon: Sprout, title: "AI Crop Recommendation", text: "Top crops ranked for your soil, weather and season — with reasons." },
  { icon: Bell, title: "Smart Alerts", text: "Frost, heatwave, heavy rain, wind, drought and disease risk warnings." },
  { icon: WifiOff, title: "Offline-safe Cache", text: "Last known data stays available when the network is weak." },
];

const steps = [
  { icon: MapPin, title: "Pick your location", text: "Search your village or town, or save several fields." },
  { icon: LineChart, title: "See weather + soil", text: "We combine weather models and global soil maps for your spot." },
  { icon: Lightbulb, title: "Act with confidence", text: "Get crop suggestions and alerts tuned to your own thresholds." },
];

function Landing() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-4">
        <Logo />
        <nav className="flex items-center gap-1" aria-label="Main">
          <ThemeToggle />
          <Button asChild variant="ghost" className="h-11 px-4"><Link to="/login">Log in</Link></Button>
          <Button asChild className="hidden h-11 px-5 sm:inline-flex"><Link to="/register">Get started</Link></Button>
        </nav>
      </header>

      <main>
        <section className="px-4 pb-16 pt-4">
          <div className="mx-auto max-w-6xl overflow-hidden rounded-3xl bg-hero px-6 py-16 text-primary-foreground sm:px-12 sm:py-24">
            <p className="mb-4 inline-flex rounded-full bg-primary-foreground/15 px-3 py-1 text-sm font-medium">Free · No sensors needed</p>
            <h1 className="max-w-3xl text-4xl font-extrabold leading-tight tracking-tight sm:text-6xl">
              Weather + Soil Intelligence for Smarter Farming
            </h1>
            <p className="mt-5 max-w-xl text-lg opacity-90">
              Know your field before you sow, spray or irrigate. Live forecasts and soil conditions for any location.
            </p>
            <div className="mt-8 max-w-xl text-foreground">
              <LocationSearch
                size="lg"
                placeholder="Search your village or town to begin…"
                onSelect={(r) => {
                  setActiveLocation({ id: r.id, name: r.name, latitude: r.latitude, longitude: r.longitude, ...(r.admin1 ? { admin1: r.admin1 } : {}), ...(r.country ? { country: r.country } : {}) });
                  navigate({ to: "/dashboard" });
                }}
              />
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-20" aria-labelledby="features">
          <h2 id="features" className="text-3xl font-bold tracking-tight">Everything your field needs to know</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <article key={f.title} className="rounded-2xl border bg-card p-6 shadow-card">
                <span className="grid size-12 place-items-center rounded-xl bg-accent text-accent-foreground">
                  <f.icon className="size-6" aria-hidden />
                </span>
                <h3 className="mt-4 text-lg font-semibold">{f.title}</h3>
                <p className="mt-1 text-muted-foreground">{f.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="bg-secondary px-4 py-20" aria-labelledby="how">
          <div className="mx-auto max-w-6xl">
            <h2 id="how" className="text-3xl font-bold tracking-tight">How it works</h2>
            <ol className="mt-8 grid gap-6 md:grid-cols-3">
              {steps.map((s, i) => (
                <li key={s.title} className="flex gap-4">
                  <span className="grid size-12 shrink-0 place-items-center rounded-full bg-primary text-lg font-bold text-primary-foreground">{i + 1}</span>
                  <div>
                    <h3 className="flex items-center gap-2 text-lg font-semibold"><s.icon className="size-5 text-primary" aria-hidden />{s.title}</h3>
                    <p className="mt-1 text-muted-foreground">{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <Button asChild size="lg" className="mt-10 h-12 px-6 text-base"><Link to="/register">Create free account</Link></Button>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-10 text-sm text-muted-foreground sm:flex-row sm:items-center">
        <div>
          <Logo />
          <p className="mt-2">Data: Open-Meteo · ISRIC SoilGrids. Model-based, not field sensors.</p>
        </div>
        <AboutDataModal />
      </footer>
    </div>
  );
}
