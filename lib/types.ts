export type UnitStatus = 'available' | 'on_job' | 'offline' | 'emergency';

export type JobStatus = 'incoming' | 'assigned' | 'in_progress' | 'completed' | 'cancelled';

export interface Unit {
  id: string; // e.g. "U-102"
  status: UnitStatus;
  name: string; // Driver/Operator name
  plate: string; // Vehicle license plate e.g. "LX70 HFG"
  type: string; // Vehicle type description e.g. "Hybrid Sedan", "Executive SUV", "Wheelchair Accessible"
  location: {
    lat: number;
    lng: number;
  };
  lastUpdated: string; // ISO 8601 string
  bearing: number; // Bearing in degrees (0-359)
}

export interface Job {
  id: string; // e.g. "JOB-4812"
  status: JobStatus;
  pickup: string; // Pickup address
  dropoff: string; // Dropoff address
  price: number; // Price in GBP
  passengerName: string;
  passengerPhone: string;
  createdAt: string; // ISO 8601 string
  elapsedSeconds?: number; // Real-time elapsed indicator
  etaMinutes?: number; // Estimated minutes to arrival/pickup
  unitId?: string; // Assigned unit ID if any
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
  id: string; // unique ID
  timestamp: string; // ISO 8601 string
  message: string;
  level: 'info' | 'warning' | 'critical';
}
