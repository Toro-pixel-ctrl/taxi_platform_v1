export type UnitStatus = 'available' | 'on_job' | 'offline' | 'emergency';

export type JobStatus = 'incoming' | 'assigned' | 'in_progress' | 'completed' | 'cancelled';

export interface Unit {
  id: string; // e.g. "U-102" (maps to `code` column)
  dbId?: string; // Optional database UUID `id` key
  status: UnitStatus;
  name: string; // Driver/Operator name (maps to `driver_name` column)
  plate: string;
  type: string; // Vehicle type (maps to `vehicle_type` column)
  location: {
    lat: number;
    lng: number;
  };
  lastUpdated: string; // ISO 8601 string (maps to `last_seen_at` column)
  bearing: number; // Bearing in degrees (0-359)
}

export interface Job {
  id: string; // e.g. "JOB-4812" (maps to `code` column)
  dbId?: string; // Optional database UUID `id` key
  status: JobStatus;
  pickup: string; // Pickup address (maps to `pickup_address` column)
  dropoff: string; // Dropoff address (maps to `dropoff_address` column)
  price: number; // Price in GBP (maps to `price_pence` column: pence / 100)
  passengerName: string; // (maps to `passenger_name` column)
  passengerPhone: string; // (maps to `passenger_phone` column)
  createdAt: string; // ISO 8601 string
  elapsedSeconds?: number; // Real-time elapsed indicator
  etaMinutes?: number; // Estimated minutes to arrival/pickup (maps to `eta_minutes` column)
  unitId?: string; // Assigned unit code if any (resolves from unit_id uuid to code text)
  pickupCoords: {
    lat: number;
    lng: number;
  };
  dropoffCoords: {
    lat: number;
    lng: number;
  };
}

export interface SystemLog {
  id: string; // unique ID (maps to `id` bigint column or log serial)
  timestamp: string; // ISO 8601 string
  message: string;
  level: 'info' | 'warning' | 'critical';
}

// A base / taxi rank where available units idle between jobs. Read-only:
// seeded and owned by the DB. `parentBaseId` supports base hierarchies.
export interface Base {
  id: string; // database UUID
  name: string;
  location: {
    lat: number;
    lng: number;
  };
  capacity: number;
  kind: string; // e.g. "rank"
  parentBaseId: string | null;
}
