export type Role = "SUPER_ADMIN" | "MASTER" | "FARM_USER";

export interface Account {
  id: string;
  tenantId: string;
  role: Role;
  name: string;
  username: string;
  password?: string;
  active: boolean;
  created: string;
}

export interface Farmer extends Account {
  farms: Farm[];
}

import type { Farm } from "./farm.types";
