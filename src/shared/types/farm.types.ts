export interface Pond {
  id: string;
  number: string;
  wsa: number;
  stocking: number;
  density: number;
  stockingDate: string;
  waterSource: string;
  waterOther: string;
  salinity: string;
  soil: string;
  soilOther: string;
  preparation: Record<string, string | boolean>;
  waterPreparation: Record<string, string | boolean>;
}

export interface Farm {
  id: string;
  name: string;
  location: string;
  owner: string;
  ponds: Pond[];
}
