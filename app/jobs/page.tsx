"use client";

import React, { useState } from "react";
import { useSimulation } from "@/components/dashboard/SimulationContext";
import { Badge } from "@/components/ui/Badge";
import { formatCurrency, formatElapsed } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Job, JobStatus } from "@/lib/types";
import { Search, Download, ArrowUpDown, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

type SortField = "id" | "status" | "pickup" | "dropoff" | "unitId" | "price" | "elapsedSeconds";
type SortOrder = "asc" | "desc";

export default function JobsPage() {
  const { jobs, units } = useSimulation();

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<JobStatus | "all">("all");
  const [sortField, setSortField] = useState<SortField>("id");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");

  // Sorting handlers
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortOrder("asc");
    }
  };

  // Filter items
  const filteredJobs = jobs.filter((job) => {
    const matchesStatus = statusFilter === "all" || job.status === statusFilter;
    const matchesQuery =
      job.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      job.pickup.toLowerCase().includes(searchQuery.toLowerCase()) ||
      job.dropoff.toLowerCase().includes(searchQuery.toLowerCase()) ||
      job.passengerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (job.unitId && job.unitId.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesStatus && matchesQuery;
  });

  // Sort items
  const sortedJobs = [...filteredJobs].sort((a, b) => {
    let valA: any = a[sortField] ?? "";
    let valB: any = b[sortField] ?? "";

    if (sortField === "unitId") {
      // Resolve unit plate if possible
      const unitA = units.find((u) => u.id === a.unitId);
      const unitB = units.find((u) => u.id === b.unitId);
      valA = unitA ? unitA.plate : "";
      valB = unitB ? unitB.plate : "";
    }

    if (typeof valA === "string") {
      return sortOrder === "asc"
        ? valA.localeCompare(valB)
        : valB.localeCompare(valA);
    } else {
      return sortOrder === "asc" ? valA - valB : valB - valA;
    }
  });

  // Export current list as CSV
  const exportToCSV = () => {
    const headers = ["Job ID", "Status", "Pickup Address", "Dropoff Address", "Passenger", "Unit Plate", "Fare (GBP)", "Elapsed (s)"];
    const rows = sortedJobs.map((job) => {
      const unit = units.find((u) => u.id === job.unitId);
      return [
        job.id,
        job.status.toUpperCase(),
        `"${job.pickup.replace(/"/g, '""')}"`,
        `"${job.dropoff.replace(/"/g, '""')}"`,
        `"${job.passengerName}"`,
        unit ? unit.plate : "UNASSIGNED",
        job.price,
        job.elapsedSeconds || 0,
      ];
    });

    const csvContent = [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `fleetops_bookings_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const statusFilters: (JobStatus | "all")[] = ["all", "incoming", "assigned", "in_progress", "completed", "cancelled"];

  return (
    <main className="flex-1 p-3 bg-bg-base overflow-hidden flex flex-col h-full min-h-0 select-none">
      {/* Control Actions Header */}
      <div className="bg-bg-panel border border-border p-3 flex flex-col md:flex-row md:items-center justify-between gap-3 shrink-0 rounded-custom mb-2">
        {/* Search & Filter chips */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-64">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-lo/50" />
            <input
              type="text"
              placeholder="Search by ID, address, passenger..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-8 pl-8 pr-3 text-xs bg-bg-base border border-border rounded-sm focus:outline-none focus:border-accent-active text-text-hi placeholder:text-text-lo/40"
            />
          </div>

          {/* Status filtering row */}
          <div className="flex items-center gap-1 bg-bg-base p-0.5 border border-border rounded-sm overflow-x-auto">
            {statusFilters.map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={cn(
                  "px-2 py-1 text-[9px] font-mono uppercase tracking-wider font-bold rounded-sm border transition-colors cursor-pointer whitespace-nowrap",
                  statusFilter === s
                    ? "bg-bg-panel border-border text-accent-active shadow-sm"
                    : "border-transparent text-text-lo hover:text-text-hi"
                )}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* CSV download button */}
        <Button
          variant="secondary"
          size="sm"
          onClick={exportToCSV}
          className="gap-1 flex items-center h-8 font-sans font-medium text-xs self-start md:self-auto"
        >
          <Download className="w-3.5 h-3.5" />
          <span>EXPORT CSV</span>
        </Button>
      </div>

      {/* Grid container holding the main table */}
      <div className="flex-1 bg-bg-panel border border-border rounded-custom overflow-hidden flex flex-col min-h-0">
        <div className="flex-1 overflow-auto scrollbar-thin">
          <table className="w-full border-collapse text-left text-xs font-sans">
            <thead className="bg-bg-elevated/45 border-b border-border sticky top-0 font-mono text-[9px] text-text-lo tracking-wider uppercase select-none z-10">
              <tr>
                <th className="p-3 cursor-pointer hover:text-text-hi transition-colors w-24" onClick={() => handleSort("id")}>
                  <div className="flex items-center gap-1">
                    <span>ID</span>
                    <ArrowUpDown className="w-3 h-3 text-text-lo/40" />
                  </div>
                </th>
                <th className="p-3 cursor-pointer hover:text-text-hi transition-colors w-28" onClick={() => handleSort("status")}>
                  <div className="flex items-center gap-1">
                    <span>STATUS</span>
                    <ArrowUpDown className="w-3 h-3 text-text-lo/40" />
                  </div>
                </th>
                <th className="p-3 cursor-pointer hover:text-text-hi transition-colors" onClick={() => handleSort("pickup")}>
                  <div className="flex items-center gap-1">
                    <span>PICKUP ADDRESS</span>
                    <ArrowUpDown className="w-3 h-3 text-text-lo/40" />
                  </div>
                </th>
                <th className="p-3 cursor-pointer hover:text-text-hi transition-colors" onClick={() => handleSort("dropoff")}>
                  <div className="flex items-center gap-1">
                    <span>DROPOFF ADDRESS</span>
                    <ArrowUpDown className="w-3 h-3 text-text-lo/40" />
                  </div>
                </th>
                <th className="p-3 cursor-pointer hover:text-text-hi transition-colors w-32" onClick={() => handleSort("unitId")}>
                  <div className="flex items-center gap-1">
                    <span>UNIT ASSIGNED</span>
                    <ArrowUpDown className="w-3 h-3 text-text-lo/40" />
                  </div>
                </th>
                <th className="p-3 cursor-pointer hover:text-text-hi transition-colors w-24 text-right" onClick={() => handleSort("price")}>
                  <div className="flex items-center justify-end gap-1">
                    <span>PRICE</span>
                    <ArrowUpDown className="w-3 h-3 text-text-lo/40" />
                  </div>
                </th>
                <th className="p-3 cursor-pointer hover:text-text-hi transition-colors w-28 text-right" onClick={() => handleSort("elapsedSeconds")}>
                  <div className="flex items-center justify-end gap-1">
                    <span>TIME / ETA</span>
                    <ArrowUpDown className="w-3 h-3 text-text-lo/40" />
                  </div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40 text-text-hi">
              {sortedJobs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center font-mono text-[10px] text-text-lo/40 italic">
                    NO BOOKINGS RECORDED MATCHING THE CURRENT SEARCH METRIC
                  </td>
                </tr>
              ) : (
                sortedJobs.map((job) => {
                  const assignedUnit = units.find((u) => u.id === job.unitId);
                  const isEmergency = job.status === "in_progress" && assignedUnit?.status === "emergency";

                  return (
                    <tr
                      key={job.id}
                      className={cn(
                        "hover:bg-bg-elevated/20 transition-colors group",
                        isEmergency && "bg-accent-critical/5 text-accent-critical"
                      )}
                    >
                      <td className="p-3 font-mono font-bold text-accent-active select-all">
                        {job.id}
                      </td>
                      <td className="p-3">
                        <Badge status={job.status} />
                      </td>
                      <td className="p-3 font-medium max-w-sm truncate" title={job.pickup}>
                        {job.pickup}
                      </td>
                      <td className="p-3 font-medium max-w-sm truncate" title={job.dropoff}>
                        {job.dropoff}
                      </td>
                      <td className="p-3 font-mono text-[11px]">
                        {assignedUnit ? (
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-text-hi">{assignedUnit.plate}</span>
                            <span className="text-text-lo/30">•</span>
                            <span className="text-text-lo truncate w-20 text-[10px]" title={assignedUnit.name}>
                              {assignedUnit.name.split(" ")[0]}
                            </span>
                          </div>
                        ) : (
                          <span className="text-text-lo/35 italic">Unassigned</span>
                        )}
                      </td>
                      <td className="p-3 text-right font-mono font-semibold text-accent-available">
                        {formatCurrency(job.price)}
                      </td>
                      <td className="p-3 text-right font-mono text-[10px] text-text-lo">
                        {job.status === "in_progress" ? (
                          <span className="text-accent-active font-semibold">
                            ACTIVE ({formatElapsed(job.elapsedSeconds || 0)})
                          </span>
                        ) : job.status === "assigned" ? (
                          <span className="text-accent-warning font-semibold">
                            ETA {job.etaMinutes || 3}M
                          </span>
                        ) : job.status === "incoming" ? (
                          <span className="text-text-lo/70 font-semibold">
                            WAITING ({formatElapsed(job.elapsedSeconds || 0)})
                          </span>
                        ) : (
                          <span className="text-text-lo/40 uppercase">
                            {job.status}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Dynamic Table Pagination Summary footer */}
        <div className="p-2 border-t border-border bg-bg-elevated/15 shrink-0 flex items-center justify-between font-mono text-[9px] text-text-lo">
          <span>SHOWING {sortedJobs.length} OF {jobs.length} BOOKINGS REGISTERED</span>
          <span>SYSTEM ACTIVE BUFFER LIVE</span>
        </div>
      </div>
    </main>
  );
}
