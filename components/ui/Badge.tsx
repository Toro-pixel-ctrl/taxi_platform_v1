import React from "react";
import { cn } from "@/lib/utils";
import { UnitStatus, JobStatus } from "@/lib/types";

interface BadgeProps {
  status: UnitStatus | JobStatus;
  className?: string;
}

export function Badge({ status, className }: BadgeProps) {
  let colorClass = "";
  const label = status.replace("_", " ");

  switch (status) {
    case "available":
    case "completed":
      colorClass = "border-accent-available/30 text-accent-available bg-accent-available/10";
      break;

    case "on_job":
    case "assigned":
    case "in_progress":
      colorClass = "border-accent-active/30 text-accent-active bg-accent-active/10";
      break;

    case "incoming":
      colorClass = "border-accent-warning/30 text-accent-warning bg-accent-warning/10";
      break;

    case "emergency":
    case "cancelled":
      colorClass = "border-accent-critical/30 text-accent-critical bg-accent-critical/10";
      break;

    case "offline":
      colorClass = "border-border text-text-lo bg-bg-elevated/50";
      break;

    default:
      colorClass = "border-border text-text-lo bg-bg-elevated/50";
  }

  return (
    <span
      className={cn(
        "inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono font-semibold uppercase tracking-wider border rounded-sm",
        colorClass,
        className
      )}
    >
      {label}
    </span>
  );
}
