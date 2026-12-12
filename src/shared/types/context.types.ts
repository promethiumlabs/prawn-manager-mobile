/**
 * Operational Context DTO types for API requests and responses.
 */

export interface ContextFarmDTO {
  id: string;
  tenantId: string;
  farmerId: string;
  name: string;
  location: string | null;
  created: string;
  updated: string;
}

export interface ContextPondDTO {
  id: string;
  tenantId: string;
  farmId: string;
  farmerId: string;
  number: string;
  wsa: number;
  stocking: number;
  density: number;
  stockingDate: string | null;
  waterSource: string | null;
  waterOther: string | null;
  salinity: string | null;
  soil: string | null;
  soilOther: string | null;
  preparation: Record<string, string | boolean> | null;
  waterPreparation: Record<string, string | boolean> | null;
  created: string;
  updated: string;
}

export interface OperationalContextSelection {
  farmerId: string;
  farmId: string | null;
  pondId: string | null;
  lastDate: string | null;
  updatedAt: string;
  availableFarms: ContextFarmDTO[];
  availablePonds: ContextPondDTO[];
}

export interface UpdateOperationalSelectionInput {
  tenantId?: string;
  farmerId?: string;
  farmId?: string | null;
  pondId?: string | null;
  lastDate?: string | null;
}

/**
 * Mobile-specific context selection interface for legacy compatibility.
 */
export interface FarmContextSelection {
  farmId: string;
  pondId: string;
  date: string;
}
