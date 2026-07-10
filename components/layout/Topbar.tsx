"use client";

import React, { useState, useEffect } from "react";
import { Clock, ShieldAlert, User, Sun, Moon, AlertTriangle, LogOut } from "lucide-react";
import { Button } from "../ui/Button";
import { usePathname, useRouter } from "next/navigation";
import { useSimulation } from "../dashboard/SimulationContext";
import { useData } from "../dashboard/DataProvider";
import { useAuth } from "../auth/AuthProvider";
import { cn } from "@/lib/utils";

const PAGE_TITLES: Record<string, string> = {
  "/": "Live Dispatch Cockpit",
  "/fleet": "Fleet Tracking Map",
  "/jobs": "Booking Queue Registry",
  "/logs": "System Diagnostics Logs",
  "/registry": "Fleet Units Registry",
  "/settings": "Console Calibration Settings",
};

export default function Topbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { alarmCount, triggerEmergencyAlarm } = useSimulation();
  const { connectionStatus } = useData();
  const { user, signOut } = useAuth();

  const handleSignOut = async () => {
    await signOut();
    router.replace("/sign-in");
    router.refresh();
  };

  const [mounted, setMounted] = useState(false);
  const [time, setTime] = useState<Date | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    setMounted(true);
    setTime(new Date());
    const interval = setInterval(() => {
      setTime(new Date());
    }, 1000);

    // Load persisted theme
    const saved = localStorage.getItem("theme") as "light" | "dark" | null;
    const initial = saved || "light";
    setTheme(initial);
    document.documentElement.setAttribute("data-theme", initial);

    return () => clearInterval(interval);
  }, []);

  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    localStorage.setItem("theme", next);
    document.documentElement.setAttribute("data-theme", next);
  };

  const formatLocalTime = (d: Date) => {
    return d.toLocaleTimeString("en-GB", { hour12: false });
  };

  const formatUTCTime = (d: Date) => {
    return d.toISOString().slice(11, 19);
  };

  const showLocalClock = mounted && time ? formatLocalTime(time) : "--:--:--";
  const showUTCClock = mounted && time ? formatUTCTime(time) : "--:--:--";

  const pageTitle = PAGE_TITLES[pathname] || "FleetOps Command Center";
  const hasActiveAlarms = alarmCount > 0;

  return (
    <header
      className={cn(
        "h-12 bg-bg-panel px-4 flex items-center justify-between border-b transition-all duration-300 shrink-0 select-none z-10 rounded-none",
        hasActiveAlarms
          ? "border-accent-critical/80 bg-accent-critical/5 shadow-md shadow-accent-critical/5 animate-[pulse_3s_infinite]"
          : "border-border"
      )}
    >
      {/* Title & Alarm Status Header */}
      <div className="flex items-center gap-3">
        <h1 className="font-sans font-bold text-sm tracking-wide text-text-hi">
          {pageTitle}
        </h1>
        
        {/* Connection Status Chip */}
        <div
          className={cn(
            "flex items-center gap-1.5 px-2 py-0.5 rounded-sm border font-mono text-[8px] font-bold tracking-wider select-none shrink-0",
            connectionStatus === "LIVE" && "bg-accent-available/10 border-accent-available/30 text-accent-available",
            connectionStatus === "LOCAL" && "bg-accent-warning/10 border-accent-warning/35 text-accent-warning",
            connectionStatus === "SYNCING" && "bg-accent-warning/10 border-accent-warning/20 text-accent-warning/80 animate-pulse"
          )}
        >
          <span className={cn(
            "w-1 h-1 rounded-full",
            connectionStatus === "LIVE" && "bg-accent-available",
            connectionStatus === "LOCAL" && "bg-accent-warning",
            connectionStatus === "SYNCING" && "bg-accent-warning animate-ping"
          )} />
          <span>{connectionStatus}</span>
        </div>

        {hasActiveAlarms && (
          <div className="flex items-center gap-1.5 px-2 py-0.5 bg-accent-critical/20 border border-accent-critical/40 rounded-sm text-accent-critical animate-pulse">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span className="font-mono text-[9px] font-bold tracking-wider">
              {alarmCount} ACTIVE ALARM{alarmCount > 1 ? "S" : ""}
            </span>
          </div>
        )}
      </div>

      {/* Clocks & Diagnostic Indicators */}
      <div className="flex items-center gap-4">
        {/* Local Clock */}
        <div className="flex items-center gap-1.5 text-xs text-text-lo">
          <Clock className="w-3.5 h-3.5" />
          <span className="font-mono text-text-hi" style={{ contentVisibility: "auto" }}>
            {showLocalClock}
          </span>
          <span className="text-[9px] font-mono font-bold text-text-lo/65 tracking-wider">LCL</span>
        </div>

        <span className="text-border">|</span>

        {/* UTC Clock */}
        <div className="flex items-center gap-1.5 text-xs text-text-lo">
          <span className="font-mono text-text-hi" style={{ contentVisibility: "auto" }}>
            {showUTCClock}
          </span>
          <span className="text-[9px] font-mono font-bold text-accent-active tracking-wider">UTC</span>
        </div>
      </div>

      {/* Right Controls & Actions */}
      <div className="flex items-center gap-3">
        {/* Theme Toggle Button */}
        <button
          onClick={toggleTheme}
          className="p-1.5 border border-border hover:border-text-lo rounded-sm bg-bg-panel hover:bg-bg-elevated text-text-lo hover:text-text-hi transition-colors cursor-pointer"
          title={`Switch to ${theme === "light" ? "Dark" : "Light"} Mode`}
        >
          {mounted && theme === "dark" ? (
            <Sun className="w-3.5 h-3.5 text-accent-warning" />
          ) : (
            <Moon className="w-3.5 h-3.5 text-accent-active" />
          )}
        </button>

        {/* Operator Session */}
        <div className="flex items-center gap-2 border border-border pl-2.5 pr-1 py-1 rounded-sm bg-bg-base/30">
          <div className="relative">
            <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-accent-available" />
            <User className="w-3.5 h-3.5 text-text-lo" />
          </div>
          <div className="flex flex-col text-left min-w-0 max-w-[160px]">
            <span className="text-[10px] font-sans font-semibold text-text-hi leading-tight truncate">
              {user?.email ?? "Operator"}
            </span>
            <span className="text-[9px] font-mono text-accent-available leading-none">ON DUTY</span>
          </div>
          <button
            onClick={handleSignOut}
            title="Sign out"
            className="p-1 ml-0.5 border-l border-border/60 text-text-lo hover:text-accent-critical transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Quick Actions */}
        <div className="flex items-center gap-2">
          <Button
            variant="danger"
            size="sm"
            onClick={() => triggerEmergencyAlarm()}
            className="gap-1 flex items-center h-8 text-text-hi font-bold"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>EMERGENCY</span>
          </Button>
        </div>
      </div>
    </header>
  );
}
