"use client";

import React, { useState } from "react";
import MapEngine from "@/components/dashboard/MapEngine";
import { useSimulation } from "@/components/dashboard/SimulationContext";
import { useData } from "@/components/dashboard/DataProvider";
import { useDispatchSelection } from "@/components/dashboard/DispatchSelectionContext";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight, Search, Navigation } from "lucide-react";

export default function FleetPage() {
  const { units, jobs, bases } = useData();
  const { selectedUnitId, selectUnit } = useDispatchSelection();

  const [isOpen, setIsOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Filter list of units by query
  const filteredUnits = units.filter(
    (u) =>
      u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.plate.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.type.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <main className="relative w-full h-full min-h-0 bg-bg-base p-2">
      {/* Fullscreen Map Canvas */}
      <MapEngine jobs={jobs} units={units} bases={bases} />

      {/* Collapsible Unit Overlay Panel */}
      <div
        className={cn(
          "absolute top-4 left-4 bottom-4 w-76 bg-bg-panel/95 backdrop-blur-md border border-border rounded-custom shadow-active-glow-sm z-10 flex flex-col overflow-hidden transition-all duration-300 ease-in-out",
          !isOpen && "-translate-x-80 pointer-events-none"
        )}
      >
        {/* Panel Header */}
        <div className="p-3 border-b border-border/80 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold text-text-hi">
            <Navigation className="w-3.5 h-3.5 text-accent-active" />
            <span>ACTIVE FLEET OVERLAY</span>
          </div>
          <span className="text-[9px] font-mono text-text-lo/65">
            {filteredUnits.length} / {units.length} ONLINE
          </span>
        </div>

        {/* Search Input Box */}
        <div className="p-2 shrink-0 border-b border-border/40 bg-bg-base/30">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-lo/50" />
            <input
              type="text"
              placeholder="Search plate, driver, class..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-8 pl-8 pr-3 text-xs bg-bg-panel border border-border rounded-sm focus:outline-none focus:border-accent-active text-text-hi placeholder:text-text-lo/40 font-sans"
            />
          </div>
        </div>

        {/* Scrollable Unit List */}
        <div className="flex-1 overflow-y-auto p-2 flex flex-col gap-1.5 scrollbar-thin">
          {filteredUnits.length === 0 ? (
            <div className="text-center font-mono text-[9px] text-text-lo/40 py-8 italic">
              NO MATCHING VEHICLES FOUND
            </div>
          ) : (
            filteredUnits.map((unit) => {
              const isSelected = selectedUnitId === unit.id;
              const unitActiveJob = jobs.find(
                (j) =>
                  j.unitId === unit.id &&
                  (j.status === "assigned" || j.status === "in_progress")
              );

              return (
                <div
                  key={unit.id}
                  onClick={() => selectUnit(unit.id)}
                  className={cn(
                    "p-2.5 rounded-sm border transition-all duration-150 cursor-pointer text-left select-none relative",
                    isSelected
                      ? "bg-bg-elevated border-accent-active/50 shadow-active-glow-xs"
                      : "bg-bg-panel border-border/60 hover:border-border hover:bg-bg-base/30"
                  )}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-mono text-xs font-bold text-text-hi">
                      {unit.plate}
                    </span>
                    <Badge status={unit.status} />
                  </div>

                  <div className="text-[10px] text-text-lo leading-tight font-medium">
                    {unit.name}
                  </div>

                  <div className="flex items-center justify-between text-[9px] text-text-lo/50 mt-1 font-mono">
                    <span>{unit.type}</span>
                    {unitActiveJob && (
                      <span className="text-accent-active font-bold">
                        → {unitActiveJob.id}
                      </span>
                    )}
                  </div>

                  {/* Left highlight strip if selected */}
                  {isSelected && (
                    <div className="absolute left-0 top-1.5 bottom-1.5 w-[3px] bg-accent-active rounded-r-sm" />
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Floating Toggle Toggle Button */}
      <button
        onClick={() => setIsOpen((prev) => !prev)}
        className={cn(
          "absolute top-1/2 -translate-y-1/2 w-6 h-12 bg-bg-panel border border-border hover:bg-bg-elevated text-text-hi shadow-md flex items-center justify-center cursor-pointer transition-all duration-300 z-10",
          isOpen ? "left-80 rounded-r-custom border-l-0" : "left-4 rounded-custom"
        )}
        title={isOpen ? "Collapse Overlay Panel" : "Expand Overlay Panel"}
      >
        {isOpen ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
      </button>
    </main>
  );
}
