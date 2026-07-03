"use client";

import React from "react";
import BookingQueue from "@/components/dashboard/BookingQueue";
import MapEngine from "@/components/dashboard/MapEngine";
import FleetStatus from "@/components/dashboard/FleetStatus";
import { useSimulation } from "@/components/dashboard/SimulationContext";

export default function Home() {
  const { jobs, units } = useSimulation();

  return (
    <main className="grid grid-cols-[380px_1fr_320px] gap-2 p-2 h-full overflow-hidden min-h-0 bg-bg-base">
      {/* Incoming & Active Booking Queue */}
      <BookingQueue jobs={jobs} />

      {/* Dominant Visual Map Engine */}
      <MapEngine jobs={jobs} units={units} />

      {/* Operational Units Status List */}
      <FleetStatus units={units} jobs={jobs} />
    </main>
  );
}
