"use client";

import React, { useState } from "react";
import { X, MapPin, Loader2, CheckCircle2, AlertTriangle, UserPlus } from "lucide-react";
import { useSimulation } from "./SimulationContext";
import { geocodeAddress, GeocodeResult } from "@/lib/geocode";
import { Button } from "../ui/Button";
import { cn } from "@/lib/utils";

const VEHICLE_CLASSES = [
  "Electric Saloon",
  "Hybrid Saloon",
  "Hybrid Hatchback",
  "Diesel Estate",
  "Executive Sedan",
  "Executive SUV",
  "Wheelchair Accessible MPV",
];

interface AddUnitModalProps {
  open: boolean;
  onClose: () => void;
  existingPlates: string[];
}

type Phase = "form" | "resolved";

export default function AddUnitModal({ open, onClose, existingPlates }: AddUnitModalProps) {
  const { createUnit } = useSimulation();

  const [name, setName] = useState("");
  const [plate, setPlate] = useState("");
  const [type, setType] = useState(VEHICLE_CLASSES[0]);
  const [address, setAddress] = useState("");

  const [phase, setPhase] = useState<Phase>("form");
  const [resolved, setResolved] = useState<GeocodeResult | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);

  if (!open) return null;

  const trimmedPlate = plate.trim();
  const isDuplicatePlate =
    trimmedPlate.length > 0 &&
    existingPlates.some((p) => p.toLowerCase() === trimmedPlate.toLowerCase());
  const missingFields = !name.trim() || !trimmedPlate || !type.trim() || !address.trim();

  const reset = () => {
    setName("");
    setPlate("");
    setType(VEHICLE_CLASSES[0]);
    setAddress("");
    setPhase("form");
    setResolved(null);
    setBusy(false);
    setError(null);
    setTouched(false);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  // Step 1 — geocode the free-text address and show it for confirmation.
  const handleResolve = async () => {
    setTouched(true);
    setError(null);
    if (missingFields) return;
    if (isDuplicatePlate) return;

    setBusy(true);
    try {
      const result = await geocodeAddress(address);
      if (!result) {
        setError("Address not found in London. Try a more specific address.");
        setBusy(false);
        return;
      }
      setResolved(result);
      setPhase("resolved");
    } catch {
      setError("Geocoding service unavailable. Check the MapTiler key.");
    } finally {
      setBusy(false);
    }
  };

  // Step 2 — persist the unit through the data layer.
  const handleConfirm = async () => {
    if (!resolved) return;
    setBusy(true);
    setError(null);
    const res = await createUnit({
      name,
      plate: trimmedPlate,
      type,
      location: { lat: resolved.lat, lng: resolved.lng },
    });
    setBusy(false);

    if (res.ok) {
      handleClose();
    } else {
      setError(res.error || "Failed to register unit.");
    }
  };

  const inputCls =
    "w-full h-9 px-2.5 text-xs bg-bg-base border rounded-sm focus:outline-none text-text-hi placeholder:text-text-lo/40 font-sans transition-colors";
  const labelCls = "text-[9px] font-mono font-semibold tracking-widest uppercase text-text-lo";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-bg-base/70 backdrop-blur-sm p-4"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-md bg-bg-panel border border-border rounded-custom shadow-active-glow-sm flex flex-col max-h-[90vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border shrink-0">
          <div className="flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-accent-active" />
            <h2 className="font-sans font-bold text-sm text-text-hi">Register New Unit</h2>
          </div>
          <button
            onClick={handleClose}
            className="p-1 text-text-lo hover:text-text-hi transition-colors cursor-pointer rounded-sm"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 flex flex-col gap-3 overflow-y-auto scrollbar-thin">
          {/* Driver name */}
          <div className="flex flex-col gap-1">
            <label className={labelCls}>Driver Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Sarah Jenkins"
              disabled={phase === "resolved"}
              className={cn(
                inputCls,
                touched && !name.trim()
                  ? "border-accent-critical focus:border-accent-critical"
                  : "border-border focus:border-accent-active",
                phase === "resolved" && "opacity-60"
              )}
            />
          </div>

          {/* Plate */}
          <div className="flex flex-col gap-1">
            <label className={labelCls}>Vehicle Plate</label>
            <input
              type="text"
              value={plate}
              onChange={(e) => setPlate(e.target.value.toUpperCase())}
              placeholder="e.g. LX70 HFG"
              disabled={phase === "resolved"}
              className={cn(
                inputCls,
                "font-mono uppercase",
                (touched && !trimmedPlate) || isDuplicatePlate
                  ? "border-accent-critical focus:border-accent-critical"
                  : "border-border focus:border-accent-active",
                phase === "resolved" && "opacity-60"
              )}
            />
            {isDuplicatePlate && (
              <span className="flex items-center gap-1 text-[9px] font-mono text-accent-warning">
                <AlertTriangle className="w-3 h-3 shrink-0" />
                Plate already registered to an existing unit.
              </span>
            )}
          </div>

          {/* Vehicle class */}
          <div className="flex flex-col gap-1">
            <label className={labelCls}>Vehicle Class</label>
            <div className="relative">
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                disabled={phase === "resolved"}
                className={cn(
                  inputCls,
                  "appearance-none cursor-pointer pr-8 border-border focus:border-accent-active",
                  phase === "resolved" && "opacity-60"
                )}
              >
                {VEHICLE_CLASSES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-lo/40 pointer-events-none text-[8px]">
                ▼
              </span>
            </div>
          </div>

          {/* Address */}
          <div className="flex flex-col gap-1">
            <label className={labelCls}>Deployment Address</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g. 221B Baker Street, London"
              disabled={phase === "resolved"}
              className={cn(
                inputCls,
                touched && !address.trim()
                  ? "border-accent-critical focus:border-accent-critical"
                  : "border-border focus:border-accent-active",
                phase === "resolved" && "opacity-60"
              )}
            />
          </div>

          {/* Resolved confirmation strip */}
          {phase === "resolved" && resolved && (
            <div className="flex flex-col gap-1.5 p-3 rounded-sm border border-accent-available/40 bg-accent-available/5">
              <div className="flex items-center gap-1.5 text-[9px] font-mono font-semibold tracking-widest uppercase text-accent-available">
                <CheckCircle2 className="w-3 h-3" />
                Address Resolved — confirm before deploying
              </div>
              <div className="flex items-start gap-1.5 text-xs text-text-hi font-medium">
                <MapPin className="w-3.5 h-3.5 text-accent-active shrink-0 mt-0.5" />
                <span>{resolved.label}</span>
              </div>
              <span className="font-mono text-[9px] text-text-lo">
                LAT {resolved.lat.toFixed(5)}° · LNG {resolved.lng.toFixed(5)}°
              </span>
            </div>
          )}

          {/* Error strip */}
          {error && (
            <div className="flex items-center gap-1.5 p-2.5 rounded-sm border border-accent-critical/40 bg-accent-critical/5 text-accent-critical text-[10px] font-mono">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {touched && missingFields && phase === "form" && (
            <span className="text-[9px] font-mono text-accent-critical">
              All fields are required.
            </span>
          )}
        </div>

        {/* Footer actions */}
        <div className="px-4 py-3 border-t border-border flex items-center justify-end gap-2 shrink-0 bg-bg-base/20">
          {phase === "form" ? (
            <>
              <Button variant="ghost" size="md" onClick={handleClose} disabled={busy}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="md"
                onClick={handleResolve}
                disabled={busy || isDuplicatePlate}
                className="gap-1.5"
              >
                {busy ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Resolving…
                  </>
                ) : (
                  <>
                    <MapPin className="w-3.5 h-3.5" /> Resolve Address
                  </>
                )}
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="ghost"
                size="md"
                onClick={() => {
                  setPhase("form");
                  setResolved(null);
                  setError(null);
                }}
                disabled={busy}
              >
                Edit
              </Button>
              <Button
                variant="primary"
                size="md"
                onClick={handleConfirm}
                disabled={busy}
                className="gap-1.5"
              >
                {busy ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Deploying…
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" /> Confirm &amp; Deploy
                  </>
                )}
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
