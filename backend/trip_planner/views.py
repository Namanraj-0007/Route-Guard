from datetime import timedelta, timezone

from polyline import decode
from rest_framework.decorators import api_view
from rest_framework.response import Response

from .serializers import AnalyzeSerializer
from .services.heatmap import build_frames
from .services.providers import geocode, normalize_route, routes
from .services.risk_engine import (
    RISK_ORDER,
    checkpoint_risk,
    generate_checkpoints,
    haversine_miles,
    recommend,
)
from .services.weather import at_time, forecast


def section_timing(sections, coords):
    # Retain HERE span boundaries and cumulative travel times when returned. Fall back to distance-proportional time.
    total_distance = total_duration = 0
    anchors = []
    for section in sections:
        summary = section.get("summary", {})
        length = section.get("length", summary.get("length", 0)) / 1609.344
        duration = section.get("duration", summary.get("duration", 0))
        spans = section.get("spans", [])
        if spans:
            sdist = stime = 0
            for span in spans:
                sd = span.get("length", 0) / 1609.344
                st = span.get("duration", 0)
                anchors.append(
                    (total_distance + sdist + sd, total_duration + stime + st)
                )
                sdist += sd
                stime += st
        total_distance += length
        total_duration += duration
    return total_distance, total_duration, anchors


def eta_for(cp, dist, duration, anchors, departure):
    mark = cp["distance_miles"]
    prior = (0, 0)
    for bound in anchors:
        if mark <= bound[0]:
            ratio = (
                (mark - prior[0]) / (bound[0] - prior[0]) if bound[0] > prior[0] else 0
            )
            return departure + timedelta(
                seconds=prior[1] + (bound[1] - prior[1]) * ratio
            )
        prior = bound
    return departure + timedelta(seconds=duration * mark / dist if dist else 0)


@api_view(["GET"])
def health(request):
    from django.conf import settings

    return Response(
        {"status": "ok", "routing_provider": settings.ROUTING_PROVIDER.upper()}
    )


@api_view(["GET"])
def search(request):
    q = request.query_params.get("q", "").strip()
    if len(q) < 3:
        return Response({"results": []})
    return Response({"results": geocode(q)})


@api_view(["POST"])
def analyze(request):
    s = AnalyzeSerializer(data=request.data)
    s.is_valid(raise_exception=True)
    d = s.validated_data
    raw = routes(
        d["origin"], {**d["destination"], "gross_weight_lbs": d["load_weight_lbs"]}
    )
    out = []
    geometries = []
    provider_notices = []
    weather_unavailable = False
    for idx, raw_item in enumerate(raw[:3]):
        item = normalize_route(raw_item, idx)
        sections = item.get("sections", [])
        coords = []
        if item.get("provider_notice"):
            provider_notices.append(item["provider_notice"])
        for sec in sections:
            pts = sec.get("coords") or decode(sec["polyline"], 5)
            coords.extend(pts if not coords else pts[1:])
        if len(coords) < 2:
            continue
        dist, duration, anchors = section_timing(sections, coords)
        geometries.append(coords)
        checkpoints = generate_checkpoints(coords, d["checkpoint_interval_miles"])
        departure = d["departure"]
        if departure.tzinfo is None:
            departure = departure.replace(tzinfo=timezone.utc)
        for cp in checkpoints:
            eta = eta_for(cp, dist, duration, anchors, departure)
            cp["eta"] = eta.isoformat()
            weather_data = forecast(*cp["coordinates"])
            weather_unavailable = weather_unavailable or weather_data.get(
                "unavailable", False
            )
            w = at_time(weather_data, eta)
            cp["weather"] = w
            cp["risk"] = checkpoint_risk(w, d["load_weight_lbs"]) if w else "UNKNOWN"
        severe = high = weighted = 0
        segments = []
        for a, b in zip(checkpoints, checkpoints[1:]):
            miles = b["distance_miles"] - a["distance_miles"]
            risk = max((a["risk"], b["risk"]), key=lambda x: RISK_ORDER[x])
            weighted += RISK_ORDER[risk] * miles
            if risk == "SEVERE":
                severe += miles
            if risk == "HIGH":
                high += miles
            # Extract original geometry between checkpoint measures.
            start = a["distance_miles"]
            end = b["distance_miles"]
            acc = 0
            line = [a["coordinates"]]
            for p, q in zip(coords, coords[1:]):
                seg = haversine_miles(p, q)
                next_acc = acc + seg
                if next_acc > start and acc < end:
                    line.append(q)
                acc = next_acc
            line.append(b["coordinates"])
            segments.append(
                {"risk": risk, "distance_miles": round(miles, 3), "coordinates": line}
            )
        out.append(
            {
                "id": f"route-{idx+1}",
                "label": f"Route {idx+1}",
                "coordinates": coords,
                "segments": segments,
                "distance_miles": round(dist, 1),
                "duration_seconds": duration,
                "arrival": (departure + timedelta(seconds=duration)).isoformat(),
                "checkpoints": checkpoints,
                "severe_miles": round(severe, 2),
                "high_miles": round(high, 2),
                "average_risk": weighted / dist if dist else 5,
                "no_travel": any(c["risk"] == "NO_TRAVEL" for c in checkpoints),
                "unknown_weather": any(c["risk"] == "UNKNOWN" for c in checkpoints),
            }
        )
    chosen = recommend(out)
    departure = d["departure"]
    if departure.tzinfo is None:
        departure = departure.replace(tzinfo=timezone.utc)
    heatmap = (
        build_frames(geometries, departure, d["load_weight_lbs"])
        if geometries
        else {"hours": 49, "frames": [[] for _ in range(49)]}
    )
    notice = " ".join(provider_notices)
    if weather_unavailable:
        notice = (
            (notice + " " if notice else "")
            + "Weather provider is unavailable. Weather risk is unknown, so no route can be recommended."
        )
    return Response(
        {
            "routes": out,
            "recommended_route_id": chosen["id"] if chosen else None,
            "recommendation": (
                {
                    "route_id": chosen["id"],
                    "severe_miles": chosen["severe_miles"],
                    "high_miles": chosen["high_miles"],
                    "average_risk": round(chosen["average_risk"], 3),
                    "duration_seconds": chosen["duration_seconds"],
                }
                if chosen
                else None
            ),
            "heatmap": heatmap,
            "message": (
                notice
                or (None if chosen else "No route has complete safe forecast data.")
            ),
        }
    )
