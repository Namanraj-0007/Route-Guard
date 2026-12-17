# API

- `GET /api/health/` returns service status and configured routing provider.
- `GET /api/locations/search/?q=<query>` returns geocoded location matches.
- `POST /api/analyze/` accepts `origin`, `destination`, ISO `departure`, `load_weight_lbs`, and `checkpoint_interval_miles` (10, 25, or 50).

The analysis response contains provider-returned routes, checkpoint weather/risk, recommendation, route summaries, and 49 hourly corridor frames from hour 0 through hour 48. Routes with missing weather remain ineligible for recommendation.
