# RouteGuard implementation plan

## Source of truth
The two-page `fs-assessment-spotter.pdf` was read. Its inputs, three route options, 10/25/50-mile weather checkpoints, ETA-matched forecasts, risk/load rules, route priority, map, heatmap slider (0–48h), and delivery items align with the master prompt. PDF is authoritative.

## Phases
1. Inspect workspace, document requirements and assumptions.
2. Build Django API with HERE geocoding/routing, flexible polyline decoding, checkpoint/ETA calculation, Open-Meteo forecasts, risk/recommendation, heatmap data, caching and deterministic tests.
3. Build React/TypeScript UI with trip planner, route comparison, MapLibre visualization, checkpoint details, risk overlays and 48-hour forecast interaction.
4. Configure local/prod deployment, CI, documentation, run checks/builds, record credential blockers and remaining manual steps.

## Implementation decisions
- No fake production routes/weather; missing HERE credentials yield actionable API errors.
- Weather requests are batched by unique coordinate and cached; heatmap uses analyzed route data and slider client-side.
- Ask is limited to Nominatim-compatible geocoding fallback only if HERE key absent (geocoding service documents this).
