"use client";

import React, { useState } from "react";
import { useSimulation } from "@/components/dashboard/SimulationContext";
import { useData } from "@/components/dashboard/DataProvider";
import { Badge } from "@/components/ui/Badge";
import { UnitStatus } from "@/lib/types";
import { Search, AlertOctagon, UserPlus } from "lucide-react";
import { cn } from "@/lib/utils";
import AddUnitModal from "@/components/dashboard/AddUnitModal";
import { Button } from "@/components/ui/Button";

export default function RegistryPage() {
  const { units } = useData();
  const { updateUnitStatus, triggerEmergencyAlarm } = useSimulation();

  const [searchQuery, setSearchQuery] = useState("");
  const [addOpen, setAddOpen] = useState(false);

  const filteredUnits = units.filter(
    (u) =>
      u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.plate.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.type.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <main className="flex-1 p-3 bg-bg-base overflow-hidden flex flex-col h-full min-h-0 select-none">
      {/* Control Actions Header */}
      <div className="bg-bg-panel border border-border p-3 flex flex-col md:flex-row md:items-center justify-between gap-3 shrink-0 rounded-custom mb-2">
        {/* Search input bar */}
        <div className="relative w-72">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-lo/50" />
          <input
            type="text"
            placeholder="Search plates, drivers, vehicles..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-8 pl-8 pr-3 text-xs bg-bg-base border border-border rounded-sm focus:outline-none focus:border-accent-active text-text-hi placeholder:text-text-lo/40"
          />
        </div>

        <div className="flex items-center gap-4">
          <div className="text-[10px] font-mono text-text-lo">
            OPERATIONAL ROSTER CAPACITY: <span className="font-bold text-accent-active">{units.length} ACTIVE DRIVERS</span>
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setAddOpen(true)}
            className="gap-1.5 shrink-0"
          >
            <UserPlus className="w-3.5 h-3.5" />
            ADD UNIT
          </Button>
        </div>
      </div>

      {/* Roster Database Table */}
      <div className="flex-1 bg-bg-panel border border-border rounded-custom overflow-hidden flex flex-col min-h-0">
        <div className="flex-1 overflow-auto scrollbar-thin">
          <table className="w-full border-collapse text-left text-xs font-sans">
            <thead className="bg-bg-elevated/45 border-b border-border sticky top-0 font-mono text-[9px] text-text-lo tracking-wider uppercase select-none z-10">
              <tr>
                <th className="p-3 w-28">UNIT ID</th>
                <th className="p-3 w-32">VEHICLE PLATE</th>
                <th className="p-3">DRIVER NAME</th>
                <th className="p-3">VEHICLE CLASS</th>
                <th className="p-3 w-24 text-right">HEADING</th>
                <th className="p-3 w-40">GPS TIMELOG</th>
                <th className="p-3 w-48">STATUS / OVERRIDE</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40 text-text-hi">
              {filteredUnits.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center font-mono text-[10px] text-text-lo/40 italic">
                    NO REGISTERED UNITS MATCHING SEARCH PARAMETER FOUND
                  </td>
                </tr>
              ) : (
                filteredUnits.map((unit) => {
                  const formattedTime = new Date(unit.lastUpdated).toLocaleTimeString("en-GB", {
                    hour12: false,
                  });

                  return (
                    <tr
                      key={unit.id}
                      className={cn(
                        "hover:bg-bg-elevated/20 transition-colors group",
                        unit.status === "emergency" && "bg-accent-critical/5 text-accent-critical"
                      )}
                    >
                      <td className="p-3 font-mono font-bold text-accent-active">
                        {unit.id}
                      </td>
                      <td className="p-3 font-mono font-bold text-text-hi">
                        {unit.plate}
                      </td>
                      <td className="p-3 font-medium">
                        {unit.name}
                      </td>
                      <td className="p-3 text-text-lo/80 font-medium">
                        {unit.type}
                      </td>
                      <td className="p-3 text-right font-mono text-text-lo font-semibold">
                        {unit.bearing}° N
                      </td>
                      <td className="p-3 font-mono text-[10px] text-text-lo">
                        {unit.status === "offline" ? (
                          <span className="text-text-lo/40">SIGNAL LOST</span>
                        ) : (
                          <span>ACTIVE @ {formattedTime}</span>
                        )}
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          {/* Selector Override */}
                          <div className="relative flex-1">
                            <select
                              value={unit.status}
                              onChange={(e) => updateUnitStatus(unit.id, e.target.value as UnitStatus)}
                              className={cn(
                                "w-full h-8 pl-2 pr-8 text-[11px] font-mono font-bold uppercase rounded-sm border appearance-none bg-bg-panel cursor-pointer focus:outline-none focus:border-accent-active",
                                unit.status === "available" && "border-accent-available/50 text-accent-available",
                                unit.status === "on_job" && "border-accent-active/50 text-accent-active",
                                unit.status === "emergency" && "border-accent-critical/50 text-accent-critical animate-pulse",
                                unit.status === "offline" && "border-border text-text-lo/50"
                              )}
                            >
                              <option value="available" className="text-accent-available font-bold">Available</option>
                              <option value="on_job" className="text-accent-active font-bold">On Job</option>
                              <option value="offline" className="text-text-lo font-bold">Offline</option>
                              <option value="emergency" className="text-accent-critical font-bold">Emergency</option>
                            </select>
                            <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-lo/40 pointer-events-none text-[8px] font-sans">
                              ▼
                            </span>
                          </div>

                          {/* Quick emergency button */}
                          {unit.status !== "emergency" && (
                            <button
                              onClick={() => triggerEmergencyAlarm(unit.id)}
                              className="p-1.5 border border-border hover:border-accent-critical hover:bg-accent-critical/10 rounded-sm text-text-lo hover:text-accent-critical transition-colors cursor-pointer shrink-0"
                              title="Force Trigger Emergency Alarm"
                            >
                              <AlertOctagon className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Dynamic Table Pagination Summary footer */}
        <div className="p-2 border-t border-border bg-bg-elevated/15 shrink-0 flex items-center justify-between font-mono text-[9px] text-text-lo">
          <span>ROSTER DATABASE INDEX IN-MEMORY SYNC</span>
          <span>AUTOSAVING OVERRIDES ACTIVE</span>
        </div>
      </div>

      {/* Manual Unit Registration Modal */}
      <AddUnitModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        existingPlates={units.map((u) => u.plate)}
      />
    </main>
  );
}
