import { useEffect, useMemo, useRef, useState } from "react";
import { ShieldCheck } from "lucide-react";
import type { MapRef } from "react-map-gl/maplibre";
import TripPlanner from "./components/TripPlanner";
import RouteMap from "./components/RouteMap";
import ForecastPanel from "./components/ForecastPanel";
import RouteComparison from "./components/RouteComparison";
import { getAverage, getMetricSummary, getPeak } from "./forecast-math";
import {
  buildRouteFeatures,
  buildWeatherFeatures,
  getWeatherColorExpression,
} from "./map-data";
import {
  type AnalyzeResponse,
  type Checkpoint,
  type ForecastMetric,
  type Location,
  type LocationField,
  type RouteOption,
} from "./types";

const API = import.meta.env.VITE_API_BASE_URL || "/api";

type HealthResponse = { status: string; routing_provider?: string };
type LocationSearchResponse = { results: Location[] };
type ApiErrorResponse = { detail?: string };

export default function App() {
  const mapRef = useRef<MapRef | null>(null);
  const searchRequest = useRef(0);
  const searchTimer = useRef<number | undefined>(undefined);
  const [origin, setOrigin] = useState<Location | null>(null);
  const [destination, setDestination] = useState<Location | null>(null);
  const [originQuery, setOriginQuery] = useState("");
  const [destinationQuery, setDestinationQuery] = useState("");
  const [suggestions, setSuggestions] = useState<Location[]>([]);
  const [activeSearchField, setActiveSearchField] =
    useState<LocationField>("origin");
  const [searchError, setSearchError] = useState("");
  const [isGlobeView, setIsGlobeView] = useState(true);
  const [apiStatus, setApiStatus] = useState<"checking" | "online" | "offline">(
    "checking",
  );
  const [routingProvider, setRoutingProvider] = useState("");
  const [departureDate, setDepartureDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [departureTime, setDepartureTime] = useState("08:00");
  const [cargoWeight, setCargoWeight] = useState("36000");
  const [checkpointIntervalMiles, setCheckpointIntervalMiles] = useState(25);
  const [routes, setRoutes] = useState<RouteOption[]>([]);
  const [recommendedRouteId, setRecommendedRouteId] = useState("");
  const [selectedRouteId, setSelectedRouteId] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState("");
  const [forecastHour, setForecastHour] = useState(0);
  const [isForecastPlaying, setIsForecastPlaying] = useState(false);
  const [forecastMetric, setForecastMetric] = useState<ForecastMetric>("risk");
  const [isHeatmapVisible, setIsHeatmapVisible] = useState(true);
  const [forecast, setForecast] = useState<AnalyzeResponse["heatmap"] | null>(
    null,
  );
  const [selectedCheckpoint, setSelectedCheckpoint] =
    useState<Checkpoint | null>(null);
  const [isPlannerCollapsed, setIsPlannerCollapsed] = useState(false);
  useEffect(() => () => window.clearTimeout(searchTimer.current), []);
  useEffect(() => {
    let live = true;
    fetch(`${API}/health/`)
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((x: HealthResponse) => {
        if (live) {
          setApiStatus(x.status === "ok" ? "online" : "offline");
          setRoutingProvider(x.routing_provider || "");
        }
      })
      .catch(() => {
        if (live) setApiStatus("offline");
      });
    return () => {
      live = false;
    };
  }, []);
  useEffect(() => {
    if (!isForecastPlaying) return;
    const id = window.setInterval(
      () => setForecastHour((v) => (v >= 48 ? 0 : v + 1)),
      1000,
    );
    return () => window.clearInterval(id);
  }, [isForecastPlaying]);
  useEffect(() => {
    if (!routes.length || !mapRef.current) return;
    const pts = routes.flatMap((r) => r.coordinates);
    const lons = pts.map((p) => p[1]),
      lats = pts.map((p) => p[0]);
    mapRef.current.fitBounds(
      [
        [Math.min(...lons), Math.min(...lats)],
        [Math.max(...lons), Math.max(...lats)],
      ],
      {
        padding: { top: 45, bottom: 75, left: 45, right: 45 },
        duration: 700,
        maxZoom: 9,
      },
    );
  }, [routes]);
  function toggleView() {
    const next = !isGlobeView;
    setIsGlobeView(next);
    mapRef.current?.getMap?.()?.easeTo({
      pitch: next ? 42 : 0,
      bearing: next ? -12 : 0,
      duration: 850,
    });
  }
  function searchLocations(query: string, field: LocationField) {
    setActiveSearchField(field);
    window.clearTimeout(searchTimer.current);
    const request = ++searchRequest.current;
    setSearchError("");
    if (query.trim().length < 3) {
      setSuggestions([]);
      return;
    }
    searchTimer.current = window.setTimeout(() => {
      void (async () => {
        try {
          const response = await fetch(
            `${API}/locations/search/?q=${encodeURIComponent(query.trim())}`,
          );
          if (!response.ok) {
            throw new Error("Location search is temporarily unavailable.");
          }
          const data: LocationSearchResponse = await response.json();
          if (request === searchRequest.current) {
            setSuggestions(data.results);
          }
        } catch (error: unknown) {
          if (request !== searchRequest.current) return;
          setSuggestions([]);
          setSearchError(
            error instanceof Error
              ? error.message
              : "Location search is temporarily unavailable.",
          );
        }
      })();
    }, 250);
  }
  function handleSearchChange(query: string, field: LocationField) {
    if (field === "origin") {
      setOrigin(null);
      setOriginQuery(query);
    } else {
      setDestination(null);
      setDestinationQuery(query);
    }
    searchLocations(query, field);
  }
  function choose(location: Location, field: LocationField) {
    setActiveSearchField(field);
    window.clearTimeout(searchTimer.current);
    searchRequest.current++;
    if (field === "origin") {
      setOrigin(location);
      setOriginQuery(location.label);
    } else {
      setDestination(location);
      setDestinationQuery(location.label);
    }
    setSuggestions([]);
    setSearchError("");
  }
  async function analyze() {
    setAnalysisError("");
    if (!origin || !destination) {
      setAnalysisError("Select both locations from search results.");
      return;
    }
    setIsAnalyzing(true);
    try {
      const response = await fetch(`${API}/analyze/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          origin,
          destination,
          departure: new Date(
            `${departureDate}T${departureTime}`,
          ).toISOString(),
          load_weight_lbs: Number(cargoWeight),
          checkpoint_interval_miles: checkpointIntervalMiles,
        }),
      });
      const raw = await response.text();
      let data: AnalyzeResponse;
      try {
        data = JSON.parse(raw) as AnalyzeResponse;
      } catch {
        throw Error(
          response.ok
            ? "Server returned an invalid response."
            : `Server error (HTTP ${response.status}). Please try again.`,
        );
      }
      if (!response.ok) {
        const errorData = data as unknown as ApiErrorResponse;
        throw new Error(errorData.detail || "Analysis failed.");
      }
      setRoutes(data.routes);
      setIsPlannerCollapsed(true);
      setForecast(data.heatmap);
      setForecastHour(0);
      setRecommendedRouteId(data.recommended_route_id || "");
      setSelectedRouteId(data.recommended_route_id || data.routes[0]?.id || "");
      if (data.message) setAnalysisError(data.message);
    } catch (error: unknown) {
      setAnalysisError(
        error instanceof Error ? error.message : "Analysis failed.",
      );
    } finally {
      setIsAnalyzing(false);
    }
  }
  const activeRoute = routes.find((route) => route.id === selectedRouteId);
  const currentFrame = forecast?.frames?.[forecastHour] ?? [];
  const routeFeatures = useMemo(() => buildRouteFeatures(routes), [routes]);
  const weatherFeatures = useMemo(
    () => buildWeatherFeatures(currentFrame, forecastMetric),
    [currentFrame, forecastMetric],
  );
  const averageWind = useMemo(
    () => getAverage(currentFrame, "wind_mph"),
    [currentFrame],
  );
  const peakRain = useMemo(
    () => getPeak(currentFrame, "rain_in_hr"),
    [currentFrame],
  );
  const peakSnow = useMemo(
    () => getPeak(currentFrame, "snow_in_hr"),
    [currentFrame],
  );
  const metricSummary = useMemo(
    () => getMetricSummary(currentFrame, forecastMetric),
    [currentFrame, forecastMetric],
  );
  const sampleColor = useMemo(
    () => getWeatherColorExpression(forecastMetric),
    [forecastMetric],
  );
  const forecastTimestamp =
    currentFrame[0]?.forecast_time || forecast?.departure || null;

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">
          <div className="brandmark">
            <ShieldCheck />
          </div>
          <div>
            <b>routeguard</b>
            <small>FLEET WEATHER INTELLIGENCE</small>
          </div>
        </div>
        <div className="header-status">
          <span className={`sys status-${apiStatus}`} role="status">
            <i aria-hidden="true" />
            {apiStatus === "checking"
              ? "API CHECKING"
              : apiStatus === "online"
                ? "API CONNECTED"
                : "API OFFLINE"}
          </span>
          <span className="sys sys-weather">
            <i aria-hidden="true" />
            {currentFrame.length ? "WEATHER DATA READY" : "WEATHER AWAITING"}
          </span>
        </div>
      </header>
      <main className="workspace">
        <TripPlanner
          collapsed={isPlannerCollapsed}
          onToggleCollapsed={() => setIsPlannerCollapsed(!isPlannerCollapsed)}
          originQuery={originQuery}
          destinationQuery={destinationQuery}
          onQueryChange={handleSearchChange}
          suggestions={suggestions}
          activeSearchField={activeSearchField}
          searchError={searchError}
          onChooseLocation={choose}
          departureDate={departureDate}
          departureTime={departureTime}
          onDepartureDateChange={setDepartureDate}
          onDepartureTimeChange={setDepartureTime}
          cargoWeight={cargoWeight}
          onCargoWeightChange={setCargoWeight}
          checkpointIntervalMiles={checkpointIntervalMiles}
          onCheckpointIntervalChange={setCheckpointIntervalMiles}
          isAnalyzing={isAnalyzing}
          canAnalyze={Boolean(origin && destination)}
          analysisError={analysisError}
          onAnalyze={analyze}
        />
        <section className="content">
          <div className="maphead">
            <div>
              <small className="eyebrow">LIVE ROUTE INTELLIGENCE</small>
              <h2>
                {activeRoute && origin && destination
                  ? `${origin.label.split(",")[0]} to ${destination.label.split(",")[0]}`
                  : "Your route at a glance"}
              </h2>
            </div>
            <span className="sys">
              <i aria-hidden="true" />{" "}
              {currentFrame.length
                ? "WEATHER LAYERS ACTIVE"
                : "WEATHER LAYERS IDLE"}
            </span>
          </div>
          <RouteMap
            mapRef={mapRef}
            isGlobeView={isGlobeView}
            onToggleView={toggleView}
            activeRoute={activeRoute}
            routes={routes}
            selectedRouteId={selectedRouteId}
            origin={origin}
            destination={destination}
            selectedCheckpoint={selectedCheckpoint}
            onSelectCheckpoint={setSelectedCheckpoint}
            onCloseCheckpoint={() => setSelectedCheckpoint(null)}
            forecastMetric={forecastMetric}
            isHeatmapVisible={isHeatmapVisible}
            sampleColor={sampleColor}
            sampleCount={currentFrame.length}
            routeFeatures={routeFeatures}
            weatherFeatures={weatherFeatures}
          />
          <ForecastPanel
            activeRoute={activeRoute}
            currentFrame={currentFrame}
            forecastMetric={forecastMetric}
            forecastHour={forecastHour}
            forecastTimestamp={forecastTimestamp}
            isForecastPlaying={isForecastPlaying}
            isHeatmapVisible={isHeatmapVisible}
            averageWind={averageWind}
            peakRain={peakRain}
            peakSnow={peakSnow}
            metricSummary={metricSummary}
            onMetricChange={setForecastMetric}
            onHourChange={setForecastHour}
            onTogglePlayback={() => setIsForecastPlaying(!isForecastPlaying)}
            onToggleHeatmap={() => setIsHeatmapVisible(!isHeatmapVisible)}
          />
          <RouteComparison
            routes={routes}
            activeRoute={activeRoute}
            recommendedRouteId={recommendedRouteId}
            selectedRouteId={selectedRouteId}
            onSelectRoute={setSelectedRouteId}
          />
        </section>
      </main>
      <footer>
        ROUTEGUARD · FLEET ROUTE INTELLIGENCE{" "}
        <span>Forecast: Open-Meteo · Routing: {routingProvider || "…"}</span>
      </footer>
    </div>
  );
}
