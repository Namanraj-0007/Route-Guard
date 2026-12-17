import { Activity, ChevronDown } from "lucide-react";
import type { RouteOption } from "../types";

type RouteComparisonProps = {
  routes: RouteOption[];
  activeRoute: RouteOption | undefined;
  recommendedRouteId: string;
  selectedRouteId: string;
  onSelectRoute: (routeId: string) => void;
};

export default function RouteComparison({
  routes,
  activeRoute,
  recommendedRouteId,
  selectedRouteId,
  onSelectRoute,
}: RouteComparisonProps) {
  return (
    <>
      <div className="listhead">
        <div>
          <small className="eyebrow">ROUTE COMPARISON</small>
          <b>
            {routes.length
              ? `${routes.length} options analyzed`
              : "Routes will appear here"}
          </b>
        </div>
        {activeRoute && (
          <span>
            <Activity /> {activeRoute.distance_miles.toFixed(1)} mi ·{" "}
            {Math.round(activeRoute.duration_seconds / 3600)}h
          </span>
        )}
      </div>

      <div className="cards">
        {routes.map((route) => {
          const isRecommended = route.id === recommendedRouteId;

          return (
            <button
              className={`card ${route.id === selectedRouteId ? "chosen" : ""}`}
              key={route.id}
              onClick={() => onSelectRoute(route.id)}
            >
              <div>
                <i style={{ background: isRecommended ? "#fff" : "#777" }} />
                <b>{isRecommended ? "Recommended" : route.label}</b>
                {route.no_travel && <em>NO TRAVEL</em>}
                {route.unknown_weather && <em>INCOMPLETE FORECAST</em>}
                <ChevronDown />
              </div>
              <p>
                <b>{route.distance_miles.toFixed(1)} mi</b>　
                {Math.round(route.duration_seconds / 3600)}h{" "}
                {Math.round((route.duration_seconds % 3600) / 60)}m　 ETA{" "}
                {new Date(route.arrival).toLocaleTimeString()}
              </p>
              <small>
                {route.severe_miles} severe mi · {route.high_miles} high mi ·{" "}
                risk {route.average_risk.toFixed(2)}
              </small>
            </button>
          );
        })}
      </div>
    </>
  );
}
