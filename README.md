# Fieldwise Weather Compass

Build a responsive web app "KrishiSense" (tagline: "Weather + Soil Intelligence for Smarter Farming") using React, TypeScript, Tailwind, shadcn/ui, Recharts and React Query. Style: clean agri-tech, earthy green primary (#2E7D32), sand neutrals, rounded cards, Inter font, dark mode, mobile-first, simple UI with big touch targets for farmers.

PAGES:

1. Landing: hero with location search, 6 feature cards (Live Weather, Multi-depth Soil Data, Soil Composition, AI Crop Recommendation, Smart Alerts, Offline-safe Cache), how-it-works, footer.

2. Login/Register: email + password validation, error messages, forgot password link. Protected routes redirect to /login. Use mock localStorage auth inside authService.ts so a real backend can replace it later.

3. Dashboard: sidebar (Dashboard, My Locations, Crop Advisor, Alerts, Settings, Profile), top bar with location search (Open-Meteo Geocoding API), dark mode toggle, user menu.

   - Current weather card + 7-day forecast + hourly temperature and rainfall charts.

   - Soil section: soil temperature and moisture at multiple depths (gauges + line chart); soil composition (sand/silt/clay donut with texture label, pH colour meter, organic carbon).

   - Crop recommendation card (top 5 with match % bars) and Active Alerts card with severity badges (blue Info, amber Warning, red Critical).

   - Every data card shows source, "Last updated" time and a "Model-based data" badge. If an API fails, show cached data with an amber "Showing cached data" banner, not an error screen. Add skeleton loaders.

4. My Locations: grid of saved locations with mini weather, set default, delete, add via search.

5. Crop Advisor: form for pH, moisture, temperature, rainfall, N, P, K (toggle "Use regional average" since farmers rarely know NPK) and season (Kharif/Rabi/Zaid). Autofill from live location data. Output: ranked crops with confidence and "why this crop", plus an advisory disclaimer. Use cropService.ts with a mock function, marked for later replacement by POST /api/recommend-crop (Python scikit-learn).

6. Alerts: history table with filters (type, severity, date), mark as read, detail drawer. Types: Frost, Drought, Heavy Rainfall, Heatwave, High Wind, Disease Risk. Show triggered value vs threshold and recommended action.

7. Settings: threshold sliders per hazard (defaults: frost <2°C, heatwave >42°C, wind >40 km/h, rain >50 mm/day), notification toggles (email/SMS/push), units, refresh interval, English/Hindi language selector (i18n-ready).

8. Profile: name, email, change password, delete account.

DATA:

- Open-Meteo forecast API (no key): temperature, humidity, precipitation, wind, uv_index, daily forecast, soil_temperature_0cm/6cm/18cm/54cm, soil_moisture at 0-1, 1-3, 3-9, 9-27, 27-81cm.

- SoilGrids (rest.isric.org/soilgrids/v2.0/properties/query): sand, silt, clay, phh2o, soc at 0-5cm. Handle slowness and failures gracefully.

- localStorage cache with TTL: weather 30 min, soil dynamic 1 hour, soil composition 30 days. Fall back to stale cache on failure.

- Separate service files: weatherService, soilService, cropService, alertService, authService. Generate alerts client-side by comparing data with user thresholds.

QUALITY: accessible (aria labels, keyboard nav, contrast), reusable components, clean folder structure, and an "About / Data Sources & Limitations" modal stating data is model/satellite based, not from field sensors.

Start with the landing page, auth flow and dashboard shell using real Open-Meteo data. I will request the other pages step by step.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://fieldwise-weather-compass.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/2497c7b2-ef0a-5fcb-bc12-ffdd44f9ef2e).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
