<div align="center">

# RouteGuard

### Fleet weather intelligence for safer truck routing

Plan a trip, compare provider-returned truck routes, and review weather at the places and times your vehicle is expected to reach them.

**React · TypeScript · Django REST Framework · MapLibre · OpenRouteService / HERE · Open-Meteo**

</div>

<p align="center">
  <img src="docs/screenshots/routeguard-live-analysis.png" alt="RouteGuard showing a Denver to Colorado Springs route analysis, weather checkpoints, forecast controls, and a white interactive globe on a monochrome dashboard" width="100%" />
</p>

## At a glance

RouteGuard is a route planning and weather risk dashboard for fleet operators. Enter trip details to review available truck routes, compare weather risk along each route, and inspect a 48-hour corridor forecast on an interactive map.

- **Plan a trip:** choose origin, destination, departure time, cargo weight, and 10, 25, or 50 mile weather checkpoint spacing.
- **Compare real alternatives:** request heavy vehicle routes from OpenRouteService or HERE and display up to three routes returned by the provider.
- **Assess weather at ETA:** match wind, rain, and snow forecasts to estimated checkpoint arrival times and classify route segments by risk.
- **Select a safer eligible route:** rank routes by severe miles, high miles, average risk, then duration. Routes with No Travel or unknown checkpoint weather cannot be recommended.
- **Explore conditions:** inspect checkpoint weather, change forecast metric and hour, play the timeline, and toggle the corridor heatmap.
- **Stay oriented:** switch between the light 3D globe and 2D map. The monochrome interface keeps semantic severity colors for risk data.
- **Use it on the go:** the trip planner adapts to mobile and can collapse after an analysis.

The map and forecast controls use the data returned for the analysis; moving through the timeline or changing its metric does not request another forecast.

## How risk is classified

| Measure | Low | Moderate | High | Severe | No Travel |
| --- | --- | --- | --- | --- | --- |
| Wind | < 25 mph | 25 to < 35 | 35 to < 45 | 45 to < 55 | ≥ 55 |
| Rain | < 0.10 in/hr | 0.10 to < 0.25 | 0.25 to < 0.50 | 0.50 to 1.00 | > 1.00 |
| Snow | < 0.5 in/hr | 0.5 to < 1.0 | 1.0 to < 2.0 | 2.0 to 3.0 | > 3.0 |

Cargo weight can increase wind risk: at 35 to < 45 mph, loads over 40,000 lb are Severe; at 45 to < 55 mph, loads over 30,000 lb are No Travel. If required weather data is unavailable, risk is **Unknown** and the route is not eligible for recommendation. See [assumptions and boundary rules](docs/ASSUMPTIONS.md).

## Run locally

### Requirements

- Python 3.11 or later
- Node.js and npm
- An OpenRouteService API key (`ORS_API_KEY`) or HERE API key (`HERE_API_KEY`)
- Internet access for routing, geocoding, basemap tiles, and weather forecasts

Open-Meteo is used for weather forecasts and does not require an API key for this app's current setup.

### 1. Configure and start the backend

In PowerShell, from the repository root:

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Edit `backend/.env` and set your routing provider and its key:

```dotenv
ROUTING_PROVIDER=ors
ORS_API_KEY=your-openrouteservice-key
```

For HERE, use `ROUTING_PROVIDER=here` and set `HERE_API_KEY`. Then initialize the database and start Django:

```powershell
python manage.py migrate
python manage.py runserver
```

The API is available at `http://127.0.0.1:8000/api/`.

### 2. Configure and start the frontend

Open another PowerShell terminal at the repository root:

```powershell
cd frontend
npm ci
Copy-Item .env.example .env
npm run dev
```

Open the Vite URL shown in the terminal, usually `http://localhost:5173`. The development proxy sends `/api` requests to `http://127.0.0.1:8000`. Set `VITE_API_BASE_URL` only when your API is hosted at a different address. `VITE_MAP_STYLE_URL` can point to another public MapLibre-compatible style.

## API overview

All endpoints are under `/api/`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/health/` | API status and configured routing provider |
| `GET` | `/locations/search/?q=Denver` | Search for origin or destination locations |
| `POST` | `/analyze/` | Calculate routes, checkpoint weather and risk, recommendation, and corridor forecast |

Example `POST /api/analyze/` request:

```json
{
  "origin": { "label": "Denver, CO, USA", "lat": 39.7392, "lon": -104.9903 },
  "destination": { "label": "Colorado Springs, CO, USA", "lat": 38.8339, "lon": -104.8214 },
  "departure": "2026-12-17T08:00:00-07:00",
  "load_weight_lbs": 36000,
  "checkpoint_interval_miles": 25
}
```

The response contains provider-returned routes (up to three), their checkpoints and risk summaries, the recommended route if one is eligible, and 49 hourly corridor frames from hour 0 through hour 48. Full endpoint details are in the [API notes](docs/API_DOCUMENTATION.md).

## Verify the project

Run the backend checks from the repository root:

```powershell
cd backend
.\.venv\Scripts\python.exe manage.py check
.\.venv\Scripts\python.exe manage.py test
```

Run frontend checks:

```powershell
cd frontend
npm run typecheck
npm run lint
npm run build
```

The live browser flow can be run with `npm run test:e2e` while the backend and frontend are running and routing credentials are configured. It exercises Denver to Colorado Springs analysis, route and forecast output, weather metric changes, all 49 timeline positions, and browser error reporting. Providers may return fewer than three alternatives. See the [verification notes](docs/TESTING.md).

## Project layout

```text
backend/
  config/                 Django settings and URL configuration
  trip_planner/           API, serializers, routing, weather, and risk services
frontend/
  src/App.tsx             Trip planner, map, routes, and forecast interactions
  src/styles.css          Obsidian design system and responsive styles
docs/
  screenshots/            Current application screenshot
  ...                     Architecture, API, deployment, and walkthrough notes
```

## Current delivery status

Local frontend and backend verification has passed. The app has **not** been deployed, and the Loom walkthrough has **not** been recorded. See [remaining submission actions](REQUIRED_USER_ACTIONS.md) and the [deployment guide](docs/DEPLOYMENT.md).
