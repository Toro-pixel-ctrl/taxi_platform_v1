"use client";

import React from "react";
import { HelpCircle } from "lucide-react";

export default function MapPlaceholder() {
  return (
    <div className="w-full h-full bg-bg-panel border border-border flex flex-col items-center justify-center p-6 text-center select-none">
      <div className="w-12 h-12 rounded-custom bg-accent-active/10 border border-accent-active/30 flex items-center justify-center text-accent-active shadow-active-glow mb-4">
        <HelpCircle className="w-6 h-6" />
      </div>
      <h3 className="text-sm font-sans font-bold text-text-hi uppercase tracking-wider mb-2">
        Map Engine Offline
      </h3>
      <p className="text-xs text-text-lo max-w-sm leading-relaxed mb-4">
        To activate the live tracking map console, please configure a MapTiler API Key in your local environment.
      </p>
      <div className="bg-bg-base border border-border p-3 rounded-custom font-mono text-[10px] text-text-lo text-left max-w-md w-full">
        <div className="text-accent-active font-semibold mb-1">// Setup Instructions:</div>
        <div className="mb-1">
          1. Create a <code className="text-text-hi bg-bg-elevated px-1 rounded">.env.local</code> file in the project root.
        </div>
        <div>
          2. Add:{" "}
          <code className="text-accent-active bg-bg-elevated px-1 rounded font-bold">
            NEXT_PUBLIC_MAPTILER_KEY=your_key_here
          </code>
        </div>
      </div>
    </div>
  );
}
