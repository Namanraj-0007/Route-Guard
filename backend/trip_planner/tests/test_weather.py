from datetime import datetime, timezone
from unittest.mock import patch

import httpx
from django.core.cache import cache
from django.test import SimpleTestCase

from trip_planner.services.weather import at_time, forecast


class WeatherOutageTests(SimpleTestCase):
    def setUp(self):
        cache.clear()

    def tearDown(self):
        cache.clear()

    def test_provider_outage_returns_unknown_weather_and_opens_short_circuit(self):
        with patch(
            "trip_planner.services.weather.httpx.Client",
            side_effect=httpx.ConnectError("offline"),
        ) as client:
            first = forecast(39.7, -105.0)
            second = forecast(38.8, -104.8)

        self.assertTrue(first["unavailable"])
        self.assertEqual(first["time"], [])
        self.assertEqual(second, first)
        self.assertEqual(client.call_count, 1)
        self.assertIsNone(at_time(first, datetime.now(timezone.utc)))
