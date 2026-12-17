from datetime import datetime, timezone

from django.test import SimpleTestCase

from trip_planner.services.risk_engine import (
    checkpoint_risk,
    classify_condition,
    estimate_eta,
    generate_checkpoints,
    recommend,
)


class RiskTests(SimpleTestCase):
    def test_boundaries(self):
        self.assertEqual(
            [classify_condition(v, "wind") for v in [24, 25, 35, 45, 55]],
            ["LOW", "MODERATE", "HIGH", "SEVERE", "NO_TRAVEL"],
        )
        self.assertEqual(
            [classify_condition(v, "rain") for v in [0.09, 0.1, 0.25, 0.5, 1, 1.01]],
            ["LOW", "MODERATE", "HIGH", "SEVERE", "SEVERE", "NO_TRAVEL"],
        )
        self.assertEqual(
            [classify_condition(v, "snow") for v in [0.49, 0.5, 1, 2, 3, 3.1]],
            ["LOW", "MODERATE", "HIGH", "SEVERE", "SEVERE", "NO_TRAVEL"],
        )

    def test_load_boundaries_and_missing_weather(self):
        w = {"wind_mph": 45, "rain_in_hr": 0, "snow_in_hr": 0}
        self.assertEqual(checkpoint_risk(w, 30000), "SEVERE")
        self.assertEqual(checkpoint_risk(w, 30001), "NO_TRAVEL")
        w["wind_mph"] = 35
        self.assertEqual(checkpoint_risk(w, 40000), "HIGH")
        self.assertEqual(checkpoint_risk(w, 40001), "SEVERE")
        self.assertEqual(
            checkpoint_risk({"wind_mph": None, "rain_in_hr": 0, "snow_in_hr": 0}, 100),
            "UNKNOWN",
        )

    def test_checkpoints_eta_and_recommendation(self):
        points = generate_checkpoints([(0, 0), (0, 1)], 50)
        self.assertEqual(points[0]["distance_miles"], 0)
        self.assertAlmostEqual(points[1]["distance_miles"], 50)
        self.assertEqual(len(points), 3)
        self.assertEqual(
            estimate_eta(
                datetime(2025, 1, 1, tzinfo=timezone.utc), 25, 50, 3600
            ).minute,
            30,
        )
        a = {
            "id": "a",
            "severe_miles": 1,
            "high_miles": 2,
            "average_risk": 1,
            "duration_seconds": 4,
        }
        b = {
            "id": "b",
            "severe_miles": 1,
            "high_miles": 1,
            "average_risk": 5,
            "duration_seconds": 10,
        }
        self.assertEqual(recommend([a, b])["id"], "b")
        self.assertIsNone(recommend([{**a, "no_travel": True}]))
