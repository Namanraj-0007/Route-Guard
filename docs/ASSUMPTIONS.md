# Assumptions and boundaries

- Routing providers can return fewer alternatives than requested. The interface displays the alternatives actually returned and does not invent routes.
- Weather is matched to checkpoint ETA using the nearest available forecast hour. Forecast timestamps are UTC provider timestamps rendered in the viewer's local timezone.
- Missing, empty, or unavailable forecast data is classified as unknown. Routes with unknown checkpoint weather are not eligible for recommendation.
- Risk thresholds use lower inclusive bounds as documented in the README and implemented by `backend/trip_planner/services/risk_engine.py`. The weight escalation rules apply to wind classifications.
- Corridor frames cover departure through hour 48. Metric selection and playback operate on the already returned frames; changing them does not call the weather provider again.
- The basemap is Carto Positron and remains light for geographic contrast. The surrounding RouteGuard interface uses monochrome surfaces; severity colors remain meaningful on routes and weather layers.
- The local date input defaults from the browser clock. The API receives a timezone aware departure instant.
- Hosted deployment and a recorded walkthrough require external credentials and publishing steps; local checks alone do not imply those deliverables are complete.
