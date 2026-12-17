from datetime import timedelta
from math import asin, cos, radians, sin, sqrt

RISK_ORDER = {
    "LOW": 0,
    "MODERATE": 1,
    "HIGH": 2,
    "SEVERE": 3,
    "NO_TRAVEL": 4,
    "UNKNOWN": 5,
}


def classify_condition(value, kind):
    if value is None:
        return "UNKNOWN"
    if not isinstance(value, (int, float)) or value < 0:
        raise ValueError("Weather measurements must be non-negative numbers")
    if kind == "wind":
        return (
            "LOW"
            if value < 25
            else (
                "MODERATE"
                if value < 35
                else "HIGH" if value < 45 else "SEVERE" if value < 55 else "NO_TRAVEL"
            )
        )
    if kind == "rain":
        return (
            "LOW"
            if value < 0.10
            else (
                "MODERATE"
                if value < 0.25
                else "HIGH" if value < 0.50 else "SEVERE" if value <= 1 else "NO_TRAVEL"
            )
        )
    if kind == "snow":
        return (
            "LOW"
            if value < 0.5
            else (
                "MODERATE"
                if value < 1
                else "HIGH" if value < 2 else "SEVERE" if value <= 3 else "NO_TRAVEL"
            )
        )
    raise ValueError(f"Unsupported condition: {kind}")


def checkpoint_risk(weather, load_lbs):
    levels = [
        classify_condition(weather.get(k), kind)
        for k, kind in [
            ("wind_mph", "wind"),
            ("rain_in_hr", "rain"),
            ("snow_in_hr", "snow"),
        ]
    ]
    if "UNKNOWN" in levels:
        return "UNKNOWN"
    wind = weather["wind_mph"]
    if wind >= 55 or (45 <= wind < 55 and load_lbs > 30000):
        return "NO_TRAVEL"
    if 35 <= wind < 45 and load_lbs > 40000:
        return "SEVERE"
    return max(levels, key=lambda x: RISK_ORDER[x])


def haversine_miles(a, b):
    lat1, lon1 = a
    lat2, lon2 = b
    dlat, dlon = radians(lat2 - lat1), radians(lon2 - lon1)
    return (
        3958.7613
        * 2
        * asin(
            sqrt(
                sin(dlat / 2) ** 2
                + cos(radians(lat1)) * cos(radians(lat2)) * sin(dlon / 2) ** 2
            )
        )
    )


def interpolate(a, b, r):
    return (a[0] + (b[0] - a[0]) * r, a[1] + (b[1] - a[1]) * r)


def _sample_route(coords, interval):
    lengths = [haversine_miles(a, b) for a, b in zip(coords, coords[1:])]
    total = sum(lengths)
    marks = [0.0]
    m = interval
    while m < total:
        marks.append(m)
        m += interval
    if total > 0:
        marks.append(total)
    out = []
    for mark in marks:
        passed = 0
        for i, seg in enumerate(lengths):
            if mark <= passed + seg or i == len(lengths) - 1:
                out.append(
                    {
                        "distance_miles": mark,
                        "coordinates": interpolate(
                            coords[i],
                            coords[i + 1],
                            0 if not seg else min(1, (mark - passed) / seg),
                        ),
                    }
                )
                break
            passed += seg
    return out


def generate_checkpoints(coords, interval_miles):
    if interval_miles not in (10, 25, 50):
        raise ValueError("Checkpoint interval must be 10, 25, or 50 miles")
    if len(coords) < 2:
        raise ValueError("Route requires at least two coordinates")
    return _sample_route(coords, float(interval_miles))


def estimate_eta(departure, distance_miles, total_miles, duration_seconds):
    return (
        departure
        if total_miles <= 0
        else departure
        + timedelta(seconds=duration_seconds * distance_miles / total_miles)
    )


def recommend(routes):
    eligible = [
        r for r in routes if not r.get("no_travel") and not r.get("unknown_weather")
    ]
    return (
        min(
            eligible,
            key=lambda r: (
                r["severe_miles"],
                r["high_miles"],
                r["average_risk"],
                r["duration_seconds"],
                r["id"],
            ),
        )
        if eligible
        else None
    )
