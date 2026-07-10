"use client";

import React, { createContext, useContext, useState, useEffect, useRef } from "react";
import { Unit, Job, SystemLog, Base } from "@/lib/types";
import { useSimulation } from "./SimulationContext";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { getOrgId } from "@/lib/org";
import { mapRowToUnit, mapRowToJob, mapRowToLog } from "@/lib/mappers";

export type ConnectionStatus = "LIVE" | "LOCAL" | "SYNCING";

interface DataContextType {
  units: Unit[];
  jobs: Job[];
  logs: SystemLog[];
  bases: Base[];
  connectionStatus: ConnectionStatus;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export function useData() {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error("useData must be used within a DataProvider");
  }
  return context;
}

export function DataProvider({ children }: { children: React.ReactNode }) {
  const sim = useSimulation();

  const [units, setUnits] = useState<Unit[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [logs, setLogs] = useState<SystemLog[]>([]);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>(
    isSupabaseConfigured ? "SYNCING" : "LOCAL"
  );

  const unitsRef = useRef<Unit[]>([]);
  
  // Keep unitsRef current to avoid stale enclosure in jobs subscription callback
  useEffect(() => {
    unitsRef.current = units;
  }, [units]);

  // Load initial data and subscribe to realtime updates
  useEffect(() => {
    if (!isSupabaseConfigured) {
      setConnectionStatus("LOCAL");
      return;
    }

    let isSubscribed = true;
    let channel: any = null;

    const initSupabaseSync = async () => {
      try {
        setConnectionStatus("SYNCING");
        const orgId = await getOrgId();

        if (!isSubscribed) return;

        // 1. Initial Fetch for Units
        const { data: rawUnits, error: unitsErr } = await supabase
          .from("units")
          .select("*")
          .eq("org_id", orgId);

        if (unitsErr) throw unitsErr;

        const mappedUnits = (rawUnits || []).map(mapRowToUnit);
        setUnits(mappedUnits);
        unitsRef.current = mappedUnits;

        // 2. Initial Fetch for Jobs
        const { data: rawJobs, error: jobsErr } = await supabase
          .from("jobs")
          .select("*")
          .eq("org_id", orgId);

        if (jobsErr) throw jobsErr;

        const mappedJobs = (rawJobs || []).map((row) => mapRowToJob(row, mappedUnits));
        setJobs(mappedJobs);

        // 3. Initial Fetch for Logs (ops_events)
        const { data: rawEvents, error: eventsErr } = await supabase
          .from("ops_events")
          .select("*")
          .eq("org_id", orgId)
          .order("id", { ascending: false })
          .limit(50);

        if (eventsErr) throw eventsErr;

        const mappedLogs = (rawEvents || []).map(mapRowToLog);
        setLogs(mappedLogs);

        // Mark as LIVE connected
        setConnectionStatus("LIVE");

        // 4. Set up Postgres Changes Realtime Subscription
        channel = supabase
          .channel("realtime-dashboard")
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "units", filter: `org_id=eq.${orgId}` },
            (payload) => {
              if (payload.eventType === "INSERT" || payload.eventType === "UPDATE") {
                const mapped = mapRowToUnit(payload.new);
                setUnits((prev) => {
                  const idx = prev.findIndex((u) => u.dbId === mapped.dbId);
                  if (idx !== -1) {
                    const next = [...prev];
                    next[idx] = mapped;
                    return next;
                  }
                  return [...prev, mapped];
                });
              } else if (payload.eventType === "DELETE") {
                setUnits((prev) => prev.filter((u) => u.dbId !== payload.old.id));
              }
            }
          )
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "jobs", filter: `org_id=eq.${orgId}` },
            (payload) => {
              if (payload.eventType === "INSERT" || payload.eventType === "UPDATE") {
                // Map the job row using the latest units list
                const mapped = mapRowToJob(payload.new, unitsRef.current);
                setJobs((prev) => {
                  const idx = prev.findIndex((j) => j.dbId === mapped.dbId);
                  if (idx !== -1) {
                    const next = [...prev];
                    next[idx] = mapped;
                    return next;
                  }
                  return [mapped, ...prev];
                });
              } else if (payload.eventType === "DELETE") {
                setJobs((prev) => prev.filter((j) => j.dbId !== payload.old.id));
              }
            }
          )
          .on(
            "postgres_changes",
            { event: "INSERT", schema: "public", table: "ops_events", filter: `org_id=eq.${orgId}` },
            (payload) => {
              const mapped = mapRowToLog(payload.new);
              setLogs((prev) => [mapped, ...prev].slice(0, 100));
            }
          )
          .subscribe((status) => {
            if (status === "CHANNEL_ERROR") {
              console.warn("Realtime subscription channel error, retrying/falling back...");
            }
          });

      } catch (err) {
        console.error("Database connection initialization failed, falling back to LOCAL mode:", err);
        if (isSubscribed) {
          setConnectionStatus("LOCAL");
        }
      }
    };

    initSupabaseSync();

    return () => {
      isSubscribed = false;
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, []);

  // Compute final values depending on live or local mode
  const isLive = connectionStatus === "LIVE";
  
  const value = {
    units: isLive ? units : sim.units,
    jobs: isLive ? jobs : sim.jobs,
    logs: isLive ? logs : sim.logs,
    bases: sim.bases, // read-only, sourced once by the simulation provider
    connectionStatus,
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}
