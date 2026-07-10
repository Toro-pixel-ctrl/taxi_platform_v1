"use client";

import React, { createContext, useContext, useState, useEffect, useRef } from "react";
import { Unit, Job, SystemLog, UnitStatus, JobStatus, Base } from "@/lib/types";
import { mockUnits, mockJobs, mockBases } from "@/lib/mock-data";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { getOrgId } from "@/lib/org";
import { mapUnitToRow, mapJobToRow, mapLogToRow, mapRowToUnit, mapRowToJob, mapRowToBase } from "@/lib/mappers";
import { useAuth } from "@/components/auth/AuthProvider";

interface SimulationContextType {
  units: Unit[];
  jobs: Job[];
  logs: SystemLog[];
  bases: Base[];
  alarmCount: number;
  isPaused: boolean;
  simSpeed: 1 | 2 | 5 | 10;
  setSimSpeed: (speed: 1 | 2 | 5 | 10) => void;
  togglePause: () => void;
  triggerEmergencyAlarm: (unitId?: string) => void;
  resolveAllAlarms: () => void;
  resetToDefaults: () => void;
  updateUnitStatus: (unitId: string, status: UnitStatus) => void;
  updateJobStatus: (jobId: string, status: JobStatus) => void;
  addLogEntry: (message: string, level: "info" | "warning" | "critical") => void;
  createUnit: (input: NewUnitInput) => Promise<CreateUnitResult>;
}

export interface NewUnitInput {
  name: string;
  plate: string;
  type: string;
  location: { lat: number; lng: number };
}

export interface CreateUnitResult {
  ok: boolean;
  code?: string;
  error?: string;
}

const SimulationContext = createContext<SimulationContextType | undefined>(undefined);

export function useSimulation() {
  const context = useContext(SimulationContext);
  if (!context) {
    throw new Error("useSimulation must be used within a SimulationProvider");
  }
  return context;
}

// London location presets for generating new random incoming bookings
const ADDR_PRESETS = [
  { pickup: "Buckingham Palace, London SW1A 1AA", lat: 51.5014, lng: -0.1419 },
  { pickup: "London Eye, Lambeth, London SE1 7PB", lat: 51.5033, lng: -0.1195 },
  { pickup: "Tower of London, London EC3N 4AB", lat: 51.5081, lng: -0.0759 },
  { pickup: "The Shard, 32 London Bridge St, London SE1 9SG", lat: 51.5045, lng: -0.0865 },
  { pickup: "British Museum, Great Russell St, London WC1B 3DG", lat: 51.5194, lng: -0.1270 },
  { pickup: "Soho Square, London W1D 3QP", lat: 51.5152, lng: -0.1321 },
  { pickup: "Canary Wharf Station, London E14 5NY", lat: 51.5035, lng: -0.0184 },
  { pickup: "Regent's Park, London NW1 4NR", lat: 51.5313, lng: -0.1439 },
];

const PASSENGER_PRESETS = [
  "Diana Prince",
  "Bruce Wayne",
  "Clark Kent",
  "Peter Parker",
  "Selina Kyle",
  "Barry Allen",
  "Arthur Curry",
  "Hal Jordan",
];

export function SimulationProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();

  const [units, setUnits] = useState<Unit[]>(() => [...mockUnits]);
  const [jobs, setJobs] = useState<Job[]>(() => [...mockJobs]);
  const [logs, setLogs] = useState<SystemLog[]>([]);
  const [bases, setBases] = useState<Base[]>(() => [...mockBases]);
  const [alarmCount, setAlarmCount] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [simSpeed, setSimSpeed] = useState<1 | 2 | 5 | 10>(1);

  // Simulation only runs and writes while an operator session exists (Phase 2b).
  const hasSessionRef = useRef(false);
  useEffect(() => {
    hasSessionRef.current = !!user;
  }, [user]);
  const basesRef = useRef<Base[]>(bases);
  useEffect(() => { basesRef.current = bases; }, [bases]);

  const logSerialRef = useRef(1);
  const jobSerialRef = useRef(2020);

  // LEADER LOCK: only ONE tab runs the simulation writer (others are realtime readers).
  // Uses the Web Locks API — the lock is held until the tab closes.
  const isLeaderRef = useRef(false);
  useEffect(() => {
    if (typeof navigator !== "undefined" && "locks" in navigator) {
      navigator.locks.request(
        "fleetops-simulation-leader",
        () =>
          new Promise<void>(() => {
            isLeaderRef.current = true;
          })
      );
    } else {
      isLeaderRef.current = true;
    }
  }, []);

  // Sync refs to avoid closures in setInterval tick loop
  const isPausedRef = useRef(isPaused);
  const simSpeedRef = useRef(simSpeed);
  const unitsRef = useRef(units);
  const jobsRef = useRef(jobs);

  useEffect(() => { isPausedRef.current = isPaused; }, [isPaused]);
  useEffect(() => { simSpeedRef.current = simSpeed; }, [simSpeed]);
  useEffect(() => { unitsRef.current = units; }, [units]);
  useEffect(() => { jobsRef.current = jobs; }, [jobs]);

  // Load initial database records for simulation writer synchronization.
  // Gated on session (Phase 2b): only fetch/write once an operator is signed in.
  useEffect(() => {
    if (!isSupabaseConfigured || !user) return;

    const loadInitialState = async () => {
      try {
        const orgId = await getOrgId();
        const { data: dbUnits } = await supabase.from("units").select("*").eq("org_id", orgId);
        const { data: dbJobs } = await supabase.from("jobs").select("*").eq("org_id", orgId);

        // Bases (read-only) — render distinct rank markers + guide idle drift.
        const { data: dbBases } = await supabase.from("bases").select("*").eq("org_id", orgId);
        if (dbBases && dbBases.length > 0) {
          const mappedBases = dbBases.map(mapRowToBase);
          setBases(mappedBases);
          basesRef.current = mappedBases;
        }

        if (dbUnits && dbUnits.length > 0) {
          const mappedUnits = dbUnits.map(mapRowToUnit);
          setUnits(mappedUnits);
          unitsRef.current = mappedUnits;

          if (dbJobs && dbJobs.length > 0) {
            setJobs(dbJobs.map((row) => mapRowToJob(row, mappedUnits)));
            // Continue the job serial AFTER the highest existing code (avoid TX-20xx collisions on reload)
            const maxSerial = dbJobs.reduce((m: number, r: { code?: string }) => {
              const n = parseInt(String(r.code ?? "").replace(/\D/g, ""), 10);
              return Number.isFinite(n) ? Math.max(m, n) : m;
            }, jobSerialRef.current);
            jobSerialRef.current = maxSerial + 1;
          }
        }
      } catch (err) {
        console.warn("Could not sync simulation writer state to DB, defaulting to mock seeds:", err);
      }
    };

    loadInitialState();
  }, [user]);

  // Helper to add system logs
  const addLogEntry = (message: string, level: "info" | "warning" | "critical") => {
    const newLog: SystemLog = {
      id: `LOG-${logSerialRef.current++}`,
      timestamp: new Date().toISOString(),
      message,
      level,
    };
    setLogs((prev) => [newLog, ...prev].slice(0, 100));
  };

  // Seed initial logs
  useEffect(() => {
    addLogEntry("FleetOps Core Telemetry Engine online", "info");
    addLogEntry("Awaiting operator instructions...", "info");

    const emergencyUnits = mockUnits.filter((u) => u.status === "emergency");
    if (emergencyUnits.length > 0) {
      setAlarmCount(emergencyUnits.length);
      emergencyUnits.forEach((u) => {
        addLogEntry(`ALERT: Unit ${u.plate} (${u.name}) declared EMERGENCY status!`, "critical");
      });
    }
  }, []);

  const togglePause = () => {
    setIsPaused((prev) => {
      const next = !prev;
      addLogEntry(
        next ? "Telemetry simulation PAUSED by operator" : "Telemetry simulation RESUMED",
        "warning"
      );
      return next;
    });
  };

  const triggerEmergencyAlarm = (unitId?: string) => {
    let targetUnit: Unit | undefined;

    setUnits((prevUnits) => {
      let target: Unit | undefined;
      if (unitId) {
        target = prevUnits.find((u) => u.id === unitId);
      } else {
        const candidates = prevUnits.filter((u) => u.status !== "offline" && u.status !== "emergency");
        if (candidates.length > 0) {
          target = candidates[Math.floor(Math.random() * candidates.length)];
        }
      }

      if (!target) return prevUnits;
      targetUnit = { ...target, status: "emergency" as const, lastUpdated: new Date().toISOString() };

      setAlarmCount((prev) => prev + 1);
      const alarmMsg = `ALERT: Unit ${target.plate} (${target.name}) triggered emergency button!`;
      addLogEntry(alarmMsg, "critical");

      // WRITER: Write alarm to DB
      if (isSupabaseConfigured && targetUnit) {
        const tUnit = targetUnit;
        getOrgId().then((orgId) => {
          const unitRow = mapUnitToRow(tUnit, orgId);
          supabase.from("units").upsert(unitRow).then(({ error }) => {
            if (error) console.error("Error upserting emergency unit:", error);
          });

          const logRow = mapLogToRow({
            id: "",
            timestamp: new Date().toISOString(),
            message: alarmMsg,
            level: "critical",
          }, orgId, "emergency_alarm");
          supabase.from("ops_events").insert(logRow).then();
        });
      }

      return prevUnits.map((u) => (u.id === target?.id ? targetUnit! : u));
    });
  };

  const resolveAllAlarms = () => {
    setUnits((prevUnits) => {
      const resolved = prevUnits.map((u) =>
        u.status === "emergency" ? { ...u, status: "available" as const, lastUpdated: new Date().toISOString() } : u
      );

      setAlarmCount(0);
      addLogEntry("All emergency alert alarms resolved by command override", "warning");

      // WRITER: Write alarm resolves to DB
      if (isSupabaseConfigured) {
        getOrgId().then((orgId) => {
          const rows = resolved.filter(u => prevUnits.find(prev => prev.id === u.id)?.status === "emergency").map((u) => mapUnitToRow(u, orgId));
          if (rows.length > 0) {
            supabase.from("units").upsert(rows).then(({ error }) => {
              if (error) console.error("Error resolving units status:", error);
            });
          }

          const logRow = mapLogToRow({
            id: "",
            timestamp: new Date().toISOString(),
            message: "All emergency conditions resolved by operator authority",
            level: "warning",
          }, orgId, "emergency_resolve");
          supabase.from("ops_events").insert(logRow).then();
        });
      }

      return resolved;
    });
  };

  const resetToDefaults = () => {
    setUnits([...mockUnits]);
    setJobs([...mockJobs]);
    setLogs([]);
    setAlarmCount(mockUnits.filter((u) => u.status === "emergency").length);
    logSerialRef.current = 1;
    addLogEntry("Simulation states restored to default seed values", "info");
  };

  const updateUnitStatus = (unitId: string, status: UnitStatus) => {
    setUnits((prev) =>
      prev.map((u) => {
        if (u.id === unitId) {
          const oldStatus = u.status;
          if (oldStatus === "emergency" && status !== "emergency") {
            setAlarmCount((c) => Math.max(0, c - 1));
          } else if (oldStatus !== "emergency" && status === "emergency") {
            setAlarmCount((c) => c + 1);
          }

          const updatedUnit = { ...u, status, lastUpdated: new Date().toISOString() };
          const logMsg = `Unit ${u.plate} status override: ${oldStatus.toUpperCase()} → ${status.toUpperCase()}`;
          addLogEntry(logMsg, status === "emergency" ? "critical" : "info");

          // WRITER: Write unit status override to DB
          if (isSupabaseConfigured) {
            getOrgId().then((orgId) => {
              const unitRow = mapUnitToRow(updatedUnit, orgId);
              supabase.from("units").upsert(unitRow).then(({ error }) => {
                if (error) console.error("Error upserting unit override:", error);
              });

              const logRow = mapLogToRow({
                id: "",
                timestamp: new Date().toISOString(),
                message: logMsg,
                level: status === "emergency" ? "critical" : "info",
              }, orgId, "status_override");
              supabase.from("ops_events").insert(logRow).then();
            });
          }

          return updatedUnit;
        }
        return u;
      })
    );
  };

  const updateJobStatus = (jobId: string, status: JobStatus) => {
    setJobs((prev) =>
      prev.map((j) => {
        if (j.id === jobId) {
          const updatedJob = { ...j, status };
          const logMsg = `Job ${j.id} status update: ${j.status.toUpperCase()} → ${status.toUpperCase()}`;
          addLogEntry(logMsg, "info");

          // WRITER: Write job status update to DB
          if (isSupabaseConfigured) {
            getOrgId().then((orgId) => {
              const jobRow = mapJobToRow(updatedJob, orgId, unitsRef.current);
              supabase.from("jobs").upsert(jobRow).then(({ error }) => {
                if (error) console.error("Error upserting job update:", error);
              });

              const logRow = mapLogToRow({
                id: "",
                timestamp: new Date().toISOString(),
                message: logMsg,
                level: "info",
              }, orgId, "job_status_update");
              supabase.from("ops_events").insert(logRow).then();
            });
          }

          return updatedJob;
        }
        return j;
      })
    );
  };

  // Manual unit registration (operator adds a new vehicle from /registry).
  // Writes through the same data layer as the tick: org-scoped upsert keyed by
  // (org_id, code) so it appears in every panel and on the map via Realtime.
  const createUnit = async (input: NewUnitInput): Promise<CreateUnitResult> => {
    // Auto-generate the next U-1xx code from the highest existing code.
    const maxNum = unitsRef.current.reduce((m, u) => {
      const n = parseInt(u.id.replace(/\D/g, ""), 10);
      return Number.isFinite(n) ? Math.max(m, n) : m;
    }, 100);
    const newCode = `U-${maxNum + 1}`;

    const newUnit: Unit = {
      id: newCode,
      status: "available",
      name: input.name.trim(),
      plate: input.plate.trim(),
      type: input.type.trim(),
      location: { lat: input.location.lat, lng: input.location.lng },
      lastUpdated: new Date().toISOString(),
      bearing: 0,
    };

    const logMsg = `New unit ${newCode} (${newUnit.plate} · ${newUnit.name}) registered and deployed`;

    // WRITER: persist to DB first so we can surface insert errors to the operator.
    if (isSupabaseConfigured) {
      try {
        const orgId = await getOrgId();
        const row = mapUnitToRow(newUnit, orgId);
        const { data, error } = await supabase
          .from("units")
          .upsert(row, { onConflict: "org_id,code" })
          .select("id")
          .single();

        if (error) {
          console.error("Error creating unit:", error);
          return { ok: false, error: error.message };
        }

        // Reconcile the DB-generated UUID back into local state so subsequent
        // tick upserts (keyed by primary id) match this row instead of colliding.
        const dbId = data?.id as string | undefined;
        setUnits((prev) => [...prev, { ...newUnit, dbId }]);
        unitsRef.current = [...unitsRef.current, { ...newUnit, dbId }];

        addLogEntry(logMsg, "info");
        supabase
          .from("ops_events")
          .insert(
            mapLogToRow(
              { id: "", timestamp: new Date().toISOString(), message: logMsg, level: "info" },
              orgId,
              "unit_created"
            )
          )
          .then();

        return { ok: true, code: newCode };
      } catch (err) {
        console.error("createUnit failed:", err);
        return { ok: false, error: err instanceof Error ? err.message : "Unknown error" };
      }
    }

    // LOCAL fallback: no DB, just add to in-memory simulation state.
    setUnits((prev) => [...prev, newUnit]);
    unitsRef.current = [...unitsRef.current, newUnit];
    addLogEntry(logMsg, "info");
    return { ok: true, code: newCode };
  };

  // Helper coordinate geometries
  const computeBearing = (lat1: number, lng1: number, lat2: number, lng2: number) => {
    const dLng = lng2 - lng1;
    const dLat = lat2 - lat1;
    let b = Math.atan2(dLng, dLat) * (180 / Math.PI);
    if (b < 0) b += 360;
    return Math.round(b);
  };

  const computeDistance = (lat1: number, lng1: number, lat2: number, lng2: number) => {
    return Math.sqrt((lat2 - lat1) ** 2 + (lng2 - lng1) ** 2);
  };

  // Main simulation tick loop: runs once per second (1000ms)
  // Scaling coordinate displacements based on speed multiplier to avoid database writes flooding.
  useEffect(() => {
    const interval = setInterval(() => {
      // Return early if paused, if another tab is the leader, or if no session
      // exists (Phase 2b: the writer only runs while an operator is signed in).
      if (isPausedRef.current || !isLeaderRef.current || !hasSessionRef.current) return;

      const activeSpeed = simSpeedRef.current;
      const currentUnits = unitsRef.current;
      const currentJobs = jobsRef.current;

      let unitsChanged = false;
      const nextUnits = currentUnits.map((unit) => {
        if (unit.status === "offline") return unit;

        const activeJob = currentJobs.find(
          (j) =>
            j.unitId === unit.id &&
            (j.status === "assigned" || j.status === "in_progress")
        );

        if (activeJob) {
          unitsChanged = true;
          let targetCoords = activeJob.pickupCoords;
          if (activeJob.status === "in_progress") {
            targetCoords = activeJob.dropoffCoords;
          }

          const dist = computeDistance(
            unit.location.lat,
            unit.location.lng,
            targetCoords.lat,
            targetCoords.lng
          );

          if (dist < 0.001) {
            // Transitions triggered locally, wrote details inside setJobs callbacks below
            if (activeJob.status === "assigned") {
              setTimeout(() => {
                const logMsg = `Job ${activeJob.id}: Unit ${unit.plate} picked up passenger. In transit to destination.`;
                addLogEntry(logMsg, "info");

                const updatedJob: Job = { ...activeJob, status: "in_progress" as const, elapsedSeconds: 0 };
                setJobs((prev) => prev.map((j) => (j.id === activeJob.id ? updatedJob : j)));

                // WRITER: Write transition to DB
                if (isSupabaseConfigured) {
                  getOrgId().then((orgId) => {
                    const jobRow = mapJobToRow(updatedJob, orgId, currentUnits);
                    supabase.from("jobs").upsert(jobRow).then();

                    const logRow = mapLogToRow({
                      id: "",
                      timestamp: new Date().toISOString(),
                      message: logMsg,
                      level: "info",
                    }, orgId, "passenger_pickup");
                    supabase.from("ops_events").insert(logRow).then();
                  });
                }
              }, 0);
            } else {
              setTimeout(() => {
                const logMsg = `Job ${activeJob.id}: Completed successfully by ${unit.plate}. Fare: £${activeJob.price.toFixed(2)}`;
                addLogEntry(logMsg, "info");

                const completedJob: Job = { ...activeJob, status: "completed" as const, etaMinutes: 0 };
                const availableUnit: Unit = { ...unit, status: "available" as const, lastUpdated: new Date().toISOString() };

                setJobs((prev) => prev.map((j) => (j.id === activeJob.id ? completedJob : j)));
                setUnits((prev) => prev.map((u) => (u.id === unit.id ? availableUnit : u)));

                // WRITER: Write transition to DB
                if (isSupabaseConfigured) {
                  getOrgId().then((orgId) => {
                    const jobRow = mapJobToRow(completedJob, orgId, currentUnits);
                    supabase.from("jobs").upsert(jobRow).then();

                    const unitRow = mapUnitToRow(availableUnit, orgId);
                    supabase.from("units").upsert(unitRow).then();

                    const logRow = mapLogToRow({
                      id: "",
                      timestamp: new Date().toISOString(),
                      message: logMsg,
                      level: "info",
                    }, orgId, "job_complete");
                    supabase.from("ops_events").insert(logRow).then();
                  });
                }
              }, 0);
            }
            return unit;
          }

          const targetBearing = computeBearing(
            unit.location.lat,
            unit.location.lng,
            targetCoords.lat,
            targetCoords.lng
          );

          const rad = (targetBearing * Math.PI) / 180;
          // Scale coordinate step by speed ratio
          const baseStep = 0.0005 + (Math.random() - 0.5) * 0.0001; // ~2 min per leg at 1x (was ~8 min → queue starved)
          const speedStep = baseStep * activeSpeed;

          const nextLat = unit.location.lat + Math.cos(rad) * speedStep;
          const nextLng = unit.location.lng + Math.sin(rad) * speedStep;

          return {
            ...unit,
            location: { lat: nextLat, lng: nextLng },
            bearing: targetBearing,
            lastUpdated: new Date().toISOString(),
          };
        } else if (unit.status === "available") {
          // Available units drift toward the NEAREST base and idle there with a
          // small per-unit cluster offset so they ring the rank instead of stacking.
          const basesList = basesRef.current;
          if (basesList.length === 0) return unit;

          let nearest = basesList[0];
          let nearestDist = computeDistance(
            unit.location.lat, unit.location.lng,
            nearest.location.lat, nearest.location.lng
          );
          for (const b of basesList) {
            const d = computeDistance(unit.location.lat, unit.location.lng, b.location.lat, b.location.lng);
            if (d < nearestDist) { nearestDist = d; nearest = b; }
          }

          // Stable offset from the unit code so each car parks at its own spot.
          const hash = unit.id.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
          const angle = (hash % 360) * (Math.PI / 180);
          const ringRadius = 0.0009; // ~100m
          const targetLat = nearest.location.lat + Math.cos(angle) * ringRadius;
          const targetLng = nearest.location.lng + Math.sin(angle) * ringRadius;

          const distToTarget = computeDistance(unit.location.lat, unit.location.lng, targetLat, targetLng);
          if (distToTarget < 0.0004) {
            return unit; // Idling at the rank — no movement.
          }

          unitsChanged = true;
          const bearingToBase = computeBearing(unit.location.lat, unit.location.lng, targetLat, targetLng);
          const rad = (bearingToBase * Math.PI) / 180;
          const step = Math.min(distToTarget, 0.0004 * activeSpeed);

          return {
            ...unit,
            location: {
              lat: unit.location.lat + Math.cos(rad) * step,
              lng: unit.location.lng + Math.sin(rad) * step,
            },
            bearing: bearingToBase,
            lastUpdated: new Date().toISOString(),
          };
        }

        return unit;
      });

      // Update state locally
      if (unitsChanged) {
        setUnits(nextUnits);

        // WRITER: Batch update shifted unit positions to DB (max 1 write per second)
        if (isSupabaseConfigured) {
          getOrgId().then((orgId) => {
            const movedUnits = nextUnits.filter((u) => u.status !== "offline");
            if (movedUnits.length > 0) {
              const rows = movedUnits.map((u) => mapUnitToRow(u, orgId));
              supabase.from("units").upsert(rows).then(({ error }) => {
                if (error) console.error("Error batch-upserting units coordinates:", error);
              });
            }
          });
        }
      }

      // Increment elapsed ticks on jobs
      setJobs((prevJobs) => {
        return prevJobs.map((job) => {
          if (job.status === "incoming" || job.status === "assigned" || job.status === "in_progress") {
            return {
              ...job,
              elapsedSeconds: (job.elapsedSeconds || 0) + 1,
            };
          }
          return job;
        });
      });

      // 3. Auto Dispatch incoming requests (aggressive: queue must drain fast)
      if (Math.random() < 0.35) {
        const firstIncoming = currentJobs.find((j) => j.status === "incoming");
        if (firstIncoming) {
          const availables = nextUnits.filter((u) => u.status === "available");
          if (availables.length > 0) {
            let closestUnit = availables[0];
            let minDist = computeDistance(
              closestUnit.location.lat,
              closestUnit.location.lng,
              firstIncoming.pickupCoords.lat,
              firstIncoming.pickupCoords.lng
            );

            availables.forEach((u) => {
              const d = computeDistance(
                u.location.lat,
                u.location.lng,
                firstIncoming.pickupCoords.lat,
                firstIncoming.pickupCoords.lng
              );
              if (d < minDist) {
                minDist = d;
                closestUnit = u;
              }
            });

            const logMsg = `Job ${firstIncoming.id} auto-dispatched to unit ${closestUnit.plate} (${closestUnit.name}). Dist: ${(minDist * 100).toFixed(1)}km`;
            addLogEntry(logMsg, "info");

            const updatedJob: Job = {
              ...firstIncoming,
              status: "assigned" as const,
              unitId: closestUnit.id,
              etaMinutes: Math.max(3, Math.round(minDist * 400)),
            };

            const assignedUnit: Unit = { ...closestUnit, status: "on_job" as const };

            setJobs((prev) => prev.map((j) => (j.id === firstIncoming.id ? updatedJob : j)));
            setUnits((prev) => prev.map((u) => (u.id === closestUnit.id ? assignedUnit : u)));

            // WRITER: Write auto-dispatch to DB
            if (isSupabaseConfigured) {
              getOrgId().then((orgId) => {
                const jobRow = mapJobToRow(updatedJob, orgId, nextUnits);
                supabase.from("jobs").upsert(jobRow).then();

                const unitRow = mapUnitToRow(assignedUnit, orgId);
                supabase.from("units").upsert(unitRow).then();

                const logRow = mapLogToRow({
                  id: "",
                  timestamp: new Date().toISOString(),
                  message: logMsg,
                  level: "info",
                }, orgId, "job_dispatch");
                supabase.from("ops_events").insert(logRow).then();
              });
            }
          }
        }
      }

      // 4. Generate new incoming booking request — CAPPED: never flood the queue
      const incomingCount = currentJobs.filter((j) => j.status === "incoming").length;
      if (Math.random() < 0.04 && incomingCount < 5) {
        const pickupPreset = ADDR_PRESETS[Math.floor(Math.random() * ADDR_PRESETS.length)];
        let dropoffPreset = ADDR_PRESETS[Math.floor(Math.random() * ADDR_PRESETS.length)];
        while (dropoffPreset.pickup === pickupPreset.pickup) {
          dropoffPreset = ADDR_PRESETS[Math.floor(Math.random() * ADDR_PRESETS.length)];
        }

        const newJobId = `TX-${jobSerialRef.current++}`;
        const newJob: Job = {
          id: newJobId,
          status: "incoming",
          pickup: pickupPreset.pickup,
          dropoff: dropoffPreset.pickup,
          price: Math.round(15 + Math.random() * 50),
          passengerName: PASSENGER_PRESETS[Math.floor(Math.random() * PASSENGER_PRESETS.length)],
          passengerPhone: `+44 7700 900${Math.floor(100 + Math.random() * 900)}`,
          createdAt: new Date().toISOString(),
          elapsedSeconds: 0,
          pickupCoords: { lat: pickupPreset.lat, lng: pickupPreset.lng },
          dropoffCoords: { lat: dropoffPreset.lat, lng: dropoffPreset.lng },
        };

        const logMsg = `New incoming booking request: ${newJobId} (${newJob.pickup.split(",")[0]} → ${newJob.dropoff.split(",")[0]})`;
        addLogEntry(logMsg, "info");

        setJobs((prev) => [newJob, ...prev].slice(0, 50));

        // WRITER: Write new job request to DB
        if (isSupabaseConfigured) {
          getOrgId().then((orgId) => {
            const jobRow = mapJobToRow(newJob, orgId, nextUnits);
            supabase.from("jobs").upsert(jobRow).then();

            const logRow = mapLogToRow({
              id: "",
              timestamp: new Date().toISOString(),
              message: logMsg,
              level: "info",
            }, orgId, "new_incoming_job");
            supabase.from("ops_events").insert(logRow).then();
          });
        }
      }

    }, 1000);

    return () => clearInterval(interval);
  }, []);

  return (
    <SimulationContext.Provider
      value={{
        units,
        jobs,
        logs,
        bases,
        alarmCount,
        isPaused,
        simSpeed,
        setSimSpeed,
        togglePause,
        triggerEmergencyAlarm,
        resolveAllAlarms,
        resetToDefaults,
        updateUnitStatus,
        updateJobStatus,
        addLogEntry,
        createUnit,
      }}
    >
      {children}
    </SimulationContext.Provider>
  );
}
