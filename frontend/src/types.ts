export type RiskLevel =
  | "LOW"
  | "MODERATE"
  | "HIGH"
  | "SEVERE"
  | "NO_TRAVEL"
  | "UNKNOWN";

export type ForecastMetric = "risk" | "wind" | "rain" | "snow";
export type LocationField = "origin" | "destination";

export type Location = {
  lat: number;
  lon: number;
  label: string;
};

export type WeatherObservation = {
  forecast_time: string;
  wind_mph: number | null;
  rain_in_hr: number | null;
  snow_in_hr: number | null;
  temperature_c: number | null;
};

export type Checkpoint = {
  distance_miles: number;
  coordinates: [number, number];
  eta: string;
  risk: RiskLevel;
  weather: WeatherObservation | null;
};

export type RouteSegment = {
  risk: RiskLevel;
  distance_miles: number;
  coordinates: [number, number][];
};

export type RouteOption = {
  id: string;
  label: string;
  coordinates: [number, number][];
  segments: RouteSegment[];
  distance_miles: number;
  duration_seconds: number;
  arrival: string;
  checkpoints: Checkpoint[];
  severe_miles: number;
  high_miles: number;
  average_risk: number;
  no_travel: boolean;
  unknown_weather: boolean;
};

export type ForecastSample = {
  lat: number;
  lon: number;
  forecast_time: string;
  wind_mph: number | null;
  rain_in_hr: number | null;
  snow_in_hr: number | null;
  temperature_c: number | null;
  risk?: RiskLevel;
};

export type CorridorForecast = {
  hours: number;
  departure: string;
  frames: ForecastSample[][];
};

export type AnalyzeResponse = {
  routes: RouteOption[];
  recommended_route_id: string | null;
  heatmap: CorridorForecast;
  message: string | null;
};

export const RISK_COLORS: Record<RiskLevel, string> = {
  LOW: "#22C55E",
  MODERATE: "#EAB308",
  HIGH: "#F97316",
  SEVERE: "#EF4444",
  NO_TRAVEL: "#A855F7",
  UNKNOWN: "#64748B",
};
