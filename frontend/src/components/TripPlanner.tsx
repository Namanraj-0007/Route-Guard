import {
  ArrowUpRight,
  ChevronDown,
  LocateFixed,
  MapPin,
  ShieldCheck,
  Weight,
} from "lucide-react";
import type { Location, LocationField } from "../types";

const CHECKPOINT_INTERVALS = [10, 25, 50] as const;

type TripPlannerProps = {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  originQuery: string;
  destinationQuery: string;
  onQueryChange: (query: string, field: LocationField) => void;
  suggestions: Location[];
  activeSearchField: LocationField;
  searchError: string;
  onChooseLocation: (location: Location, field: LocationField) => void;
  departureDate: string;
  departureTime: string;
  onDepartureDateChange: (value: string) => void;
  onDepartureTimeChange: (value: string) => void;
  cargoWeight: string;
  onCargoWeightChange: (value: string) => void;
  checkpointIntervalMiles: number;
  onCheckpointIntervalChange: (miles: number) => void;
  isAnalyzing: boolean;
  canAnalyze: boolean;
  analysisError: string;
  onAnalyze: () => void;
};

export default function TripPlanner({
  collapsed,
  onToggleCollapsed,
  originQuery,
  destinationQuery,
  onQueryChange,
  suggestions,
  activeSearchField,
  searchError,
  onChooseLocation,
  departureDate,
  departureTime,
  onDepartureDateChange,
  onDepartureTimeChange,
  cargoWeight,
  onCargoWeightChange,
  checkpointIntervalMiles,
  onCheckpointIntervalChange,
  isAnalyzing,
  canAnalyze,
  analysisError,
  onAnalyze,
}: TripPlannerProps) {
  function renderSuggestions(field: LocationField) {
    if (activeSearchField !== field) return null;

    return suggestions.map((location) => (
      <button
        type="button"
        role="option"
        aria-selected="false"
        className="suggest"
        key={`${location.lat}-${location.lon}`}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => onChooseLocation(location, field)}
      >
        {location.label}
      </button>
    ));
  }

  return (
    <aside className={`planner ${collapsed ? "planner-collapsed" : ""}`}>
      <small className="eyebrow">TRIP PLANNING</small>
      <h1>
        Plan a safer
        <br />
        journey.
      </h1>
      <p>Weather aware routing for your next haul.</p>
      <button
        type="button"
        className="planner-collapse"
        aria-expanded={!collapsed}
        onClick={onToggleCollapsed}
      >
        {collapsed ? "Edit trip details" : "Hide trip details"}
        <ChevronDown size={15} />
      </button>

      <label htmlFor="origin">ORIGIN</label>
      <div className="input">
        <MapPin aria-hidden="true" />
        <input
          id="origin"
          value={originQuery}
          placeholder="City or address"
          autoComplete="off"
          onChange={(event) => onQueryChange(event.target.value, "origin")}
          onKeyDown={(event) => {
            if (event.key === "Enter" && suggestions[0]) {
              event.preventDefault();
              onChooseLocation(suggestions[0], "origin");
            }
          }}
        />
      </div>
      {renderSuggestions("origin")}

      <label htmlFor="destination">DESTINATION</label>
      <div className="input">
        <LocateFixed aria-hidden="true" />
        <input
          id="destination"
          value={destinationQuery}
          placeholder="City or address"
          autoComplete="off"
          onChange={(event) => onQueryChange(event.target.value, "destination")}
          onKeyDown={(event) => {
            if (event.key === "Enter" && suggestions[0]) {
              event.preventDefault();
              onChooseLocation(suggestions[0], "destination");
            }
          }}
        />
      </div>
      {renderSuggestions("destination")}
      {searchError && (
        <div className="search-error" role="status">
          {searchError}
        </div>
      )}

      <div className="row">
        <div>
          <label htmlFor="departure-date">DEPARTURE DATE</label>
          <input
            id="departure-date"
            type="date"
            value={departureDate}
            onChange={(event) => onDepartureDateChange(event.target.value)}
          />
        </div>
        <div>
          <label htmlFor="departure-time">TIME</label>
          <input
            id="departure-time"
            type="time"
            value={departureTime}
            onChange={(event) => onDepartureTimeChange(event.target.value)}
          />
        </div>
      </div>

      <label htmlFor="cargo-weight">CARGO WEIGHT (LBS)</label>
      <div className="input">
        <Weight aria-hidden="true" />
        <input
          id="cargo-weight"
          type="number"
          min="1"
          max="200000"
          value={cargoWeight}
          onChange={(event) => onCargoWeightChange(event.target.value)}
        />
      </div>

      <span className="field-label">WEATHER CHECKPOINTS</span>
      <div
        className="segments"
        role="group"
        aria-label="Weather checkpoint spacing"
      >
        {CHECKPOINT_INTERVALS.map((interval) => (
          <button
            type="button"
            className={checkpointIntervalMiles === interval ? "on" : ""}
            key={interval}
            aria-pressed={checkpointIntervalMiles === interval}
            onClick={() => onCheckpointIntervalChange(interval)}
          >
            {interval} mi
          </button>
        ))}
      </div>

      <button
        className="go"
        onClick={onAnalyze}
        disabled={isAnalyzing || !canAnalyze}
      >
        {isAnalyzing ? (
          "Checking truck routes and the 49-hour corridor forecast…"
        ) : (
          <>
            Analyze routes <ArrowUpRight />
          </>
        )}
      </button>
      {analysisError && (
        <div className="err" role="alert">
          {analysisError}
        </div>
      )}
      <p className="foot">
        <ShieldCheck aria-hidden="true" /> Forecasts matched to checkpoint ETA
      </p>
    </aside>
  );
}
