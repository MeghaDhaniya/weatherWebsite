# Weather Dashboard (Open-Meteo + GPS)

Responsive 2-page React dashboard:
1. **Current Weather & Hourly Forecast** (selected date, GPS-localized)
2. **Historical Trends** (date range up to 2 years)

Charts include **horizontal scrolling** and **zoom in/out + pan** controls for dense datasets.

## Data Sources
- Weather: `https://historical-forecast-api.open-meteo.com/v1/forecast`
- Air quality: `https://air-quality-api.open-meteo.com/v1/air-quality`

Timezone used for all timestamps: **`Asia/Kolkata` (IST)**.

## Local Setup

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
```

## GPS Localization
On first load, the app requests **browser GPS** via `navigator.geolocation`.
If GPS is blocked, the UI allows manual latitude/longitude entry.

## Deployment
This is a standard Vite SPA. Any static host that serves `index.html` (or supports SPA rewrites) works:
- Vercel / Netlify
- GitHub Pages (with SPA fallback)
- Render / Railway / etc.

