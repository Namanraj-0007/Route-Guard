# Requirements checklist

Status is based on the attached assessment plus checks run on 2026-12-17.

- [x] Origin, destination, departure date/time, load weight, and 10/25/50-mile checkpoint inputs.
- [~] Truck routing API requests up to three route options; provider responses can contain fewer. Two options were returned in the latest Denver to Colorado Springs browser run.
- [x] Route geometry, distance, duration, checkpoints, ETAs, and checkpoint weather shown for selected routes.
- [x] Assessment wind/rain/snow thresholds, load escalations, route eligibility, and recommendation ordering.
- [x] Interactive route map, checkpoint markers/details, risk-colored segments, and route summaries.
- [x] Corridor weather heatmap with all 49 forecast positions from 0 through 48 hours; slider changes do not make provider requests.
- [x] Interactive globe projection with a 2D fallback.
- [~] Responsive layout and basic accessible labels/focus states implemented; manual browser verification was desktop-only.
- [x] Deterministic backend tests and GitHub Actions CI workflow.
- [x] Environment examples, architecture/assumptions/testing notes, deployment instructions, and walkthrough plan.
- [ ] Hosted application published and verified.
- [ ] 5 to 10 minute Loom walkthrough recorded and shared.

## Verification run

- `backend/.venv/Scripts/python.exe manage.py check` — pass, no issues.
- `backend/.venv/Scripts/python.exe manage.py test` — pass, 8 tests.
- `frontend/npm run lint` — pass.
- `frontend/npm run build` — pass; MapLibre produces a 1.06 MB minified chunk warning.
- Chrome live flow — autocomplete, route analysis, checkpoint weather, map, forecast data, and route selection verified. Open-Meteo intermittently returned HTTP 503; outage handling now returns unknown weather and withholds recommendations.
