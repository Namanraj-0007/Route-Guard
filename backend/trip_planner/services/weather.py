import httpx
from django.conf import settings
from django.core.cache import cache


def forecast(lat, lon):
    unavailable = cache.get("weather:provider_unavailable")
    if unavailable is not None:
        return unavailable
    key = f"weather:{lat:.3f}:{lon:.3f}"
    cached = cache.get(key)
    if cached is not None:
        return cached
    params = {
        "latitude": lat,
        "longitude": lon,
        "hourly": "temperature_2m,precipitation,rain,snowfall,wind_speed_10m",
        "wind_speed_unit": "mph",
        "precipitation_unit": "inch",
        "forecast_days": 7,
        "timezone": "UTC",
    }
    try:
        with httpx.Client(timeout=httpx.Timeout(12, connect=5)) as client:
            response = client.get(
                f"{settings.WEATHER_API_BASE_URL}/forecast", params=params
            )
            response.raise_for_status()
            data = response.json()
    except httpx.HTTPError:
        # Keep route analysis available during a provider outage. Unknown weather
        # must remain ineligible for recommendation, and a short circuit avoids
        # repeating a failing request for every point in the corridor.
        unavailable = {
            "time": [],
            "wind_mph": [],
            "rain_in_hr": [],
            "snow_in_hr": [],
            "temperature_c": [],
            "unavailable": True,
        }
        cache.set("weather:provider_unavailable", unavailable, 60)
        return unavailable
    hourly = data.get("hourly", {})
    result = {
        "time": hourly.get("time", []),
        "wind_mph": hourly.get("wind_speed_10m", []),
        "rain_in_hr": hourly.get("rain", []),
        "snow_in_hr": hourly.get("snowfall", []),
        "temperature_c": hourly.get("temperature_2m", []),
    }
    cache.set(key, result, settings.CACHE_TIMEOUT_SECONDS)
    return result


def at_time(data, eta):
    from datetime import datetime, timezone

    times = data.get("time", [])
    if not times:
        return None
    target = eta.timestamp()
    ix = min(
        range(len(times)),
        key=lambda i: abs(
            target
            - datetime.fromisoformat(times[i]).replace(tzinfo=timezone.utc).timestamp()
        ),
    )
    if (
        abs(
            target
            - datetime.fromisoformat(times[ix]).replace(tzinfo=timezone.utc).timestamp()
        )
        > 5400
    ):
        return None

    def val(k):
        return data[k][ix] if ix < len(data[k]) else None

    return {
        "forecast_time": times[ix],
        "wind_mph": val("wind_mph"),
        "rain_in_hr": val("rain_in_hr"),
        "snow_in_hr": val("snow_in_hr"),
        "temperature_c": val("temperature_c"),
    }
