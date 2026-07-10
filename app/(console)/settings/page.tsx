"use client";

import React, { useState } from "react";
import { useSimulation } from "@/components/dashboard/SimulationContext";
import { useData } from "@/components/dashboard/DataProvider";
import { Button } from "@/components/ui/Button";
import { Sliders, BellOff, BellRing, Database, AlertCircle, Play, Pause, Zap, RefreshCw, CheckCircle, XCircle } from "lucide-react";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { getOrgId } from "@/lib/org";
import { mockUnits, mockJobs } from "@/lib/mock-data";
import { mapUnitToRow, mapJobToRow, mapLogToRow } from "@/lib/mappers";
import { cn } from "@/lib/utils";

type SeedStatus = "idle" | "resolving" | "deleting" | "units" | "jobs" | "event" | "success" | "error";

export default function SettingsPage() {
  const {
    isPaused,
    simSpeed,
    alarmCount,
    setSimSpeed,
    togglePause,
    triggerEmergencyAlarm,
    resolveAllAlarms,
    resetToDefaults: resetLocalSim,
  } = useSimulation();

  const { connectionStatus } = useData();

  const [seedStatus, setSeedStatus] = useState<SeedStatus>("idle");
  const [seedError, setSeedError] = useState<string | null>(null);

  const handleSeedDatabase = async () => {
    if (!isSupabaseConfigured) {
      setSeedStatus("error");
      setSeedError("Supabase credentials missing or invalid.");
      return;
    }

    try {
      setSeedStatus("resolving");
      setSeedError(null);
      const orgId = await getOrgId();

      setSeedStatus("deleting");
      // 1. Delete jobs first to avoid FK constraint issues
      const { error: delJobsErr } = await supabase
        .from("jobs")
        .delete()
        .eq("org_id", orgId);
      if (delJobsErr) throw delJobsErr;

      // 2. Delete units
      const { error: delUnitsErr } = await supabase
        .from("units")
        .delete()
        .eq("org_id", orgId);
      if (delUnitsErr) throw delUnitsErr;

      setSeedStatus("units");
      // 3. Assign random UUIDs so units and jobs link perfectly
      const unitsWithUUIDs = mockUnits.map((u) => ({
        ...u,
        dbId: crypto.randomUUID(),
      }));

      const unitRows = unitsWithUUIDs.map((unit) => mapUnitToRow(unit, orgId));

      // 4. Insert units
      const { error: insUnitsErr } = await supabase
        .from("units")
        .insert(unitRows);
      if (insUnitsErr) throw insUnitsErr;

      setSeedStatus("jobs");
      // 5. Map jobs to rows with unit uuid relations
      const jobRows = mockJobs.map((job) => mapJobToRow(job, orgId, unitsWithUUIDs));

      // 6. Insert jobs
      const { error: insJobsErr } = await supabase
        .from("jobs")
        .insert(jobRows);
      if (insJobsErr) throw insJobsErr;

      setSeedStatus("event");
      // 7. Write seed log to ops_events
      const logMessage = `Database seeded/reset by operator command with ${mockUnits.length} units and ${mockJobs.length} jobs.`;
      const logRow = mapLogToRow(
        {
          id: "",
          timestamp: new Date().toISOString(),
          message: logMessage,
          level: "info",
        },
        orgId,
        "database_seed"
      );

      const { error: insEventErr } = await supabase
        .from("ops_events")
        .insert(logRow);
      if (insEventErr) throw insEventErr;

      setSeedStatus("success");
    } catch (err: any) {
      console.error("Failed to seed Supabase database:", err);
      setSeedStatus("error");
      setSeedError(err.message || String(err));
    }
  };

  const handleResetAction = () => {
    if (connectionStatus === "LIVE") {
      handleSeedDatabase();
    } else {
      setSeedStatus("resolving");
      setTimeout(() => {
        resetLocalSim();
        setSeedStatus("success");
      }, 500);
    }
  };

  return (
    <main className="flex-1 p-4 bg-bg-base overflow-y-auto flex flex-col gap-4 select-none scrollbar-thin">
      {/* Grid container holding system calibration cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        
        {/* Card 1: Telemetry Tick Speed Calibration */}
        <section className="bg-bg-panel border border-border rounded-custom p-4 flex flex-col justify-between shadow-sm min-h-60">
          <div className="text-left">
            <div className="flex items-center gap-2 mb-3 border-b border-border/40 pb-2">
              <Sliders className="w-4 h-4 text-accent-active" />
              <h2 className="font-sans font-bold text-xs text-text-hi uppercase tracking-wider">
                Telemetry Rate Tuner
              </h2>
            </div>
            <p className="text-[11px] text-text-lo mb-4 leading-relaxed font-sans">
              Calibrate the polling ticks cycle rate for physical GPS coordinate updates. Increasing speed triggers faster vehicle displacements.
            </p>

            {/* Sim speed select buttons */}
            <div className="flex flex-col gap-3">
              <div>
                <span className="text-[9px] font-mono text-text-lo/60 block mb-1.5 uppercase">
                  Telemetry Speed Ratio
                </span>
                <div className="grid grid-cols-4 gap-1.5 bg-bg-base p-1 border border-border rounded-sm">
                  {([1, 2, 5, 10] as const).map((speed) => (
                    <button
                      key={speed}
                      onClick={() => setSimSpeed(speed)}
                      className={cn(
                        "h-7 text-[10px] font-mono font-bold rounded-sm border transition-all cursor-pointer",
                        simSpeed === speed
                          ? "bg-bg-panel border-border text-accent-active shadow-sm"
                          : "border-transparent text-text-lo hover:text-text-hi"
                      )}
                    >
                      {speed}X
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 border-t border-border/30 pt-3 flex items-center justify-between gap-2 shrink-0">
            <div className="flex flex-col text-left font-mono text-[9px] text-text-lo">
              <span>STATUS: {isPaused ? "PAUSED" : "POLLING ACTIVE"}</span>
              <span>RATE: {1000 / simSpeed}ms / cycle</span>
            </div>
            
            <Button
              variant={isPaused ? "primary" : "secondary"}
              size="sm"
              onClick={togglePause}
              className="gap-1 flex items-center h-8 font-sans font-semibold text-xs shrink-0"
            >
              {isPaused ? (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>RESUME SIM</span>
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>PAUSE SIM</span>
                </>
              )}
            </Button>
          </div>
        </section>

        {/* Card 2: Emergency Alarm Simulator */}
        <section className="bg-bg-panel border border-border rounded-custom p-4 flex flex-col justify-between shadow-sm min-h-60">
          <div className="text-left">
            <div className="flex items-center gap-2 mb-3 border-b border-border/40 pb-2">
              <Zap className="w-4 h-4 text-accent-critical" />
              <h2 className="font-sans font-bold text-xs text-text-hi uppercase tracking-wider">
                Emergency Diagnostics
              </h2>
            </div>
            <p className="text-[11px] text-text-lo mb-4 leading-relaxed font-sans">
              Inject mock distress warnings into the active command buffer. Alarm states flash warning indicators and topbar panels dynamically.
            </p>

            <div className="bg-bg-base border border-border/80 rounded-sm p-3 flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <AlertCircle className={cn(
                  "w-5 h-5",
                  alarmCount > 0 ? "text-accent-critical animate-pulse" : "text-text-lo/40"
                )} />
                <div className="flex flex-col text-left font-mono">
                  <span className="text-[10px] font-bold text-text-hi">WARNING METRIC COUNT</span>
                  <span className="text-[8px] text-text-lo/60">ACTIVE OPERATIONAL ROSTER ALERTS</span>
                </div>
              </div>
              <span className={cn(
                "font-mono text-xl font-bold px-2.5 py-0.5 rounded-sm border",
                alarmCount > 0
                  ? "bg-accent-critical/10 border-accent-critical/30 text-accent-critical animate-pulse"
                  : "bg-bg-panel border-border text-text-lo/50"
              )}>
                {alarmCount}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-2 shrink-0">
            <Button
              variant="danger"
              size="sm"
              onClick={() => triggerEmergencyAlarm()}
              className="gap-1 flex items-center justify-center h-8 font-sans font-semibold text-xs"
            >
              <BellRing className="w-3.5 h-3.5" />
              <span>TRIGGER ALARM</span>
            </Button>

            <Button
              variant="secondary"
              size="sm"
              onClick={resolveAllAlarms}
              disabled={alarmCount === 0}
              className="gap-1 flex items-center justify-center h-8 font-sans font-semibold text-xs"
            >
              <BellOff className="w-3.5 h-3.5" />
              <span>RESOLVE ALARMS</span>
            </Button>
          </div>
        </section>

        {/* Card 3: Database Reset Options */}
        <section className="bg-bg-panel border border-border rounded-custom p-4 flex flex-col justify-between shadow-sm min-h-60">
          <div className="text-left flex flex-col">
            <div className="flex items-center gap-2 mb-3 border-b border-border/40 pb-2">
              <Database className="w-4 h-4 text-accent-warning" />
              <h2 className="font-sans font-bold text-xs text-text-hi uppercase tracking-wider">
                System Storage Buffers
              </h2>
            </div>
            <p className="text-[11px] text-text-lo mb-3 leading-relaxed font-sans">
              Revert active state coordinates, mock job schedules, and simulated logs back to default pre-seeded configurations.
            </p>

            {/* Seeding Status Overlay Indicator */}
            {seedStatus !== "idle" && (
              <div className={cn(
                "mb-3 px-3 py-2 rounded-sm border font-mono text-[9px] flex items-center gap-2",
                seedStatus === "success" && "bg-accent-available/10 border-accent-available/30 text-accent-available",
                seedStatus === "error" && "bg-accent-critical/10 border-accent-critical/30 text-accent-critical",
                seedStatus !== "success" && seedStatus !== "error" && "bg-accent-warning/10 border-accent-warning/35 text-accent-warning"
              )}>
                {seedStatus === "success" ? (
                  <CheckCircle className="w-4 h-4 shrink-0" />
                ) : seedStatus === "error" ? (
                  <XCircle className="w-4 h-4 shrink-0" />
                ) : (
                  <RefreshCw className="w-4 h-4 shrink-0 animate-spin" />
                )}
                <div className="flex flex-col text-left">
                  <span className="font-bold">
                    {seedStatus === "resolving" && "RESOLVING CONNECTION..."}
                    {seedStatus === "deleting" && "DELETING REPLICA DATA..."}
                    {seedStatus === "units" && "SEEDING UNIT ROSTER..."}
                    {seedStatus === "jobs" && "SEEDING BOOKINGS QUEUE..."}
                    {seedStatus === "event" && "RECORDING SYSTEM AUDIT LOG..."}
                    {seedStatus === "success" && "SEEDING COMPLETED!"}
                    {seedStatus === "error" && "SEEDING FAILED"}
                  </span>
                  {seedStatus === "error" && seedError && (
                    <span className="text-[8px] text-text-hi font-sans mt-0.5 leading-tight select-text">
                      {seedError}
                    </span>
                  )}
                </div>
              </div>
            )}

            <div className="border border-accent-warning/30 bg-accent-warning/5 rounded-sm p-3 text-[10px] text-accent-warning/90 font-mono flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="leading-normal">
                WARNING: Seeding in {connectionStatus} mode will flush existing records and re-insert 11 units and 14 jobs.
              </span>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-border/30 shrink-0">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleResetAction}
              disabled={seedStatus !== "idle" && seedStatus !== "success" && seedStatus !== "error"}
              className="w-full gap-1.5 flex items-center justify-center h-8 font-sans font-semibold text-xs border-accent-warning/50 hover:border-accent-warning text-accent-warning hover:bg-accent-warning/5"
            >
              <Database className="w-3.5 h-3.5" />
              <span>
                {connectionStatus === "LIVE" ? "SEED DATABASE (LIVE)" : "RESTORE DEFAULT SEED"}
              </span>
            </Button>
          </div>
        </section>

      </div>
    </main>
  );
}
