from django.test import SimpleTestCase

from trip_planner.services.heatmap import corridor_samples
from trip_planner.services.risk_engine import (
    checkpoint_risk,
    classify_condition,
    generate_checkpoints,
    recommend,
)


class ExpandedRiskTests(SimpleTestCase):
    def test_pdf_boundaries(self):
        for v, e in [
            (24.99, "LOW"),
            (25, "MODERATE"),
            (34.99, "MODERATE"),
            (35, "HIGH"),
            (44.99, "HIGH"),
            (45, "SEVERE"),
            (54.99, "SEVERE"),
            (55, "NO_TRAVEL"),
        ]:
            self.assertEqual(classify_condition(v, "wind"), e)
        for v, e in [
            (0.099, "LOW"),
            (0.1, "MODERATE"),
            (0.249, "MODERATE"),
            (0.25, "HIGH"),
            (0.499, "HIGH"),
            (0.5, "SEVERE"),
            (1, "SEVERE"),
            (1.01, "NO_TRAVEL"),
        ]:
            self.assertEqual(classify_condition(v, "rain"), e)
        for v, e in [
            (0.499, "LOW"),
            (0.5, "MODERATE"),
            (0.999, "MODERATE"),
            (1, "HIGH"),
            (1.999, "HIGH"),
            (2, "SEVERE"),
            (3, "SEVERE"),
            (3.01, "NO_TRAVEL"),
        ]:
            self.assertEqual(classify_condition(v, "snow"), e)

    def test_invalid_and_load_strictness(self):
        with self.assertRaises(ValueError):
            classify_condition(-1, "wind")
        for wind, load, expected in [
            (55, 1, "NO_TRAVEL"),
            (45, 30000, "SEVERE"),
            (45, 30001, "NO_TRAVEL"),
            (35, 40000, "HIGH"),
            (35, 40001, "SEVERE"),
        ]:
            self.assertEqual(
                checkpoint_risk(
                    {"wind_mph": wind, "rain_in_hr": 0, "snow_in_hr": 0}, load
                ),
                expected,
            )

    def test_spacing_and_lateral_samples(self):
        for interval in [10, 25, 50]:
            self.assertEqual(
                generate_checkpoints([(0, 0), (0, 0.2)], interval)[0]["distance_miles"],
                0,
            )
        pts = corridor_samples([[(38, -100), (38, -99)]])
        self.assertGreaterEqual(len(pts), 10)
        self.assertEqual(len(pts), len({(p["lat"], p["lon"]) for p in pts}))

    def test_incomplete_and_deterministic_tie(self):
        a = {
            "id": "a",
            "severe_miles": 0,
            "high_miles": 0,
            "average_risk": 1,
            "duration_seconds": 5,
        }
        b = {**a, "id": "b", "duration_seconds": 6}
        self.assertEqual(recommend([b, a])["id"], "a")
        self.assertIsNone(recommend([{**a, "unknown_weather": True}]))
