import type { ForecastMetric, ForecastSample } from "./types";

type Measurement = "wind_mph" | "rain_in_hr" | "snow_in_hr";

export function getAverage(samples: ForecastSample[], key: Measurement) {
  const values = samples
    .map((sample) => sample[key])
    .filter(
      (value): value is number => value !== null && Number.isFinite(value),
    );

  return values.length
    ? (values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(2)
    : "—";
}

export function getPeak(samples: ForecastSample[], key: Measurement) {
  const values = samples
    .map((sample) => sample[key])
    .filter(
      (value): value is number => value !== null && Number.isFinite(value),
    );

  return values.length ? Math.max(...values).toFixed(2) : "—";
}

export function getMetricSummary(
  samples: ForecastSample[],
  metric: ForecastMetric,
) {
  if (metric === "risk") {
    const counts = samples.reduce(
      (summary, sample) => {
        if (sample.risk === "NO_TRAVEL") summary.noTravel += 1;
        if (sample.risk === "SEVERE") summary.severe += 1;
        if (sample.risk === "HIGH") summary.high += 1;
        return summary;
      },
      { noTravel: 0, severe: 0, high: 0 },
    );

    return `${counts.noTravel} No Travel / ${counts.severe} Severe / ${counts.high} High`;
  }

  const keyByMetric: Record<Exclude<ForecastMetric, "risk">, Measurement> = {
    wind: "wind_mph",
    rain: "rain_in_hr",
    snow: "snow_in_hr",
  };
  const key = keyByMetric[metric];
  const unit = metric === "wind" ? "mph" : "in/hr";

  return `${getAverage(samples, key)} avg / ${getPeak(samples, key)} peak ${unit}`;
}
