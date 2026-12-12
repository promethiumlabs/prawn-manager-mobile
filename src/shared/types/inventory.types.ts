export interface Product {
  id: string;
  tenantId: string;
  code: string;
  name: string;
  unit: string;
  stock: number;
  lowStock: number;
  active: boolean;
}

export type MovementKind = "Receive" | "Supply";

export interface StockMovement {
  id: string;
  tenantId: string;
  productId: string;
  farmerId: string | null;
  farmerName?: string;
  quantity: number;
  date: string;
  kind: MovementKind;
}
