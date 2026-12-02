# KrishiSense: Weather + Soil Intelligence for Smarter Farming

B.Tech (CSE-AI) project, JECRC Jaipur, RTU Kota, 2026-27

**Live app:** https://fieldwise-weather-compass.vercel.app
**Crop model API:** https://krishisense-api.onrender.com/docs (backend repo: krishisense-api)

**Team:** [mohit kumar (Roll no.201)], [Naman goyal (Roll no.207)] ,[neeraj patidar (Roll no.220)]
**Guide:** [Guide name]

## What it does

KrishiSense puts weather, soil conditions and crop advice for any location on one dashboard, so farmers, agriculture students and home gardeners can decide about irrigation, sowing and crop choice.

- **Weather:** current conditions, 7-day forecast, hourly temperature and rainfall charts
- **Soil monitoring:** soil temperature and moisture at multiple depths (0 to 81 cm)
- **Soil composition:** sand, silt and clay mix with texture class, pH and organic carbon
- **AI crop recommendation:** top 5 crops ranked by a Random Forest model
- **Hazard alerts:** frost, drought, heavy rain, heatwave, high wind and disease risk, checked against user-set thresholds
- **Accounts:** register, login, saved locations, personal settings and alert history
- **Resilience:** if an API is slow or down, the last cached data is shown instead of an error

## Architecture

| Layer | Technology |
|---|---|
| Frontend | TanStack Start (React + TypeScript), Tailwind CSS, shadcn/ui, Recharts |
| Auth and database | Supabase (Auth + PostgreSQL with Row Level Security) |
| ML service | Python, scikit-learn, FastAPI (hosted on Render) |
| Weather and soil data | Open-Meteo API, ISRIC SoilGrids API |
| Hosting | Vercel (frontend, auto-deploy from GitHub) |

```
Browser (React app on Vercel)
   |-- Open-Meteo API ........ weather, soil temperature, soil moisture
   |-- SoilGrids API ......... sand, silt, clay, pH, organic carbon
   |-- Supabase .............. login, saved locations, settings, alerts (RLS)
   '-- FastAPI + scikit-learn  POST /api/recommend-crop (Random Forest)
```

## Machine learning model

- **Dataset:** Kaggle "Crop Recommendation Dataset" (2,200 rows, 22 crops, 7 features: N, P, K, temperature, humidity, pH, rainfall)
- **Model:** Random Forest (100 trees, max depth 12), 80/20 stratified split
- **Results:** test accuracy 99.55%, 5-fold cross-validation accuracy 99.45%
- **Note:** this dataset is clean and partly synthetic, so these numbers are a benchmark and not a field-performance claim

## Data sources

- Open-Meteo: https://open-meteo.com (weather, soil temperature and moisture, model-based)
- ISRIC SoilGrids: https://soilgrids.org (soil composition, satellite and model based)

All soil values are **model based, not measured by physical field sensors**. The app says so on every data card.

## Known limitations

- The model has 22 crops. Common Indian crops such as wheat, mustard and sugarcane are not in the dataset.
- N, P and K cannot be sensed, so the app uses regional averages unless the user enters them. This lowers model confidence.
- Humidity defaults to 65% if not given. Season and soil moisture are not model inputs, so season is shown only as a note.
- The app sends 7-day rainfall to the model scaled to a monthly figure (x 30/7), which is an approximation.
- SoilGrids hides built-up pixels (for example inside Jaipur city). The app then uses the nearest available point, or a clearly labelled regional estimate for north-west India.
- Alerts are generated when the dashboard loads, not by a background scheduler. Email, SMS and push toggles store preferences only; messages are not sent yet.
- Account deletion is not implemented.
- The free-tier ML server sleeps when idle, so the first crop request can take up to about 50 seconds.

## Future work

- Scheduled backend alert engine (cron) with real email, SMS and push delivery
- Region-specific crop dataset (ICAR or state agriculture data) with season as a feature
- Hardware sensor integration (soil moisture and NPK) through webhooks
- Full multi-language interface (Hindi and regional languages)

## Run locally

```bash
npm install
npm run dev
```

Create a `.env` file with your Supabase values: `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
