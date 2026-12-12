export * from "../../shared";

// Local storage specific Store container for offline prototype
import type {
  Account,
  Configuration,
  DailyRecord,
  Farmer,
  StockMovement,
  Product,
  SamplingRecord,
  AuditRecord,
} from "../../shared";

export type Sampling = SamplingRecord;
export type Movement = StockMovement;

export interface Store {
  accounts: Account[];
  farmers: Farmer[];
  products: Product[];
  codes: Configuration[];
  timings: Configuration[];
  applications?: Configuration[];
  feed: DailyRecord[];
  tray: DailyRecord[];
  sampling: Sampling[];
  inventory: StockMovement[];
  movements?: StockMovement[];
  audits: AuditRecord[];
}
