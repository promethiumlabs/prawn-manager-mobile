export interface DailyRecord {
  id: string;
  tenantId: string;
  farmerId: string;
  pondId: string;
  date: string;
  quantities: Record<string, number>;
  feedCode?: string | undefined;
  applications?: string[] | undefined;
  editor: string;
  edited: string;
}

export interface SamplingRecord {
  id: string;
  tenantId: string;
  farmerId: string;
  pondId: string;
  date: string;
  previous: number;
  present: number;
  weightGain: number;
  adg: number;
  sr: number;
  biomass: number;
  totalFeed: number;
  fcr: number;
  editor: string;
  edited: string;
}

export interface AuditRecord {
  id: string;
  tenantId: string;
  entity: string;
  editor: string;
  timestamp: string;
  before: unknown;
  after: unknown;
}
