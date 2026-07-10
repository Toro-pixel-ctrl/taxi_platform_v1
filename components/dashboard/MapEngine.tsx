"use client";

import React, { useState, useEffect, useRef } from "react";
import Map, { NavigationControl, Marker, Source, Layer, MapRef } from "react-map-gl/maplibre";
import { MapPin, User, Landmark } from "lucide-react";
import { useDispatchSelection } from "./DispatchSelectionContext";
import { Job, Unit, Base } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
import { Badge } from "../ui/Badge";
import MapPlaceholder from "./MapPlaceholder";
import { cn } from "@/lib/utils";

// MapLibre CSS requirements
import "maplibre-gl/dist/maplibre-gl.css";

interface MapEngineProps {
  jobs: Job[];
  units: Unit[];
  bases?: Base[];
}

export default function MapEngine({ jobs, units, bases = [] }: MapEngineProps) {
  const mapKey = process.env.NEXT_PUBLIC_MAPTILER_KEY;

  const { selectedJobId, selectedUnitId, selectUnit } = useDispatchSelection();

  const mapRef = useRef<MapRef>(null);

  const [isDark, setIsDark] = useState(false);
  const [hoverCoords, setHoverCoords] = useState<{ lat: number; lng: number } | null>(null);

  // Monitor DOM attribute changes on <html> to update styles reactively
  useEffect(() => {
    setIsDark(document.documentElement.getAttribute("data-theme") === "dark");

    const observer = new MutationObserver(() => {
      setIsDark(document.documentElement.getAttribute("data-theme") === "dark");
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    return () => observer.disconnect();
  }, []);

  // Find selection details
  const selectedJob = jobs.find((j) => j.id === selectedJobId);
  const selectedUnit = units.find((u) => u.id === selectedUnitId);

  // Focus map viewport when selected elements change
  useEffect(() => {
    if (!mapRef.current) return;

    if (selectedJob) {
      const p = selectedJob.pickupCoords;
      const d = selectedJob.dropoffCoords;

      const minLng = Math.min(p.lng, d.lng);
      const minLat = Math.min(p.lat, d.lat);
      const maxLng = Math.max(p.lng, d.lng);
      const maxLat = Math.max(p.lat, d.lat);

      mapRef.current.fitBounds([minLng, minLat, maxLng, maxLat], {
        padding: { top: 60, bottom: 120, left: 60, right: 60 },
        duration: 1000,
        essential: true,
      });
    } else if (selectedUnit) {
      mapRef.current.easeTo({
        center: [selectedUnit.location.lng, selectedUnit.location.lat],
        zoom: 13,
        duration: 800,
      });
    }
  }, [selectedJobId, selectedUnitId, selectedJob, selectedUnit]);

  // Fallback to instructions panel if MapTiler key is missing
  if (!mapKey) {
    return <MapPlaceholder />;
  }

  const mapStyle = isDark
    ? `https://api.maptiler.com/maps/dataviz-dark/style.json?key=${mapKey}`
    : `https://api.maptiler.com/maps/dataviz/style.json?key=${mapKey}`;

  const lineColor = isDark ? "#06B6D4" : "#0E7490";

  return (
    <div className="relative w-full h-full bg-bg-base overflow-hidden border border-border flex flex-col justify-between select-none rounded-custom">
      {/* MapLibre Canvas Container */}
      <div className="flex-1 w-full h-full min-h-0 relative">
        <Map
          ref={mapRef}
          initialViewState={{
            latitude: 51.5074,
            longitude: -0.1278,
            zoom: 11,
          }}
          mapStyle={mapStyle}
          onMouseMove={(e) => {
            if (e.lngLat) {
              setHoverCoords({ lat: e.lngLat.lat, lng: e.lngLat.lng });
            }
          }}
          onMouseOut={() => setHoverCoords(null)}
        >
          {/* Zoom Controls HUD */}
          <NavigationControl position="bottom-right" showCompass={true} />

          {/* Base / Rank Markers — distinct square badge, clearly not a car */}
          {bases.map((base) => (
            <Marker key={base.id} latitude={base.location.lat} longitude={base.location.lng}>
              <div className="relative group flex flex-col items-center select-none">
                <div className="w-6 h-6 rounded-sm bg-bg-panel border-2 border-accent-active flex items-center justify-center shadow-active-glow-xs">
                  <Landmark className="w-3.5 h-3.5 text-accent-active" />
                </div>
                <div className="absolute bottom-8 bg-bg-panel border border-border text-[8px] font-mono font-bold text-text-hi px-1 py-0.5 rounded-sm opacity-0 group-hover:opacity-100 transition-opacity duration-150 whitespace-nowrap shadow-active-glow-xs z-30 pointer-events-none">
                  {base.name} · CAP {base.capacity}
                </div>
              </div>
            </Marker>
          ))}

          {/* Unit Vehicle Markers */}
          {units.map((unit) => {
            const isSelected = selectedUnitId === unit.id;
            const carImage = isDark ? "/car-white.png" : "/car-black.png";

            return (
              <Marker
                key={unit.id}
                latitude={unit.location.lat}
                longitude={unit.location.lng}
                onClick={(e) => {
                  e.originalEvent.stopPropagation();
                  selectUnit(unit.id);
                }}
              >
                <div className="relative group cursor-pointer flex items-center justify-center">
                  {/* Emergency pulsing halo */}
                  {unit.status === "emergency" && (
                    <span className="absolute w-8 h-8 rounded-full bg-accent-critical/35 animate-ping" />
                  )}

                  {/* Selected Indicator Outline Ring */}
                  {isSelected && (
                    <span className="absolute -inset-2 rounded-custom border border-dashed border-accent-active animate-[spin_20s_linear_infinite]" />
                  )}

                  {/* Rotating Car Icon Container */}
                  <div
                    style={{
                      transform: `rotate(${unit.bearing}deg)`,
                      transition: "transform 300ms cubic-bezier(0.4, 0, 0.2, 1)",
                    }}
                    className="filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.3)] select-none pointer-events-none flex items-center justify-center"
                  >
                    <img
                      src={carImage}
                      alt="vehicle"
                      style={{ height: "34px", width: "auto" }}
                      className="block shrink-0 object-contain"
                    />
                  </div>

                  {/* Status Indicator Dot (pinned to top-right of unit boundary) */}
                  <span
                    className={cn(
                      "absolute -top-1.5 -right-1.5 w-2 h-2 rounded-full border border-bg-panel shadow-sm",
                      unit.status === "available" && "bg-accent-available",
                      unit.status === "on_job" && "bg-accent-active",
                      unit.status === "emergency" && "bg-accent-critical",
                      unit.status === "offline" && "bg-text-lo/40"
                    )}
                  />

                  {/* Label tooltip */}
                  <div className="absolute bottom-10 bg-bg-panel border border-border text-[8px] font-mono font-bold text-text-hi px-1 rounded-custom opacity-0 group-hover:opacity-100 transition-opacity duration-150 whitespace-nowrap shadow-active-glow-xs z-30 pointer-events-none">
                    {unit.plate}
                  </div>
                </div>
              </Marker>
            );
          })}

          {/* Selected Job Pickup & Dropoff Routing Details */}
          {selectedJob && (
            <>
              {/* Pickup Point */}
              <Marker
                latitude={selectedJob.pickupCoords.lat}
                longitude={selectedJob.pickupCoords.lng}
              >
                <div className="flex flex-col items-center select-none pointer-events-none">
                  <div className="bg-accent-available text-bg-panel border border-accent-available font-mono font-bold text-[8px] px-1 rounded-sm shadow-md mb-0.5">
                    PICKUP
                  </div>
                  <div className="w-2.5 h-2.5 rounded-full bg-accent-available border border-bg-panel" />
                </div>
              </Marker>

              {/* Dropoff Point */}
              <Marker
                latitude={selectedJob.dropoffCoords.lat}
                longitude={selectedJob.dropoffCoords.lng}
              >
                <div className="flex flex-col items-center select-none pointer-events-none">
                  <div className="bg-accent-critical text-bg-panel border border-accent-critical font-mono font-bold text-[8px] px-1 rounded-sm shadow-md mb-0.5">
                    DROP
                  </div>
                  <div className="w-2.5 h-2.5 rounded-full bg-accent-critical border border-bg-panel" />
                </div>
              </Marker>

              {/* GeoJSON Line connector */}
              <Source
                id="routing-connector"
                type="geojson"
                data={{
                  type: "Feature",
                  geometry: {
                    type: "LineString",
                    coordinates: [
                      [selectedJob.pickupCoords.lng, selectedJob.pickupCoords.lat],
                      [selectedJob.dropoffCoords.lng, selectedJob.dropoffCoords.lat],
                    ],
                  },
                  properties: {},
                }}
              >
                <Layer
                  id="line-layer"
                  type="line"
                  paint={{
                    "line-color": lineColor,
                    "line-width": 3,
                    "line-opacity": 0.75,
                    "line-dasharray": [2, 2],
                  }}
                />
              </Source>
            </>
          )}
        </Map>

        {/* Hover Coordinates Overlay */}
        {hoverCoords && (
          <div className="absolute top-2 right-2 bg-bg-panel/90 border border-border px-2 py-0.5 rounded-sm font-mono text-[8px] text-text-lo z-10">
            LAT: {hoverCoords.lat.toFixed(5)}° N | LNG: {hoverCoords.lng.toFixed(5)}° W
          </div>
        )}
      </div>

      {/* Dynamic Selected Detail Strip at the Bottom */}
      <div className="p-2 bg-bg-base/30 border-t border-border shrink-0 z-10 w-full rounded-b-custom">
        {selectedJob ? (
          <div className="border border-accent-active/30 bg-bg-panel/95 rounded-sm p-3 flex flex-col gap-2 shadow-active-glow-xs relative">
            <div className="flex items-center justify-between border-b border-border/40 pb-1.5">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-accent-active">{selectedJob.id}</span>
                <span className="text-[10px] text-text-lo/40">•</span>
                <span className="text-[9px] font-mono text-text-lo font-bold tracking-wider">
                  ACTIVE ROUTE DETAIL
                </span>
              </div>
              <Badge status={selectedJob.status} />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="flex flex-col gap-0.5 text-[10px] min-w-0">
                <span className="text-text-lo/50 font-mono text-[8px]">ROUTING PATH</span>
                <div className="flex items-center gap-1 font-medium truncate text-text-hi">
                  <MapPin className="w-3 h-3 text-accent-active shrink-0" />
                  <span className="truncate" title={selectedJob.pickup}>
                    {selectedJob.pickup}
                  </span>
                </div>
                <div className="flex items-center gap-1 font-medium truncate text-text-lo">
                  <MapPin className="w-3 h-3 text-border shrink-0" />
                  <span className="truncate" title={selectedJob.dropoff}>
                    {selectedJob.dropoff}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-0.5 text-[10px] min-w-0">
                <span className="text-text-lo/50 font-mono text-[8px]">PASSENGER / PRICE</span>
                <div className="flex items-center gap-1.5 truncate text-text-hi">
                  <User className="w-3 h-3 text-text-lo" />
                  <span className="truncate font-semibold">{selectedJob.passengerName}</span>
                </div>
                <div className="flex items-center gap-1.5 text-text-lo font-mono">
                  <span className="text-accent-available font-bold">
                    {formatCurrency(selectedJob.price)}
                  </span>
                  <span className="text-[8px] text-text-lo/40">FARE</span>
                </div>
              </div>

              <div className="flex flex-col gap-0.5 text-[10px] min-w-0">
                <span className="text-text-lo/50 font-mono text-[8px]">DISPATCHED UNIT</span>
                {selectedUnit ? (
                  <>
                    <div className="flex items-center gap-1.5 truncate text-text-hi font-mono">
                      <span className="font-bold text-accent-active">{selectedUnit.plate}</span>
                      <span className="text-text-lo/40">•</span>
                      <span className="text-[9px] text-text-lo">{selectedUnit.name}</span>
                    </div>
                    <span className="text-[8px] uppercase tracking-wider text-text-lo/50 font-mono">
                      {selectedUnit.type}
                    </span>
                  </>
                ) : (
                  <div className="text-text-lo/30 font-mono italic">UNASSIGNED TICKET</div>
                )}
              </div>
            </div>
          </div>
        ) : selectedUnit ? (
          <div className="border border-accent-active/20 bg-bg-panel/95 rounded-sm p-3 flex flex-col gap-1.5 shadow-active-glow-xs">
            <div className="flex items-center justify-between border-b border-border/40 pb-1">
              <div className="flex items-center gap-2 font-mono text-[10px]">
                <span className="font-bold text-accent-active">{selectedUnit.plate}</span>
                <span className="text-text-lo/30">|</span>
                <span className="text-[9px] text-text-lo uppercase tracking-wider font-bold">
                  UNIT PROFILE
                </span>
              </div>
              <Badge status={selectedUnit.status} />
            </div>
            <div className="grid grid-cols-3 gap-4 text-[10px]">
              <div>
                <span className="text-text-lo/45 block text-[8px] font-mono">DRIVER</span>
                <span className="text-text-hi font-medium">{selectedUnit.name}</span>
              </div>
              <div>
                <span className="text-text-lo/45 block text-[8px] font-mono">VEHICLE CLASS</span>
                <span className="text-text-hi truncate">{selectedUnit.type}</span>
              </div>
              <div>
                <span className="text-text-lo/45 block text-[8px] font-mono">GPS STATUS</span>
                <span className="text-accent-available font-mono">CONNECTED</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="border border-border bg-bg-panel/90 rounded-sm p-2 text-center font-mono text-[9px] text-text-lo/40">
            NO ACTIVE FOCUS // SELECT BOOKING OR FLEET UNIT TO COMMENCE MONITORING
          </div>
        )}
      </div>
    </div>
  );
}
