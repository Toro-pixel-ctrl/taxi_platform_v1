"use client";

import React, { useState, useEffect, useRef } from "react";
import { useSimulation } from "@/components/dashboard/SimulationContext";
import { useData } from "@/components/dashboard/DataProvider";
import { Terminal, Scroll, Pause, Play, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";

export default function LogsPage() {
  const { logs } = useData();
  const { addLogEntry } = useSimulation();

  const [isHovered, setIsHovered] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Chronological order: oldest first, newest at the bottom
  const chronoLogs = [...logs].reverse();

  // Autoscroll to bottom when logs update, unless user is hovering
  useEffect(() => {
    if (!isHovered && containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [logs, isHovered]);

  const clearScreen = () => {
    addLogEntry("Logs console screen cleared by operator authority", "warning");
  };

  return (
    <main className="flex-1 p-3 bg-bg-base overflow-hidden flex flex-col h-full min-h-0 select-none">
      {/* Control Actions Header */}
      <div className="bg-bg-panel border border-border p-3 flex items-center justify-between shrink-0 rounded-custom mb-2">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-accent-active animate-pulse" />
          <div className="flex flex-col text-left">
            <span className="font-mono text-[10px] font-bold text-text-hi leading-tight">
              DIAGNOSTICS SYSTEM LOG FEED
            </span>
            <span className="text-[8px] font-mono text-text-lo/60 leading-none">
              REAL-TIME SIMULATION TELEMETRY
            </span>
          </div>
        </div>

        {/* Status flags & clearing buttons */}
        <div className="flex items-center gap-2">
          {/* Pause indicator banner */}
          <div
            className={cn(
              "flex items-center gap-1 px-2 py-0.5 rounded-sm border font-mono text-[8px] font-bold",
              isHovered
                ? "bg-accent-warning/10 border-accent-warning/30 text-accent-warning"
                : "bg-accent-available/10 border-accent-available/30 text-accent-available"
            )}
          >
            {isHovered ? (
              <>
                <Pause className="w-2.5 h-2.5" />
                <span>SCROLL PAUSED (HOVER ACTIVE)</span>
              </>
            ) : (
              <>
                <Play className="w-2.5 h-2.5 animate-pulse" />
                <span>AUTO-SCROLL ONLINE</span>
              </>
            )}
          </div>

          <Button
            variant="secondary"
            size="xs"
            onClick={clearScreen}
            className="gap-1 flex items-center h-6 font-mono text-[9px] border-border hover:border-text-lo/40"
          >
            <Trash2 className="w-3 h-3" />
            <span>CLEAR SCREEN</span>
          </Button>
        </div>
      </div>

      {/* Terminal View Panel */}
      <div className="flex-1 bg-[#09090B] border border-border/80 rounded-custom p-3 flex flex-col min-h-0 relative font-mono text-xs">
        {/* Terminal Header */}
        <div className="flex items-center justify-between border-b border-[#27272A] pb-2 mb-2 select-none shrink-0">
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-accent-critical" />
            <div className="w-2 h-2 rounded-full bg-accent-warning" />
            <div className="w-2 h-2 rounded-full bg-accent-available" />
            <span className="text-[9px] text-[#A1A1AA]/50 ml-2 font-bold uppercase tracking-wider">
              bash // telemetry_daemon_v1.sh
            </span>
          </div>
          <Scroll className="w-3.5 h-3.5 text-[#A1A1AA]/45" />
        </div>

        {/* Scrollable logs area */}
        <div
          ref={containerRef}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          className="flex-1 overflow-y-auto space-y-1.5 scrollbar-thin scrollbar-thumb-[#27272A] pr-1.5 text-left"
        >
          {chronoLogs.length === 0 ? (
            <div className="text-center text-[#A1A1AA]/35 py-12 italic text-[10px]">
              * SYSTEM READY * AWAITING TELEMETRY LOG DATA
            </div>
          ) : (
            chronoLogs.map((log) => {
              const formattedTime = new Date(log.timestamp).toLocaleTimeString("en-GB", {
                hour12: false,
                fractionalSecondDigits: 3,
              });

              return (
                <div
                  key={log.id}
                  className="flex items-start gap-2 hover:bg-[#18181B]/50 px-1 py-0.5 rounded-sm transition-colors text-[11px] leading-relaxed"
                >
                  {/* Time badge */}
                  <span className="text-[#A1A1AA]/40 shrink-0 select-none">
                    [{formattedTime}]
                  </span>

                  {/* Level Chip */}
                  <span
                    className={cn(
                      "px-1 py-px rounded-[2px] border text-[8px] font-bold shrink-0 select-none",
                      log.level === "info" && "bg-accent-active/10 border-accent-active/20 text-accent-active",
                      log.level === "warning" && "bg-accent-warning/10 border-accent-warning/20 text-accent-warning",
                      log.level === "critical" && "bg-accent-critical/10 border-accent-critical/20 text-accent-critical animate-pulse"
                    )}
                  >
                    {log.level.toUpperCase()}
                  </span>

                  {/* Message body */}
                  <span
                    className={cn(
                      "break-all",
                      log.level === "info" && "text-[#E4E4E7]",
                      log.level === "warning" && "text-accent-warning/90",
                      log.level === "critical" && "text-accent-critical font-bold"
                    )}
                  >
                    {log.message}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>
    </main>
  );
}
