"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Radio, Navigation, ClipboardList, Terminal, Layers, Settings, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";

// Sidebar nav items configuration (labels match the operational console reference)
const NAV_ITEMS = [
  { id: "dispatch", label: "Live Dispatch", icon: Radio, href: "/" },
  { id: "fleet", label: "Fleet Tracking", icon: Navigation, href: "/fleet" },
  { id: "jobs", label: "Booking Queue", icon: ClipboardList, href: "/jobs" },
  { id: "logs", label: "System Logs", icon: Terminal, href: "/logs" },
  { id: "registry", label: "Fleet Registry", icon: Layers, href: "/registry" },
  { id: "settings", label: "System Settings", icon: Settings, href: "/settings" },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-56 h-full bg-bg-panel border-r border-border flex flex-col py-4 px-3 select-none shrink-0 z-20">
      {/* Brand Area */}
      <div className="flex items-center gap-2.5 px-2 pb-4 border-b border-border/60">
        <div className="w-9 h-9 rounded-custom bg-accent-active/10 border border-accent-active/30 flex items-center justify-center text-accent-active shadow-active-glow shrink-0">
          <ShieldAlert className="w-4.5 h-4.5" />
        </div>
        <div className="min-w-0">
          <div className="text-[13px] font-mono font-bold tracking-widest text-text-hi leading-tight">
            FLEETOPS
          </div>
          <div className="text-[9px] font-mono tracking-wider text-accent-active">
            DISPATCH.V1
          </div>
        </div>
      </div>

      {/* Main Navigation */}
      <div className="mt-5 px-2 text-[9px] font-mono font-semibold tracking-[0.2em] text-text-lo">
        NAVIGATION
      </div>
      <nav className="mt-2 flex flex-col gap-1 w-full">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;

          return (
            <Link
              key={item.id}
              href={item.href}
              className={cn(
                "group relative flex items-center gap-2.5 w-full h-9 px-2.5 rounded-custom transition-all duration-150 cursor-pointer",
                isActive
                  ? "bg-accent-active/10 text-accent-active border border-accent-active/25"
                  : "text-text-lo hover:text-text-hi hover:bg-bg-elevated/50 border border-transparent"
              )}
            >
              {/* Active left indicator line */}
              {isActive && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[2px] h-5 bg-accent-active rounded-r-sm" />
              )}
              <Icon className={cn("w-4 h-4 shrink-0", isActive && "filter drop-shadow-active-glow")} />
              <span className="font-mono text-[11px] font-semibold tracking-wider uppercase truncate">
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>

      {/* Footer Operator Chip */}
      <div className="mt-auto pt-3 border-t border-border/60 flex items-center gap-2.5 px-2">
        <div className="w-8 h-8 rounded-custom bg-bg-elevated border border-border flex items-center justify-center shrink-0">
          <span className="text-[10px] font-mono font-bold text-text-hi">OP</span>
        </div>
        <div className="min-w-0">
          <div className="text-[10px] font-mono font-semibold text-text-hi truncate">OPERATOR</div>
          <div className="text-[9px] font-mono text-accent-available tracking-wider">CONSOLE ACTIVE</div>
        </div>
      </div>
    </aside>
  );
}
