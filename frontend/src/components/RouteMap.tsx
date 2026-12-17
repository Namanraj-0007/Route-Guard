import type { RefObject } from "react";
import Map, {
  Layer,
  Marker,
  NavigationControl,
  Popup,
  Source,
  type MapRef,
} from "react-map-gl/maplibre";
import type { ExpressionSpecification } from "maplibre-gl";
import { Box, Truck } from "lucide-react";
import type {
  Checkpoint,
  ForecastMetric,
  Location,
  RouteOption,
} from "../types";
import { RISK_COLORS } from "../types";
import { buildRouteFeatures, buildWeatherFeatures } from "../map-data";

type RouteMapProps = {
  mapRef: RefObject<MapRef | null>;
  isGlobeView: boolean;
  onToggleView: () => void;
  activeRoute: RouteOption | undefined;
  routes: RouteOption[];
  selectedRouteId: string;
  origin: Location | null;
  destination: Location | null;
  selectedCheckpoint: Checkpoint | null;
  onSelectCheckpoint: (checkpoint: Checkpoint) => void;
  onCloseCheckpoint: () => void;
  forecastMetric: ForecastMetric;
  isHeatmapVisible: boolean;
  sampleColor: ExpressionSpecification;
  sampleCount: number;
  routeFeatures: ReturnType<typeof buildRouteFeatures>;
  weatherFeatures: ReturnType<typeof buildWeatherFeatures>;
};

export default function RouteMap({
  mapRef,
  isGlobeView,
  onToggleView,
  activeRoute,
  routes,
  selectedRouteId,
  origin,
  destination,
  selectedCheckpoint,
  onSelectCheckpoint,
  onCloseCheckpoint,
  forecastMetric,
  isHeatmapVisible,
  sampleColor,
  sampleCount,
  routeFeatures,
  weatherFeatures,
}: RouteMapProps) {
  return (
    <div className="map">
      <Map
        ref={mapRef}
        projection={isGlobeView ? "globe" : "mercator"}
        maxPitch={60}
        initialViewState={{
          longitude: -98.5,
          latitude: 39.5,
          zoom: 3.4,
          pitch: 42,
          bearing: -12,
        }}
        mapStyle={
          import.meta.env.VITE_MAP_STYLE_URL ||
          "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json"
        }
      >
        <NavigationControl />
        <Source id="weather-corridor" type="geojson" data={weatherFeatures}>
          <Layer
            id="corridor-forecast"
            type="heatmap"
            layout={{ visibility: isHeatmapVisible ? "visible" : "none" }}
            paint={{
              "heatmap-weight": [
                "interpolate",
                ["linear"],
                ["get", "value"],
                0,
                0.35,
                forecastMetric === "wind"
                  ? 60
                  : forecastMetric === "rain"
                    ? 1
                    : 4,
                1,
              ],
              "heatmap-intensity": 1.45,
              "heatmap-radius": 24,
              "heatmap-opacity": 0.78,
              "heatmap-color": [
                "interpolate",
                ["linear"],
                ["heatmap-density"],
                0,
                "rgba(45,115,160,0)",
                0.12,
                "#74add1",
                0.3,
                "#abd9a7",
                0.55,
                "#fdae61",
                0.8,
                "#f46d43",
                1,
                "#d73027",
              ],
            }}
          />
          <Layer
            id="weather-sample-points"
            type="circle"
            layout={{ visibility: isHeatmapVisible ? "visible" : "none" }}
            paint={{
              "circle-radius": 5,
              "circle-color": sampleColor,
              "circle-stroke-color": "#ffffff",
              "circle-stroke-width": 1.5,
              "circle-opacity": 0.92,
            }}
          />
        </Source>
        <Source id="risk-segments" type="geojson" data={routeFeatures}>
          <Layer
            id="segment-casing"
            type="line"
            paint={{
              "line-color": "#fff",
              "line-width": 8,
              "line-opacity": 0.78,
            }}
          />
          <Layer
            id="risk-segment-lines"
            type="line"
            paint={{
              "line-color": [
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
              ],
              "line-width": [
                "case",
                ["==", ["get", "routeId"], selectedRouteId],
                5,
                3,
              ],
              "line-opacity": 0.94,
            }}
          />
        </Source>
        {activeRoute?.checkpoints.map((checkpoint) => (
          <Marker
            key={checkpoint.distance_miles}
            longitude={checkpoint.coordinates[1]}
            latitude={checkpoint.coordinates[0]}
            onClick={(event) => {
              event.originalEvent.stopPropagation();
              onSelectCheckpoint(checkpoint);
            }}
          >
            <button
              className="dot"
              style={{ background: RISK_COLORS[checkpoint.risk] }}
              aria-label={`Checkpoint ${checkpoint.distance_miles} miles ${checkpoint.risk}`}
            />
          </Marker>
        ))}
        {origin && (
          <Marker longitude={origin.lon} latitude={origin.lat}>
            <b className="pin">A</b>
          </Marker>
        )}
        {destination && (
          <Marker longitude={destination.lon} latitude={destination.lat}>
            <b className="pin end">B</b>
          </Marker>
        )}
        {selectedCheckpoint && (
          <Popup
            longitude={selectedCheckpoint.coordinates[1]}
            latitude={selectedCheckpoint.coordinates[0]}
            onClose={onCloseCheckpoint}
          >
            <b>
              {selectedCheckpoint.distance_miles} mi · {selectedCheckpoint.risk}
            </b>
            <p>
              ETA {new Date(selectedCheckpoint.eta).toLocaleString()}
              <br />
              Forecast{" "}
              {selectedCheckpoint.weather?.forecast_time || "Unavailable"}
              <br />
              {selectedCheckpoint.weather?.wind_mph ?? "—"} mph wind · rain{" "}
              {selectedCheckpoint.weather?.rain_in_hr ?? "—"} in/hr · snow{" "}
              {selectedCheckpoint.weather?.snow_in_hr ?? "—"} in/hr
              <br />
              Temperature {selectedCheckpoint.weather?.temperature_c ?? "—"} °C
            </p>
          </Popup>
        )}
      </Map>

      <button
        type="button"
        className="view3d-toggle"
        onClick={onToggleView}
        aria-label={
          isGlobeView ? "Switch to flat 2D map" : "Switch to 3D globe"
        }
      >
        <Box size={15} />
        {isGlobeView ? "3D GLOBE" : "2D MAP"}
        <span>{isGlobeView ? "ON" : "OFF"}</span>
      </button>
      {!routes.length && (
        <div className="empty">
          <Truck />
          <b>Ready when you are</b>
          <span>Enter your trip to compare weather-aware truck routes.</span>
        </div>
      )}
      <div className="legend">
        RISK BY ROAD SEGMENT
        <br />
        {Object.entries(RISK_COLORS).map(([risk, color]) => (
          <span key={risk}>
            <i style={{ background: color }} />
            {risk}　
          </span>
        ))}
      </div>
      <div className="weather-key">
        <b>WEATHER OVERLAY · {forecastMetric.toUpperCase()}</b>
        <div className="weather-gradient"></div>
        <div className="key-scale">
          <span>
            {forecastMetric === "wind"
              ? "0 mph"
              : forecastMetric === "rain" || forecastMetric === "snow"
                ? "0 in/hr"
                : "Low"}
          </span>
          <span>
            {forecastMetric === "wind"
              ? "60+ mph"
              : forecastMetric === "rain"
                ? "1+ in/hr"
                : forecastMetric === "snow"
                  ? "4+ in/hr"
                  : "No Travel"}
          </span>
        </div>
        <small>
          {sampleCount
            ? `${sampleCount} forecast samples · ${isHeatmapVisible ? "visible" : "hidden"}`
            : "Analyze a trip to load forecast coverage."}
        </small>
      </div>
    </div>
  );
}
