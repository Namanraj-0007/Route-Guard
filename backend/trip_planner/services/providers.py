import httpx
from django.conf import settings
from rest_framework.exceptions import APIException


class ProviderError(APIException):
    status_code = 502
    default_code = "provider_error"

    def __init__(
        self,
        detail="Routing provider request failed.",
        provider_status=None,
        provider_code=None,
    ):
        super().__init__(detail)
        self.provider_status = provider_status
        self.provider_code = provider_code


class ProviderUnavailable(ProviderError):
    status_code = 503


def _request(method, url, **kwargs):
    try:
        with httpx.Client(timeout=httpx.Timeout(20, connect=5)) as client:
            r = client.request(method, url, **kwargs)
        if r.status_code == 429:
            raise ProviderUnavailable(
                "Routing provider rate limit reached; retry shortly.", 429
            )
        if r.is_error:
            try:
                payload = r.json().get("error", {})
                code = payload.get("code")
            except (ValueError, AttributeError):
                code = None
            raise ProviderError(
                f'Routing provider rejected the request (HTTP {r.status_code}, code {code or "unknown"}).',
                r.status_code,
                code,
            )
        return r.json()
    except httpx.HTTPError as exc:
        raise ProviderUnavailable("Routing provider could not be reached.") from exc


def _ors_headers():
    if not settings.ORS_API_KEY:
        raise ProviderUnavailable("ORS_API_KEY is not configured in backend/.env.")
    return {"Authorization": settings.ORS_API_KEY, "Content-Type": "application/json"}


def ors_geocode(q):
    data = _request(
        "GET",
        "https://api.heigit.org/pelias/v1/autocomplete",
        headers=_ors_headers(),
        params={"text": q, "size": 5},
    )
    return [
        {
            "label": f.get("properties", {}).get("label", "Location"),
            "lat": f["geometry"]["coordinates"][1],
            "lon": f["geometry"]["coordinates"][0],
        }
        for f in data.get("features", [])
    ]


def ors_routes(o, d):
    body = {
        "coordinates": [[o["lon"], o["lat"]], [d["lon"], d["lat"]]],
        "instructions": True,
        "geometry": True,
        "geometry_simplify": False,
        "elevation": False,
        "options": {
            "profile_params": {
                "restrictions": {
                    "height": 4.1,
                    "width": 2.6,
                    "length": 21,
                    "weight": float(d.get("gross_weight_lbs", 80000)) * 0.000453592,
                }
            }
        },
        "alternative_routes": {
            "target_count": 2,
            "share_factor": 0.6,
            "weight_factor": 1.4,
        },
    }
    url = "https://api.heigit.org/openrouteservice/v2/directions/driving-hgv/geojson"
    notice = None
    try:
        data = _request("POST", url, headers=_ors_headers(), json=body)
    except ProviderError as exc:
        if exc.provider_status != 400 or exc.provider_code != 2004:
            raise
        body.pop("alternative_routes")
        data = _request("POST", url, headers=_ors_headers(), json=body)
        notice = "The provider limits alternative-route search to trips under 100 km. Showing the valid primary truck route."
    features = data.get("features", [])
    if notice and features:
        features[0].setdefault("properties", {})["_provider_notice"] = notice
    return features


def here_geocode(q):
    key = settings.HERE_API_KEY
    if not key:
        raise ProviderUnavailable("HERE_API_KEY is not configured.")
    d = _request(
        "GET",
        "https://geocode.search.hereapi.com/v1/geocode",
        params={"q": q, "limit": 5, "apiKey": key},
    )
    return [
        {"label": x["title"], "lat": x["position"]["lat"], "lon": x["position"]["lng"]}
        for x in d.get("items", [])
    ]


def here_routes(o, d):
    key = settings.HERE_API_KEY
    if not key:
        raise ProviderUnavailable("HERE_API_KEY is not configured.")
    data = _request(
        "GET",
        "https://router.hereapi.com/v8/routes",
        params={
            "transportMode": "truck",
            "origin": f"{o['lat']},{o['lon']}",
            "destination": f"{d['lat']},{d['lon']}",
            "return": "polyline,summary,spans",
            "alternatives": 2,
            "apiKey": key,
        },
    )
    return data.get("routes", [])


def geocode(q):
    return ors_geocode(q) if settings.ROUTING_PROVIDER == "ors" else here_geocode(q)


def routes(o, d):
    return ors_routes(o, d) if settings.ROUTING_PROVIDER == "ors" else here_routes(o, d)


def normalize_route(item, index=0):
    if "geometry" in item:
        coords = [(p[1], p[0]) for p in item["geometry"]["coordinates"]]
        props = item.get("properties", {})
        summary = props.get("summary", {})
        return {
            "sections": [
                {
                    "coords": coords,
                    "length": summary.get("distance", 0),
                    "duration": summary.get("duration", 0),
                    "spans": [],
                }
            ],
            "label": f"Route {index+1}",
            "provider_notice": props.get("_provider_notice"),
        }
    return item
