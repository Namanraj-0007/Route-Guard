# RouteGuard

### Weather aware truck routing, built for decisions on the road.

RouteGuard brings truck route alternatives, checkpoint level weather risk, and an interactive corridor forecast into one planning workspace. Choose a trip and cargo load, compare the available routes, and see the conditions expected along each route at the time a truck reaches them.

[![CI](https://github.com/Namanraj-0007/Route-Guard/actions/workflows/ci.yml/badge.svg)](https://github.com/Namanraj-0007/Route-Guard/actions/workflows/ci.yml)
![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)
![Django REST Framework](https://img.shields.io/badge/API-Django_REST-092e20?logo=django&logoColor=white)
![MapLibre](https://img.shields.io/badge/Maps-MapLibre-396cb2)

<p align="center">
  <img src="docs/screenshots/routeguard-live-analysis.png" alt="RouteGuard planning a Denver to Colorado Springs truck trip, with a 3D map, weather timeline, checkpoint conditions, and route comparison" width="100%" />
</p>

## The planning experience

- **Plan around the vehicle.** Set origin, destination, departure time, cargo weight, and weather checkpoint spacing.
- **Compare available truck routes.** Request heavy vehicle routes from OpenRouteService or HERE and compare distance, duration, ETA, and weather risk.
- **Understand risk along the way.** Match forecast conditions to each checkpoint's estimated arrival time. View wind, rain, snow, and overall risk by route segment.
- **Explore the forecast.** Scrub or play 49 hourly corridor frames from departure through hour 48, switch weather metrics, and toggle the map overlay without making another forecast request.
- **Stay in context.** Select a route to inspect its checkpoints, switch between a 3D globe and 2D map, and use the responsive trip planner on smaller screens.

Missing forecast data stays **Unknown**. Routes with unknown checkpoint conditions or a **No Travel** checkpoint are excluded from recommendation. Eligible routes are ranked by severe miles, high risk miles, average risk, then trip duration.

## Built with

| Layer | Tools | Responsibilities |
| --- | --- | --- |
| Frontend | React, TypeScript, Vite | Trip planning, route comparison, forecast controls, responsive interface |
| Mapping | MapLibre GL, react-map-gl | 2D/3D map, route risk layers, corridor weather visualization |
| API | Django, Django REST Framework | Geocoding, route analysis, risk calculation, forecast assembly |
| Routing | OpenRouteService or HERE | Truck route and location provider integration |
| Weather | Open-Meteo | Hourly forecast data for route checkpoints and corridor samples |

## How an analysis works

1. Search for an origin and destination through the API.
2. Request truck routes from the configured routing provider.
3. Add checkpoints at the selected spacing and estimate each checkpoint's arrival time.
4. Match weather to those arrival times and classify wind, rain, and snow risk, including load based wind rules.
5. Rank eligible routes and return the route details with a 48 hour corridor forecast.
6. Render the returned data on the map. Forecast playback and metric changes happen in the browser.

Risk thresholds and boundary behavior are documented in [Assumptions](docs/ASSUMPTIONS.md). The API contract is in [API documentation](docs/API_DOCUMENTATION.md).

## Run locally

### Prerequisites

- Python 3.11 or newer
- Node.js 22 and npm
- An OpenRouteService or HERE API key for routing and geocoding

Open-Meteo forecasts do not require an API key for this configuration.

### Start the API

From the repository root, in PowerShell:

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Set the routing provider and matching key in `backend/.env`:

```dotenv
ROUTING_PROVIDER=ors
ORS_API_KEY=your-openrouteservice-key
```

For HERE, set `ROUTING_PROVIDER=here` and `HERE_API_KEY`. Then run:

```powershell
python manage.py migrate
python manage.py runserver
```

The API runs at `http://127.0.0.1:8000/api/`.

### Start the frontend

In a second terminal at the repository root:

```powershell
cd frontend
npm ci
Copy-Item .env.example .env
npm run dev
```

Open the Vite URL shown in the terminal. The development server proxies `/api` to Django on port 8000. Set `VITE_API_BASE_URL` in `frontend/.env` when using a separately hosted API. `VITE_MAP_STYLE_URL` can point to another public MapLibre compatible style.

## API

All endpoints are prefixed with `/api/`.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/health/` | API status and configured routing provider |
| `GET` | `/locations/search/?q=Denver` | Search for locations |
| `POST` | `/analyze/` | Return route alternatives, checkpoint weather and risk, recommendation, and corridor forecast |

Example analysis request:

```json
{
  "origin": { "label": "Denver, CO, USA", "lat": 39.7392, "lon": -104.9903 },
  "destination": { "label": "Colorado Springs, CO, USA", "lat": 38.8339, "lon": -104.8214 },
  "departure": "2026-12-17T08:00:00-07:00",
  "load_weight_lbs": 36000,
  "checkpoint_interval_miles": 25
}
```

The API returns up to the alternatives supplied by the routing provider; the number can vary by provider and trip. See [API documentation](docs/API_DOCUMENTATION.md) for response details.

## Project structure

```text
backend/
  config/                    Django configuration
  trip_planner/
    services/                Routing, forecast, checkpoint, and risk logic
    views.py                 Health, search, and analysis endpoints
frontend/
  src/
    components/               Trip planner, map, forecast, and route comparison
    App.tsx                   App state and coordination
    map-data.ts               Map feature construction
    forecast-math.ts          Forecast summaries
    types.ts                  Shared frontend and API types
docs/
  screenshots/                Application screenshot
  ARCHITECTURE.md             Request flow and system design
  DEPLOYMENT.md               Render and Vercel configuration
```

## Verify locally

Backend, from `backend/`:

```powershell
python manage.py check
python manage.py test
```

Frontend, from `frontend/`:

```powershell
npm run typecheck
npm run lint
npm run build
```

The repository's GitHub Actions workflow runs the backend checks and frontend production build on pushes and pull requests. See [Testing](docs/TESTING.md) for the live browser flow and [Architecture](docs/ARCHITECTURE.md) for the request lifecycle.

## Deployment

The repository includes a Render backend blueprint and Vercel frontend configuration. Set the backend environment variables and routing provider credentials, then point `VITE_API_BASE_URL` at the deployed API. The full environment and hosting setup is in the [deployment guide](docs/DEPLOYMENT.md).
