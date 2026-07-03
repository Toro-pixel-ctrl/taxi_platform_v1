"use client";

import React, { useState, useEffect } from "react";
import { Search, Navigation, AlertTriangle } from "lucide-react";
import { Unit, Job, UnitStatus } from "@/lib/types";
import { Badge } from "../ui/Badge";
import { useDispatchSelection } from "./DispatchSelectionContext";
import { cn } from "@/lib/utils";

interface FleetStatusProps {
  units: Unit[];
  jobs: Job[];
}

export default function FleetStatus({ units, jobs }: FleetStatusProps) {
  const {
    selectedUnitId,
    activePanel,
    fleetFilter,
    fleetSearch,
    selectUnit,
    setActivePanel,
    setFleetFilter,
    setFleetSearch,
  } = useDispatchSelection();

  const [loading, setLoading] = useState(true);

  // Simulate initial loading delay for demo skeletons
  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 800);
    return () => clearTimeout(timer);
  }, []);

  // Format time-in-status concisely
  const formatTimeInStatus = (isoString: string) => {
    try {
      const diffMs = new Date().getTime() - new Date(isoString).getTime();
      const diffMins = Math.floor(diffMs / (1000 * 60));
      if (diffMins < 1) return "<1m";
      if (diffMins < 60) return `${diffMins}m`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `${diffHours}h`;
      return `${Math.floor(diffHours / 24)}d`;
    } catch {
      return "--";
    }
  };

  // Sort units helper: emergency first, available, on_job, offline
  const getStatusPriority = (status: UnitStatus) => {
    switch (status) {
      case "emergency":
        return 0;
      case "available":
        return 1;
      case "on_job":
        return 2;
      case "offline":
        return 3;
      default:
        return 4;
    }
  };

  const filteredUnits = units
    .filter((unit) => {
      // Tab filter
      const matchesFilter = fleetFilter === "all" || unit.status === fleetFilter;

      // Search filter
      const matchesSearch =
        unit.name.toLowerCase().includes(fleetSearch.toLowerCase()) ||
        unit.plate.toLowerCase().includes(fleetSearch.toLowerCase()) ||
        unit.id.toLowerCase().includes(fleetSearch.toLowerCase()) ||
        unit.type.toLowerCase().includes(fleetSearch.toLowerCase());

      return matchesFilter && matchesSearch;
    })
    .sort((a, b) => getStatusPriority(a.status) - getStatusPriority(b.status));

  // Count summaries
  const totalUnits = units.length;
  const emergencyCount = units.filter((u) => u.status === "emergency").length;
  const availableCount = units.filter((u) => u.status === "available").length;
  const busyCount = units.filter((u) => u.status === "on_job").length;
  const offlineCount = units.filter((u) => u.status === "offline").length;

  const handlePanelClick = () => {
    if (activePanel !== "fleet") {
      setActivePanel("fleet");
    }
  };

  return (
    <div
      onClick={handlePanelClick}
      className={cn(
        "w-full h-full bg-bg-panel border flex flex-col overflow-hidden transition-all duration-200 select-none",
        activePanel === "fleet"
          ? "border-accent-active/50 shadow-active-glow-xs"
          : "border-border"
      )}
    >
      {/* Header */}
      <div className="p-3 border-b border-border flex flex-col gap-2 bg-bg-panel shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Navigation className="w-3.5 h-3.5 text-accent-active" />
            <h2 className="text-xs font-sans font-bold uppercase tracking-wider text-text-hi">
              Fleet Status
            </h2>
          </div>
          <div className="flex items-center gap-1.5">
            {activePanel === "fleet" && (
              <span className="text-[8px] font-mono border border-accent-active/30 text-accent-active px-1 rounded-custom">
                KBD FOCUS
              </span>
            )}
            <span className="text-[9px] font-mono text-text-lo">
              {emergencyCount > 0 && <span className="text-accent-critical mr-1">{emergencyCount}E</span>}
              <span className="text-accent-available font-semibold">{availableCount}A</span>
              <span className="text-border mx-0.5">/</span>
              <span className="text-accent-active font-semibold">{busyCount}B</span>
              <span className="text-border mx-0.5">/</span>
              <span className="text-text-lo/50">{offlineCount}O</span>
            </span>
          </div>
        </div>

        {/* Search */}
        <div className="flex items-center gap-2 bg-bg-base border border-border px-2 py-1 rounded-custom">
          <Search className="w-3.5 h-3.5 text-text-lo" />
          <input
            type="text"
            value={fleetSearch}
            onChange={(e) => setFleetSearch(e.target.value)}
            placeholder="Search fleet..."
            className="bg-transparent border-none text-[10px] text-text-hi placeholder-text-lo/40 focus:outline-none w-full font-sans"
          />
        </div>

        {/* Filters */}
        <div className="grid grid-cols-4 gap-1 border-t border-border/40 pt-1.5">
          {(["all", "available", "on_job", "offline"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFleetFilter(tab)}
              className={cn(
                "py-1 text-[8px] font-mono font-semibold tracking-wider uppercase border border-border rounded-custom transition-all cursor-pointer",
                fleetFilter === tab
                  ? "bg-bg-elevated text-accent-active border-accent-active/40"
                  : "text-text-lo hover:text-text-hi hover:bg-bg-elevated/30"
              )}
            >
              {tab === "on_job" ? "BUSY" : tab}
            </button>
          ))}
        </div>
      </div>

      {/* Units List */}
      <div className="flex-1 overflow-y-auto min-h-0 bg-bg-base/20">
        {loading ? (
          <FleetSkeleton />
        ) : filteredUnits.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center p-4 text-center">
            <AlertTriangle className="w-5 h-5 text-text-lo/40 mb-1" />
            <p className="text-[10px] font-mono text-text-lo">NO UNITS MATCH FILTER</p>
          </div>
        ) : (
          <div className="divide-y divide-border/20">
            {filteredUnits.map((unit) => {
              const isSelected = selectedUnitId === unit.id;
              // Pulse status dot for active and emergency units
              const isPulse = unit.status === "emergency" || unit.status === "on_job";

              // Find active job reference for this unit
              const assignedJob = jobs.find(
                (j) =>
                  j.unitId === unit.id &&
                  (j.status === "incoming" || j.status === "assigned" || j.status === "in_progress")
              );

              return (
                <div
                  key={unit.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    selectUnit(unit.id);
                    setActivePanel("fleet");
                  }}
                  className={cn(
                    "flex items-center justify-between px-3 h-8 transition-colors cursor-pointer",
                    isSelected ? "bg-bg-elevated border-l-2 border-accent-active" : "hover:bg-bg-elevated/30 border-l-2 border-transparent"
                  )}
                >
                  {/* Left: Status Dot, Plate & Name */}
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    {/* Status Dot */}
                    <span className="relative flex h-2 w-2 shrink-0">
                      {isPulse && (
                        <span
                          className={cn(
                            "absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping",
                            unit.status === "emergency" && "bg-accent-critical",
                            unit.status === "on_job" && "bg-accent-active"
                          )}
                        />
                      )}
                      <span
                        className={cn(
                          "relative inline-flex rounded-full h-2 w-2",
                          unit.status === "available" && "bg-accent-available",
                          unit.status === "on_job" && "bg-accent-active",
                          unit.status === "offline" && "bg-border",
                          unit.status === "emergency" && "bg-accent-critical"
                        )}
                      />
                    </span>

                    {/* ID & Plate */}
                    <span className="font-mono text-[10px] font-bold text-text-hi shrink-0 w-16">
                      {unit.plate}
                    </span>

                    {/* Driver Name */}
                    <span className="text-[10px] font-sans text-text-lo truncate flex-1 leading-none">
                      {unit.name}
                    </span>
                  </div>

                  {/* Right: Job Ref / Time-in-status / Badge */}
                  <div className="flex items-center gap-2 shrink-0 ml-2">
                    {/* Job Reference */}
                    {assignedJob ? (
                      <span className="font-mono text-[9px] text-accent-active font-semibold shrink-0">
                        {assignedJob.id}
                      </span>
                    ) : (
                      <span className="font-mono text-[9px] text-text-lo/25 shrink-0 select-none">
                        --
                      </span>
                    )}

                    {/* Time in Status */}
                    <span className="font-mono text-[9px] text-text-lo/50 shrink-0 w-8 text-right">
                      {formatTimeInStatus(unit.lastUpdated)}
                    </span>

                    {/* Compact Badge */}
                    <Badge status={unit.status} className="w-[72px] text-center justify-center shrink-0" />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// Fleet list loading skeleton
function FleetSkeleton() {
  return (
    <div className="divide-y divide-border/10 animate-pulse">
      {Array.from({ length: 15 }).map((_, i) => (
        <div key={i} className="flex items-center justify-between px-3 h-8 bg-bg-base/10">
          <div className="flex items-center gap-2 flex-1">
            <div className="h-2 w-2 rounded-full bg-bg-elevated" />
            <div className="h-3 w-14 bg-bg-elevated rounded-custom" />
            <div className="h-2.5 w-24 bg-bg-elevated rounded-custom opacity-70" />
          </div>
          <div className="flex items-center gap-2.5">
            <div className="h-3 w-10 bg-bg-elevated rounded-custom" />
            <div className="h-3 w-6 bg-bg-elevated rounded-custom" />
            <div className="h-4 w-16 bg-bg-elevated rounded-custom" />
          </div>
        </div>
      ))}
    </div>
  );
}
