"use client";

import React from "react";
import { usePathname } from "next/navigation";

export default function ShortcutFooter() {
  const pathname = usePathname();

  return (
    <footer className="h-6 border-t border-border bg-bg-panel px-3 flex items-center justify-between font-mono text-[9px] text-text-lo select-none shrink-0 rounded-b-none">
      <div className="flex gap-4">
        {pathname === "/" ? (
          <>
            <span>
              <kbd className="bg-bg-elevated px-1 border border-border/80 rounded-sm text-accent-active font-bold">J</kbd>
              /
              <kbd className="bg-bg-elevated px-1 border border-border/80 rounded-sm text-accent-active font-bold">K</kbd> Select Down/Up
            </span>
            <span className="text-border">|</span>
            <span>
              <kbd className="bg-bg-elevated px-1 border border-border/80 rounded-sm text-accent-active font-bold">TAB</kbd> Toggle Panel Focus
            </span>
            <span className="text-border">|</span>
            <span>
              <kbd className="bg-bg-elevated px-1 border border-border/80 rounded-sm text-accent-active font-bold">ESC</kbd> Clear Selection
            </span>
            <span className="text-border">|</span>
            <span>
              <kbd className="bg-bg-elevated px-1 border border-border/80 rounded-sm text-accent-active font-bold">1-4</kbd> Status Filter (1:Inc, 2:Asg, 3:Prg, 4:Arc)
            </span>
          </>
        ) : pathname === "/fleet" ? (
          <>
            <span>
              <kbd className="bg-bg-elevated px-1 border border-border/80 rounded-sm text-accent-active font-bold">CLICK</kbd> Marker Focus Unit
            </span>
            <span className="text-border">|</span>
            <span>
              <kbd className="bg-bg-elevated px-1 border border-border/80 rounded-sm text-accent-active font-bold">ESC</kbd> Clear Selection
            </span>
          </>
        ) : (
          <>
            <span className="text-text-lo/60 font-sans uppercase tracking-wider">
              Telemetry Tickers Active // Standard Grid Layout
            </span>
          </>
        )}
      </div>
      <div className="flex items-center gap-1.5 font-sans">
        <span className="w-1.5 h-1.5 rounded-full bg-accent-available" />
        <span className="text-[8px] uppercase tracking-wider text-text-lo/60">Console Connected</span>
      </div>
    </footer>
  );
}
