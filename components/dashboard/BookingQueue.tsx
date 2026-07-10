"use client";

import React, { useState, useEffect } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Search, ClipboardList, AlertTriangle } from "lucide-react";
import { Job, JobStatus } from "@/lib/types";
import { Badge } from "../ui/Badge";
import { formatCurrency, formatElapsed } from "@/lib/utils";
import { useDispatchSelection, QueueFilter } from "./DispatchSelectionContext";
import { cn } from "@/lib/utils";

interface BookingQueueProps {
  jobs: Job[];
}

export default function BookingQueue({ jobs }: BookingQueueProps) {
  const {
    selectedJobId,
    activePanel,
    queueFilter,
    queueSearch,
    selectJob,
    setActivePanel,
    setQueueFilter,
    setQueueSearch,
  } = useDispatchSelection();

  const [loading, setLoading] = useState(true);
  const shouldReduceMotion = useReducedMotion();

  // Live clock so waiting timers tick from createdAt (DB rows don't carry elapsed)
  const [nowTs, setNowTs] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNowTs(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  // Simulate brief initial load to demonstrate skeletons
  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 800);
    return () => clearTimeout(timer);
  }, []);

  // Filter jobs based on global context states
  const filteredJobs = jobs.filter((job) => {
    // Tab Filter
    let matchesTab = true;
    if (queueFilter === "active") {
      matchesTab =
        job.status === "incoming" || job.status === "assigned" || job.status === "in_progress";
    } else if (queueFilter === "archived") {
      matchesTab = job.status === "completed" || job.status === "cancelled";
    } else if (queueFilter !== "all") {
      // Micro filters (incoming, assigned, in_progress)
      matchesTab = job.status === queueFilter;
    }

    // Search Filter
    const matchesSearch =
      job.id.toLowerCase().includes(queueSearch.toLowerCase()) ||
      job.pickup.toLowerCase().includes(queueSearch.toLowerCase()) ||
      job.dropoff.toLowerCase().includes(queueSearch.toLowerCase()) ||
      job.passengerName.toLowerCase().includes(queueSearch.toLowerCase()) ||
      (job.unitId && job.unitId.toLowerCase().includes(queueSearch.toLowerCase()));

    return matchesTab && matchesSearch;
  });

  // Sort: incoming first, then assigned, then in_progress, then completed/cancelled
  const getJobStatusPriority = (status: JobStatus) => {
    switch (status) {
      case "incoming":
        return 0;
      case "assigned":
        return 1;
      case "in_progress":
        return 2;
      case "completed":
        return 3;
      case "cancelled":
        return 4;
      default:
        return 5;
    }
  };

  const sortedJobs = [...filteredJobs].sort(
    (a, b) => getJobStatusPriority(a.status) - getJobStatusPriority(b.status)
  );

  // Summary of active jobs
  const activeCount = jobs.filter(
    (j) => j.status === "incoming" || j.status === "assigned" || j.status === "in_progress"
  ).length;

  const handlePanelClick = () => {
    if (activePanel !== "queue") {
      setActivePanel("queue");
    }
  };

  return (
    <div
      onClick={handlePanelClick}
      className={cn(
        "w-full h-full bg-bg-panel border flex flex-col overflow-hidden transition-all duration-200 select-none",
        activePanel === "queue"
          ? "border-accent-active/50 shadow-active-glow-xs"
          : "border-border"
      )}
    >
      {/* Queue Header */}
      <div className="p-3 border-b border-border flex flex-col gap-2 bg-bg-panel shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <ClipboardList className="w-3.5 h-3.5 text-accent-active" />
            <h2 className="text-xs font-sans font-bold uppercase tracking-wider text-text-hi">
              Booking Queue
            </h2>
          </div>
          <div className="flex items-center gap-1.5">
            {activePanel === "queue" && (
              <span className="text-[8px] font-mono border border-accent-active/30 text-accent-active px-1 rounded-custom">
                KBD FOCUS
              </span>
            )}
            <span className="text-[10px] font-mono bg-accent-active/10 text-accent-active px-1.5 py-0.5 rounded-custom border border-accent-active/20 font-semibold">
              {activeCount} ACTIVE
            </span>
          </div>
        </div>

        {/* Search */}
        <div className="flex items-center gap-2 bg-bg-base border border-border px-2 py-1 rounded-custom">
          <Search className="w-3.5 h-3.5 text-text-lo" />
          <input
            type="text"
            value={queueSearch}
            onChange={(e) => setQueueSearch(e.target.value)}
            placeholder="Search bookings..."
            className="bg-transparent border-none text-[10px] text-text-hi placeholder-text-lo/40 focus:outline-none w-full font-sans"
          />
        </div>

        {/* Filters */}
        <div className="grid grid-cols-3 gap-1 border-t border-border/40 pt-1.5">
          {([
            { id: "all", label: "ALL" },
            { id: "active", label: "ACTIVE" },
            { id: "archived", label: "ARCHIVE" },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setQueueFilter(tab.id)}
              className={cn(
                "py-1 text-[8px] font-mono font-semibold tracking-wider uppercase border border-border rounded-custom transition-all cursor-pointer",
                queueFilter === tab.id
                  ? "bg-bg-elevated text-accent-active border-accent-active/40"
                  : "text-text-lo hover:text-text-hi hover:bg-bg-elevated/30"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Queue Rows container */}
      <div className="flex-1 overflow-y-auto min-h-0 bg-bg-base/20">
        {loading ? (
          <QueueSkeleton />
        ) : sortedJobs.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center p-4 text-center">
            <AlertTriangle className="w-5 h-5 text-text-lo/40 mb-1" />
            <p className="text-[10px] font-mono text-text-lo">NO BOOKINGS MATCH FILTER</p>
          </div>
        ) : (
          <div className="divide-y divide-border/20">
            {sortedJobs.map((job) => {
              const isSelected = selectedJobId === job.id;
              
              // Frame motion flash on mount using modern tokenized styling class
              const isNewRow = new Date(job.createdAt).getTime() > new Date().getTime() - 1000 * 60 * 5;

              return (
                <div
                  key={job.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    selectJob(job.id);
                    setActivePanel("queue");
                  }}
                  className={cn(
                    "flex items-center justify-between px-3 h-[34px] transition-colors relative cursor-pointer",
                    isSelected ? "bg-bg-elevated border-l-2 border-accent-active" : "hover:bg-bg-elevated/30 border-l-2 border-transparent",
                    isNewRow && !shouldReduceMotion && "row-flash-active"
                  )}
                >
                  {/* Left: Job Code & Address Path */}
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    {/* Monospace Job Code */}
                    <span className="font-mono text-[10px] font-bold text-text-hi shrink-0 w-16">
                      {job.id}
                    </span>

                    {/* Pickup -> Dropoff */}
                    <div className="flex items-center gap-1 text-[10px] truncate flex-1 min-w-0">
                      <span className="truncate text-text-hi font-medium max-w-[90px]" title={job.pickup}>
                        {job.pickup}
                      </span>
                      <span className="text-text-lo/30 px-0.5 shrink-0">→</span>
                      <span className="truncate text-text-lo max-w-[90px]" title={job.dropoff}>
                        {job.dropoff}
                      </span>
                    </div>
                  </div>

                  {/* Right: Assigned Unit & Status Badge & Times */}
                  <div className="flex items-center gap-2 px-1.5 shrink-0 ml-2">
                    {/* Assigned Unit */}
                    {job.unitId ? (
                      <span className="font-mono text-[9px] border border-accent-active/20 px-1 py-0.2 rounded-custom bg-accent-active/5 text-accent-active shrink-0">
                        {job.unitId}
                      </span>
                    ) : (
                      <span className="font-mono text-[9px] border border-border/40 px-1 py-0.2 rounded-custom text-text-lo/40 shrink-0 select-none">
                        --
                      </span>
                    )}

                    {/* ETA or Elapsed Time */}
                    <div className="w-14 text-right">
                      {job.status === "incoming" && (
                        <span className="font-mono text-[10px] font-bold text-accent-warning">
                          {formatElapsed(Math.max(0, Math.floor((nowTs - new Date(job.createdAt).getTime()) / 1000)))}
                        </span>
                      )}
                      {job.status === "assigned" && job.etaMinutes !== undefined && (
                        <span className="font-mono text-[10px] font-bold text-accent-active">
                          {job.etaMinutes}M ETA
                        </span>
                      )}
                      {job.status === "in_progress" && job.etaMinutes !== undefined && (
                        <span className="font-mono text-[10px] font-bold text-accent-active">
                          {job.etaMinutes}M REM
                        </span>
                      )}
                      {job.status === "completed" && (
                        <span className="font-mono text-[9px] text-accent-available">
                          {formatCurrency(job.price)}
                        </span>
                      )}
                      {job.status === "cancelled" && (
                        <span className="font-mono text-[9px] text-accent-critical/55 line-through">
                          {formatCurrency(job.price)}
                        </span>
                      )}
                    </div>

                    {/* Status Badge */}
                    <Badge status={job.status} className="w-[78px] text-center justify-center shrink-0" />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// Queue list loading skeleton matching row metrics
function QueueSkeleton() {
  return (
    <div className="divide-y divide-border/10 animate-pulse">
      {Array.from({ length: 12 }).map((_, i) => (
        <div key={i} className="flex items-center justify-between px-3 h-[34px] bg-bg-base/10">
          <div className="flex items-center gap-2 flex-1">
            <div className="h-3 w-12 bg-bg-elevated rounded-custom" />
            <div className="h-2.5 w-40 bg-bg-elevated rounded-custom opacity-70" />
          </div>
          <div className="flex items-center gap-3">
            <div className="h-3.5 w-8 bg-bg-elevated rounded-custom" />
            <div className="h-3.5 w-12 bg-bg-elevated rounded-custom" />
            <div className="h-4 w-16 bg-bg-elevated rounded-custom" />
          </div>
        </div>
      ))}
    </div>
  );
}
