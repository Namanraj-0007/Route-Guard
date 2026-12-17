import math
from datetime import timedelta

from .risk_engine import checkpoint_risk, haversine_miles
from .weather import at_time, forecast


def corridor_samples(routes, spacing_miles=35, side_miles=12):
    points = []
    seen = set()
    for coords in routes:
        if len(coords) < 2:
            continue
        total = sum(haversine_miles(a, b) for a, b in zip(coords, coords[1:]))
        spacing = max(spacing_miles, total / 80)
        from .risk_engine import _sample_route

        for cp in _sample_route(coords, spacing):
            lat, lon = cp["coordinates"]
            dlat = side_miles / 69
            dlon = side_miles / max(20, 69 * abs(math.cos(math.radians(lat))))
            for a, b in [
                (lat, lon),
                (lat + dlat, lon),
                (lat - dlat, lon),
                (lat, lon + dlon),
                (lat, lon - dlon),
            ]:
                key = (round(a, 3), round(b, 3))
                if key not in seen:
                    seen.add(key)
                    points.append({"lat": key[0], "lon": key[1]})
    return points


def build_frames(routes, departure, load_lbs=0):
    from concurrent.futures import ThreadPoolExecutor

    points = corridor_samples(routes)
    frames = [[] for _ in range(49)]
    with ThreadPoolExecutor(max_workers=6) as pool:
        data = list(pool.map(lambda p: forecast(p["lat"], p["lon"]), points))
    for p, hourly in zip(points, data):
        for h in range(49):
            eta = departure.replace(minute=0, second=0, microsecond=0) + timedelta(
                hours=h
            )
            weather = at_time(hourly, eta)
            if weather:
                frames[h].append(
                    {**p, **weather, "risk": checkpoint_risk(weather, load_lbs)}
                )
            else:
                frames[h].append(
                    {
                        **p,
                        "forecast_time": eta.isoformat(),
                        "wind_mph": None,
                        "rain_in_hr": None,
                        "snow_in_hr": None,
                        "temperature_c": None,
                        "risk": "UNKNOWN",
                    }
                )
    return {"hours": 49, "departure": departure.isoformat(), "frames": frames}
