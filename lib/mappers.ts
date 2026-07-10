import { Unit, Job, SystemLog, UnitStatus, JobStatus, Base } from "./types";

// --- UNIT MAPPERS ---

export function mapRowToUnit(row: any): Unit {
  return {
    id: row.code,
    dbId: row.id,
    status: row.status as UnitStatus,
    name: row.driver_name,
    plate: row.plate,
    type: row.vehicle_type,
    location: {
      lat: row.lat,
      lng: row.lng,
    },
    lastUpdated: row.last_seen_at || row.created_at,
    bearing: row.bearing || 0,
  };
}

export function mapUnitToRow(unit: Unit, orgId: string) {
  return {
    ...(unit.dbId ? { id: unit.dbId } : {}),
    org_id: orgId,
    code: unit.id,
    driver_name: unit.name,
    plate: unit.plate,
    vehicle_type: unit.type,
    status: unit.status,
    lat: unit.location.lat,
    lng: unit.location.lng,
    bearing: unit.bearing,
    last_seen_at: unit.lastUpdated,
  };
}

// --- JOB MAPPERS ---

export function mapRowToJob(row: any, units: Unit[]): Job {
  // Resolve assigned unit code (U-101) from unit_id database UUID
  let assignedUnitCode: string | undefined = undefined;
  if (row.unit_id) {
    const matchedUnit = units.find((u) => u.dbId === row.unit_id);
    if (matchedUnit) {
      assignedUnitCode = matchedUnit.id;
    }
  }

  // Calculate dynamic elapsedSeconds from created_at
  const elapsed = row.created_at
    ? Math.floor((Date.now() - new Date(row.created_at).getTime()) / 1000)
    : 0;

  return {
    id: row.code,
    dbId: row.id,
    status: row.status as JobStatus,
    pickup: row.pickup_address,
    dropoff: row.dropoff_address,
    price: (row.price_pence || 0) / 100, // pence to GBP
    passengerName: row.passenger_name || "",
    passengerPhone: row.passenger_phone || "",
    createdAt: row.created_at,
    elapsedSeconds: elapsed,
    etaMinutes: row.eta_minutes || undefined,
    unitId: assignedUnitCode,
    pickupCoords: {
      lat: row.pickup_lat,
      lng: row.pickup_lng,
    },
    dropoffCoords: {
      lat: row.dropoff_lat,
      lng: row.dropoff_lng,
    },
  };
}

export function mapJobToRow(job: Job, orgId: string, units: Unit[]) {
  // Resolve unit database UUID from frontend unit code (e.g. U-101)
  let unitDbId: string | null = null;
  if (job.unitId) {
    const matchedUnit = units.find((u) => u.id === job.unitId);
    if (matchedUnit) {
      unitDbId = matchedUnit.dbId || null;
    }
  }

  return {
    ...(job.dbId ? { id: job.dbId } : {}),
    org_id: orgId,
    code: job.id,
    status: job.status,
    pickup_address: job.pickup,
    dropoff_address: job.dropoff,
    pickup_lat: job.pickupCoords.lat,
    pickup_lng: job.pickupCoords.lng,
    dropoff_lat: job.dropoffCoords.lat,
    dropoff_lng: job.dropoffCoords.lng,
    price_pence: Math.round(job.price * 100), // GBP to pence
    passenger_name: job.passengerName,
    passenger_phone: job.passengerPhone,
    unit_id: unitDbId,
    eta_minutes: job.etaMinutes || null,
    created_at: job.createdAt,
  };
}

// --- LOG EVENT MAPPERS ---

export function mapRowToLog(row: any): SystemLog {
  return {
    id: String(row.id),
    timestamp: row.created_at,
    message: row.message || "",
    level: row.level === "warn" ? "warning" : (row.level as "info" | "warning" | "critical"),
  };
}

// --- BASE MAPPER (read-only) ---

export function mapRowToBase(row: any): Base {
  return {
    id: row.id,
    name: row.name,
    location: {
      lat: row.lat,
      lng: row.lng,
    },
    capacity: row.capacity ?? 0,
    kind: row.kind ?? "rank",
    parentBaseId: row.parent_base_id ?? null,
  };
}

export function mapLogToRow(log: SystemLog, orgId: string, kind = "system") {
  return {
    org_id: orgId,
    level: log.level === "warning" ? "warn" : log.level,
    kind,
    message: log.message,
    meta: {},
    created_at: log.timestamp,
  };
}
