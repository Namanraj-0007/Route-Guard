import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
} from "lucide-react";
import type {
  Checkpoint,
  ForecastMetric,
  ForecastSample,
  RouteOption,
} from "../types";
import { RISK_COLORS } from "../types";

type ForecastPanelProps = {
  activeRoute: RouteOption | undefined;
  currentFrame: ForecastSample[];
  forecastMetric: ForecastMetric;
  forecastHour: number;
  forecastTimestamp: string | null;
  isForecastPlaying: boolean;
  isHeatmapVisible: boolean;
  averageWind: string;
  peakRain: string;
  peakSnow: string;
  metricSummary: string;
  onMetricChange: (metric: ForecastMetric) => void;
  onHourChange: (hour: number) => void;
  onTogglePlayback: () => void;
  onToggleHeatmap: () => void;
};

export default function ForecastPanel({
  activeRoute,
  currentFrame,
  forecastMetric,
  forecastHour,
  forecastTimestamp,
  isForecastPlaying,
  isHeatmapVisible,
  averageWind,
  peakRain,
  peakSnow,
  metricSummary,
  onMetricChange,
  onHourChange,
  onTogglePlayback,
  onToggleHeatmap,
}: ForecastPanelProps) {
  return (
    <div className="forecast">
      <small className="eyebrow">CORRIDOR FORECAST</small>
      <h3>
        Weather along your route
        <b>
          {forecastTimestamp
            ? new Date(forecastTimestamp).toLocaleString()
            : "No forecast loaded"}
        </b>
      </h3>

      <div className="slide">
        <select
          aria-label="Forecast metric"
          value={forecastMetric}
          onChange={(event) =>
            onMetricChange(event.target.value as ForecastMetric)
          }
        >
          <option value="risk">Overall risk</option>
          <option value="wind">Wind (mph)</option>
          <option value="rain">Rain (in/hr)</option>
          <option value="snow">Snow (in/hr)</option>
        </select>
        <button
          aria-label="Previous hour"
          onClick={() => onHourChange(Math.max(0, forecastHour - 1))}
        >
          <ChevronLeft />
        </button>
        <button aria-label="Reset forecast" onClick={() => onHourChange(0)}>
          <RotateCcw />
        </button>
        <button aria-label="Play forecast" onClick={onTogglePlayback}>
          {isForecastPlaying ? <Pause /> : <Play />}
        </button>
        <button
          aria-label="Next hour"
          onClick={() => onHourChange(Math.min(48, forecastHour + 1))}
        >
          <ChevronRight />
        </button>
        <button onClick={onToggleHeatmap}>
          {isHeatmapVisible ? "Hide heatmap" : "Show heatmap"}
        </button>
        <input
          aria-label="Forecast hour"
          type="range"
          min="0"
          max="48"
          step="1"
          value={forecastHour}
          onChange={(event) => onHourChange(Number(event.target.value))}
        />
        <span>+{forecastHour}h / 48h</span>
      </div>

      <div className="weather-report">
        <div className="selected-weather">
          <small>SELECTED LAYER: {forecastMetric.toUpperCase()}</small>
          <b>{metricSummary}</b>
        </div>
        <div>
          <small>AREA SAMPLES</small>
          <b>{currentFrame.length} geographic points</b>
        </div>
        <div>
          <small>AVG WIND</small>
          <b>{averageWind} mph</b>
        </div>
        <div>
          <small>PEAK RAIN</small>
          <b>{peakRain} in/hr</b>
        </div>
        <div>
          <small>PEAK SNOW</small>
          <b>{peakSnow} in/hr</b>
        </div>
        <div>
          <small>UNKNOWN SAMPLES</small>
          <b>
            {currentFrame.filter((sample) => sample.risk === "UNKNOWN").length}
          </b>
        </div>
      </div>

      <p className="forecast-note">
        Selected-hour corridor forecast. ETA checkpoint risk below remains
        independent from this timeline.
      </p>

      {activeRoute && (
        <CheckpointTable
          checkpoints={activeRoute.checkpoints}
          label={activeRoute.label}
        />
      )}
    </div>
  );
}

function CheckpointTable({
  checkpoints,
  label,
}: {
  checkpoints: Checkpoint[];
  label: string;
}) {
  return (
    <div className="checkpoint-report">
      <b>CHECKPOINT WEATHER · {label}</b>
      <div className="checkpoint-scroll">
        {checkpoints.map((checkpoint) => (
          <div key={checkpoint.distance_miles}>
            <span>{checkpoint.distance_miles.toFixed(1)} mi</span>
            <span>{new Date(checkpoint.eta).toLocaleString()}</span>
            <span>{checkpoint.weather?.wind_mph ?? "—"} mph wind</span>
            <span>{checkpoint.weather?.rain_in_hr ?? "—"} in/hr rain</span>
            <span>{checkpoint.weather?.snow_in_hr ?? "—"} in/hr snow</span>
            <strong style={{ color: RISK_COLORS[checkpoint.risk] }}>
              {checkpoint.risk}
            </strong>
          </div>
        ))}
      </div>
    </div>
  );
}
