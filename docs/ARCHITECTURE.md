# Architecture

RouteGuard uses a React and TypeScript frontend, a Django REST Framework API, OpenRouteService or HERE for truck routing, Open-Meteo for forecasts, and MapLibre for the interactive map.

## Request flow

1. The frontend searches for origin and destination locations through `/api/locations/search/`.
2. `/api/analyze/` requests provider routes, generates weather checkpoints, matches forecasts to estimated checkpoint arrival times, and classifies risk using cargo weight.
3. Eligible routes are ranked by severe miles, high miles, average risk, then duration.
4. Corridor forecast frames are returned with route and checkpoint data. The client changes the selected hour and weather metric locally and renders the returned data as map layers.

`/api/health/` reports API readiness and the configured routing provider. Provider outages are surfaced as unavailable weather or a user readable request error; missing weather never becomes a safe classification.

## Frontend

`frontend/src/App.tsx` owns the trip form, provider status, route selection, forecast playback, and MapLibre sources and layers. `frontend/src/styles.css` contains the Obsidian monochrome design tokens, responsive layout, and interaction states. The basemap remains the light Carto Positron style so the white globe and geography remain legible against the dark application shell.

## Backend

`backend/trip_planner/views.py` coordinates location lookup, route normalization, checkpoint and segment risk, recommendation, and corridor forecasts. Provider adapters live in `services/providers.py`; risk rules live in `services/risk_engine.py`; weather retrieval and forecast matching live in `services/weather.py`; corridor frames are assembled in `services/heatmap.py`.
