export interface Configuration {
  id: string;
  tenantId: string;
  name: string;
  time?: string | undefined;
  active: boolean;
  assignments: string[]; // farmerId or pondId
}
