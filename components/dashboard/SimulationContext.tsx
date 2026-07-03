"use client";

import React, { createContext, useContext, useState, useEffect, useRef } from "react";
import { Unit, Job, SystemLog, UnitStatus, JobStatus } from "@/lib/types";
import { mockUnits, mockJobs } from "@/lib/mock-data";

interface SimulationContextType {
  units: Unit[];
  jobs: Job[];
  logs: SystemLog[];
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
  const [units, setUnits] = useState<Unit[]>(() => [...mockUnits]);
  const [jobs, setJobs] = useState<Job[]>(() => [...mockJobs]);
  const [logs, setLogs] = useState<SystemLog[]>([]);
  const [alarmCount, setAlarmCount] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [simSpeed, setSimSpeed] = useState<1 | 2 | 5 | 10>(1);

  const logSerialRef = useRef(1);
  const jobSerialRef = useRef(2020);

  // Helper to add system logs
  const addLogEntry = (message: string, level: "info" | "warning" | "critical") => {
    const newLog: SystemLog = {
      id: `LOG-${logSerialRef.current++}`,
      timestamp: new Date().toISOString(),
      message,
      level,
    };
    setLogs((prev) => [newLog, ...prev].slice(0, 100)); // Cap logs at 100 items
  };

  // Seed initial logs
  useEffect(() => {
    addLogEntry("FleetOps Core Telemetry Engine online", "info");
    addLogEntry("Awaiting operator instructions...", "info");
    
    // Check initial mock units emergency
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
    setUnits((prevUnits) => {
      // Find candidate unit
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

      addLogEntry(`ALERT: Unit ${target.plate} (${target.name}) triggered emergency button!`, "critical");
      setAlarmCount((prev) => prev + 1);

      return prevUnits.map((u) => (u.id === target?.id ? { ...u, status: "emergency" as const } : u));
    });
  };

  const resolveAllAlarms = () => {
    setUnits((prevUnits) => {
      const resolved = prevUnits.map((u) =>
        u.status === "emergency" ? { ...u, status: "available" as const, lastUpdated: new Date().toISOString() } : u
      );
      return resolved;
    });
    setAlarmCount(0);
    addLogEntry("All emergency alert alarms resolved by command override", "warning");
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
          
          addLogEntry(`Unit ${u.plate} status override: ${oldStatus.toUpperCase()} → ${status.toUpperCase()}`, status === "emergency" ? "critical" : "info");
          return { ...u, status, lastUpdated: new Date().toISOString() };
        }
        return u;
      })
    );
  };

  const updateJobStatus = (jobId: string, status: JobStatus) => {
    setJobs((prev) =>
      prev.map((j) => {
        if (j.id === jobId) {
          addLogEntry(`Job ${j.id} status update: ${j.status.toUpperCase()} → ${status.toUpperCase()}`, "info");
          return { ...j, status };
        }
        return j;
      })
    );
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

  // Main simulation tick loop
  useEffect(() => {
    if (isPaused) return;

    // Define tick rate: speed 1x = 1000ms, 2x = 500ms, 5x = 200ms, 10x = 100ms
    const intervalTime = 1000 / simSpeed;
    let tickCount = 0;

    const interval = setInterval(() => {
      tickCount++;

      // 1. Move units & update job details
      setUnits((prevUnits) => {
        return prevUnits.map((unit) => {
          // Skip offline units
          if (unit.status === "offline") return unit;

          // Find active job assigned to this unit
          const activeJob = jobs.find(
            (j) =>
              j.unitId === unit.id &&
              (j.status === "assigned" || j.status === "in_progress")
          );

          if (activeJob) {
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

            // Transition thresholds
            if (dist < 0.001) {
              if (activeJob.status === "assigned") {
                // Arrived at pickup -> pick up passenger
                setTimeout(() => {
                  setJobs((prevJobs) =>
                    prevJobs.map((j) =>
                      j.id === activeJob.id ? { ...j, status: "in_progress" as const, elapsedSeconds: 0 } : j
                    )
                  );
                  addLogEntry(`Job ${activeJob.id}: Unit ${unit.plate} picked up passenger. In transit to destination.`, "info");
                }, 0);
              } else {
                // Arrived at dropoff -> complete job
                setTimeout(() => {
                  setJobs((prevJobs) =>
                    prevJobs.map((j) =>
                      j.id === activeJob.id ? { ...j, status: "completed" as const, etaMinutes: 0 } : j
                    )
                  );
                  setUnits((prevU) =>
                    prevU.map((u) =>
                      u.id === unit.id ? { ...u, status: "available" as const, lastUpdated: new Date().toISOString() } : u
                    )
                  );
                  addLogEntry(`Job ${activeJob.id}: Completed successfully by ${unit.plate}. Fare: £${activeJob.price.toFixed(2)}`, "info");
                }, 0);
              }
              return unit;
            }

            // Adjust bearing towards target point
            const targetBearing = computeBearing(
              unit.location.lat,
              unit.location.lng,
              targetCoords.lat,
              targetCoords.lng
            );

            // Move unit location towards target along calculated bearing (with 0.00008 lat/lng degrees drift per tick)
            const rad = (targetBearing * Math.PI) / 180;
            const step = 0.0001 + (Math.random() - 0.5) * 0.00004; // realistic speed variation

            const nextLat = unit.location.lat + Math.cos(rad) * step;
            const nextLng = unit.location.lng + Math.sin(rad) * step;

            return {
              ...unit,
              location: { lat: nextLat, lng: nextLng },
              bearing: targetBearing,
              lastUpdated: new Date().toISOString(),
            };
          } else if (unit.status === "available") {
            // Idle wandering coordinate drift (just simulation filler)
            const driftRad = (unit.bearing * Math.PI) / 180;
            const nextLat = unit.location.lat + Math.cos(driftRad) * 0.00001;
            const nextLng = unit.location.lng + Math.sin(driftRad) * 0.00001;
            
            // Randomly steer bearing occasionally
            let nextBearing = unit.bearing;
            if (Math.random() < 0.08) {
              nextBearing = (unit.bearing + Math.round((Math.random() - 0.5) * 45)) % 360;
              if (nextBearing < 0) nextBearing += 360;
            }

            return {
              ...unit,
              location: { lat: nextLat, lng: nextLng },
              bearing: nextBearing,
            };
          }

          return unit;
        });
      });

      // 2. Increment active job elapsed counters & decrement ETAs
      setJobs((prevJobs) => {
        return prevJobs.map((job) => {
          if (job.status === "incoming" || job.status === "assigned" || job.status === "in_progress") {
            const nextSeconds = (job.elapsedSeconds || 0) + 1;
            
            let nextEta = job.etaMinutes;
            // Every 10 ticks, decrement ETA if above 1
            if (tickCount % 10 === 0 && job.etaMinutes && job.etaMinutes > 1) {
              nextEta = job.etaMinutes - 1;
            }

            return {
              ...job,
              elapsedSeconds: nextSeconds,
              etaMinutes: nextEta,
            };
          }
          return job;
        });
      });

      // 3. Auto Dispatch incoming requests (every 6 ticks)
      if (tickCount % 6 === 0) {
        setJobs((prevJobs) => {
          const firstIncoming = prevJobs.find((j) => j.status === "incoming");
          if (!firstIncoming) return prevJobs;

          // Find available units
          setUnits((prevUnits) => {
            const availables = prevUnits.filter((u) => u.status === "available");
            if (availables.length === 0) return prevUnits;

            // Pick closest available unit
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

            // Assign closest unit
            setTimeout(() => {
              setJobs((currJobs) =>
                currJobs.map((j) =>
                  j.id === firstIncoming.id
                    ? {
                        ...j,
                        status: "assigned" as const,
                        unitId: closestUnit.id,
                        etaMinutes: Math.max(3, Math.round(minDist * 400)), // dynamic ETA based on distance
                      }
                    : j
                )
              );
              addLogEntry(
                `Job ${firstIncoming.id} auto-dispatched to unit ${closestUnit.plate} (${closestUnit.name}). Dist: ${(minDist * 100).toFixed(1)}km`,
                "info"
              );
            }, 0);

            return prevUnits.map((u) =>
              u.id === closestUnit.id ? { ...u, status: "on_job" as const } : u
            );
          });

          return prevJobs;
        });
      }

      // 4. Generate new incoming booking request (every 18 ticks)
      if (tickCount % 18 === 0 && Math.random() < 0.8) {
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

        setJobs((prev) => [newJob, ...prev].slice(0, 50)); // cap total jobs at 50 to maintain memory/performance
        addLogEntry(`New incoming booking request: ${newJobId} (${newJob.pickup.split(",")[0]} → ${newJob.dropoff.split(",")[0]})`, "info");
      }
    }, intervalTime);

    return () => clearInterval(interval);
  }, [isPaused, simSpeed, jobs]);

  return (
    <SimulationContext.Provider
      value={{
        units,
        jobs,
        logs,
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
      }}
    >
      {children}
    </SimulationContext.Provider>
  );
}
