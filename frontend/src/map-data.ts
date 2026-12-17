import type { Feature, FeatureCollection, LineString, Point } from "geojson";
import type { ExpressionSpecification } from "maplibre-gl";
import type {
  ForecastMetric,
  ForecastSample,
  RiskLevel,
  RouteOption,
} from "./types";
import { RISK_COLORS } from "./types";

type RouteProperties = {
  routeId: string;
  segmentId: string;
  risk: RiskLevel;
  distance: number;
};

type WeatherProperties = {
  value: number;
  forecastTime: string;
  risk: RiskLevel;
};

const RISK_VALUES: Record<RiskLevel, number | null> = {
  LOW: 0,
  MODERATE: 1,
  HIGH: 2,
  SEVERE: 3,
  NO_TRAVEL: 4,
  UNKNOWN: null,
};

export const RISK_COLOR_EXPRESSION: ExpressionSpecification = [
  "match",
  ["get", "risk"],
  "LOW",
  RISK_COLORS.LOW,
  "MODERATE",
  RISK_COLORS.MODERATE,
  "HIGH",
  RISK_COLORS.HIGH,
  "SEVERE",
  RISK_COLORS.SEVERE,
  "NO_TRAVEL",
  RISK_COLORS.NO_TRAVEL,
  RISK_COLORS.UNKNOWN,
];

const WIND_COLOR_EXPRESSION: ExpressionSpecification = [
  "interpolate",
  ["linear"],
  ["get", "value"],
  0,
  "#38BDF8",
  25,
  RISK_COLORS.LOW,
  35,
  RISK_COLORS.MODERATE,
  45,
  RISK_COLORS.HIGH,
  55,
  RISK_COLORS.SEVERE,
];

const RAIN_COLOR_EXPRESSION: ExpressionSpecification = [
  "interpolate",
  ["linear"],
  ["get", "value"],
  0,
  "#38BDF8",
  0.1,
  RISK_COLORS.LOW,
  0.25,
  RISK_COLORS.MODERATE,
  0.5,
  RISK_COLORS.HIGH,
  1,
  RISK_COLORS.SEVERE,
];

const SNOW_COLOR_EXPRESSION: ExpressionSpecification = [
  "interpolate",
  ["linear"],
  ["get", "value"],
  0,
  "#38BDF8",
  0.5,
  RISK_COLORS.LOW,
  1,
  RISK_COLORS.MODERATE,
  2,
  RISK_COLORS.HIGH,
  3,
  RISK_COLORS.SEVERE,
];

export function getWeatherColorExpression(metric: ForecastMetric) {
  if (metric === "risk") return RISK_COLOR_EXPRESSION;
  if (metric === "wind") return WIND_COLOR_EXPRESSION;
  if (metric === "rain") return RAIN_COLOR_EXPRESSION;
  return SNOW_COLOR_EXPRESSION;
}

export function buildRouteFeatures(
  routes: RouteOption[],
): FeatureCollection<LineString, RouteProperties> {
  const features: Feature<LineString, RouteProperties>[] = routes.flatMap(
    (route) =>
      route.segments.map((segment, index) => ({
        type: "Feature",
        properties: {
          routeId: route.id,
          segmentId: `${route.id}-${index}`,
          risk: segment.risk,
          distance: segment.distance_miles,
        },
        geometry: {
          type: "LineString",
          coordinates: segment.coordinates.map(([lat, lon]) => [lon, lat]),
        },
      })),
  );

  return { type: "FeatureCollection", features };
}

function valueFor(sample: ForecastSample, metric: ForecastMetric) {
  if (metric === "wind") return sample.wind_mph;
  if (metric === "rain") return sample.rain_in_hr;
  if (metric === "snow") return sample.snow_in_hr;
  return sample.risk ? RISK_VALUES[sample.risk] : null;
}

export function buildWeatherFeatures(
  samples: ForecastSample[],
  metric: ForecastMetric,
): FeatureCollection<Point, WeatherProperties> {
  const features = samples.flatMap((sample) => {
    const value = valueFor(sample, metric);
    if (value === null) return [];

    return [
      {
        type: "Feature" as const,
        properties: {
          value,
          forecastTime: sample.forecast_time,
          risk: sample.risk || "UNKNOWN",
        },
        geometry: {
          type: "Point" as const,
          coordinates: [sample.lon, sample.lat],
        },
      },
    ];
  });

  return { type: "FeatureCollection", features };
}
