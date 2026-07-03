"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { Job, Unit } from "@/lib/types";
import { useSimulation } from "./SimulationContext";

export type QueueFilter = "all" | "active" | "archived" | "incoming" | "assigned" | "in_progress";
export type FleetFilter = "all" | "available" | "on_job" | "offline";

interface DispatchSelectionContextType {
  selectedJobId: string | null;
  selectedUnitId: string | null;
  activePanel: "queue" | "fleet";
  queueFilter: QueueFilter;
  queueSearch: string;
  fleetFilter: FleetFilter;
  fleetSearch: string;

  selectJob: (id: string | null) => void;
  selectUnit: (id: string | null) => void;
  setActivePanel: (panel: "queue" | "fleet") => void;
  setQueueFilter: (filter: QueueFilter) => void;
  setQueueSearch: (search: string) => void;
  setFleetFilter: (filter: FleetFilter) => void;
  setFleetSearch: (search: string) => void;
  clearSelection: () => void;
}

const DispatchSelectionContext = createContext<DispatchSelectionContextType | undefined>(undefined);

export function useDispatchSelection() {
  const context = useContext(DispatchSelectionContext);
  if (!context) {
    throw new Error("useDispatchSelection must be used within a DispatchSelectionProvider");
  }
  return context;
}

export function DispatchSelectionProvider({ children }: { children: React.ReactNode }) {
  const { jobs, units } = useSimulation();

  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);
  const [activePanel, setActivePanel] = useState<"queue" | "fleet">("queue");
  const [queueFilter, setQueueFilter] = useState<QueueFilter>("active");
  const [queueSearch, setQueueSearch] = useState("");
  const [fleetFilter, setFleetFilter] = useState<FleetFilter>("all");
  const [fleetSearch, setFleetSearch] = useState("");

  const clearSelection = () => {
    setSelectedJobId(null);
    setSelectedUnitId(null);
  };

  // Two-way selection sync: Job -> Unit
  const selectJob = (id: string | null) => {
    setSelectedJobId(id);
    if (id === null) {
      setSelectedUnitId(null);
      return;
    }
    const job = jobs.find((j) => j.id === id);
    if (job && job.unitId) {
      setSelectedUnitId(job.unitId);
    } else {
      setSelectedUnitId(null);
    }
  };

  // Two-way selection sync: Unit -> Job
  const selectUnit = (id: string | null) => {
    setSelectedUnitId(id);
    if (id === null) {
      setSelectedJobId(null);
      return;
    }
    const activeJob = jobs.find(
      (j) =>
        j.unitId === id &&
        (j.status === "incoming" || j.status === "assigned" || j.status === "in_progress")
    );
    if (activeJob) {
      setSelectedJobId(activeJob.id);
    } else {
      const anyJob = jobs.find((j) => j.unitId === id);
      setSelectedJobId(anyJob ? anyJob.id : null);
    }
  };

  // Calculate filtered lists for J/K traversal
  const getFilteredJobs = (): Job[] => {
    return jobs
      .filter((job) => {
        let matchesTab = true;
        if (queueFilter === "active") {
          matchesTab =
            job.status === "incoming" || job.status === "assigned" || job.status === "in_progress";
        } else if (queueFilter === "archived") {
          matchesTab = job.status === "completed" || job.status === "cancelled";
        } else if (queueFilter !== "all") {
          matchesTab = job.status === queueFilter;
        }

        const matchesSearch =
          job.id.toLowerCase().includes(queueSearch.toLowerCase()) ||
          job.pickup.toLowerCase().includes(queueSearch.toLowerCase()) ||
          job.dropoff.toLowerCase().includes(queueSearch.toLowerCase()) ||
          job.passengerName.toLowerCase().includes(queueSearch.toLowerCase()) ||
          (job.unitId && job.unitId.toLowerCase().includes(queueSearch.toLowerCase()));

        return matchesTab && matchesSearch;
      })
      .sort((a, b) => {
        const priority = { incoming: 0, assigned: 1, in_progress: 2, completed: 3, cancelled: 4 };
        return (priority[a.status] ?? 5) - (priority[b.status] ?? 5);
      });
  };

  const getFilteredUnits = (): Unit[] => {
    return units
      .filter((unit) => {
        let matchesTab = true;
        if (fleetFilter !== "all") {
          matchesTab = unit.status === fleetFilter;
        }

        const matchesSearch =
          unit.name.toLowerCase().includes(fleetSearch.toLowerCase()) ||
          unit.plate.toLowerCase().includes(fleetSearch.toLowerCase()) ||
          unit.id.toLowerCase().includes(fleetSearch.toLowerCase()) ||
          unit.type.toLowerCase().includes(fleetSearch.toLowerCase());

        return matchesTab && matchesSearch;
      })
      .sort((a, b) => {
        const priority = { emergency: 0, available: 1, on_job: 2, offline: 3 };
        return (priority[a.status] ?? 4) - (priority[b.status] ?? 4);
      });
  };

  // Move selection helpers
  const moveQueueSelection = (direction: number) => {
    const list = getFilteredJobs();
    if (list.length === 0) return;

    const currentIndex = list.findIndex((j) => j.id === selectedJobId);
    let nextIndex = 0;

    if (currentIndex !== -1) {
      nextIndex = currentIndex + direction;
      if (nextIndex < 0) nextIndex = list.length - 1;
      if (nextIndex >= list.length) nextIndex = 0;
    }

    selectJob(list[nextIndex].id);
  };

  const moveFleetSelection = (direction: number) => {
    const list = getFilteredUnits();
    if (list.length === 0) return;

    const currentIndex = list.findIndex((u) => u.id === selectedUnitId);
    let nextIndex = 0;

    if (currentIndex !== -1) {
      nextIndex = currentIndex + direction;
      if (nextIndex < 0) nextIndex = list.length - 1;
      if (nextIndex >= list.length) nextIndex = 0;
    }

    selectUnit(list[nextIndex].id);
  };

  // Setup keyboard listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore keybinds if typing in inputs/textareas
      if (
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "TEXTAREA" ||
        (document.activeElement as HTMLElement)?.isContentEditable
      ) {
        return;
      }

      const key = e.key.toLowerCase();

      if (e.key === "Escape") {
        e.preventDefault();
        clearSelection();
        return;
      }

      if (e.key === "Tab") {
        e.preventDefault();
        setActivePanel((prev) => (prev === "queue" ? "fleet" : "queue"));
        return;
      }

      // 1-4 for status filtering
      if (key === "1") {
        e.preventDefault();
        setQueueFilter("incoming");
        return;
      }
      if (key === "2") {
        e.preventDefault();
        setQueueFilter("assigned");
        return;
      }
      if (key === "3") {
        e.preventDefault();
        setQueueFilter("in_progress");
        return;
      }
      if (key === "4") {
        e.preventDefault();
        setQueueFilter("archived");
        return;
      }

      // J/K or Up/Down arrows
      if (key === "j" || e.key === "ArrowDown") {
        e.preventDefault();
        if (activePanel === "queue") {
          moveQueueSelection(1);
        } else {
          moveFleetSelection(1);
        }
        return;
      }

      if (key === "k" || e.key === "ArrowUp") {
        e.preventDefault();
        if (activePanel === "queue") {
          moveQueueSelection(-1);
        } else {
          moveFleetSelection(-1);
        }
        return;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    activePanel,
    queueFilter,
    queueSearch,
    fleetFilter,
    fleetSearch,
    selectedJobId,
    selectedUnitId,
    jobs,
    units,
  ]);

  return (
    <DispatchSelectionContext.Provider
      value={{
        selectedJobId,
        selectedUnitId,
        activePanel,
        queueFilter,
        queueSearch,
        fleetFilter,
        fleetSearch,
        selectJob,
        selectUnit,
        setActivePanel,
        setQueueFilter,
        setQueueSearch,
        setFleetFilter,
        setFleetSearch,
        clearSelection,
      }}
    >
      {children}
    </DispatchSelectionContext.Provider>
  );
}
