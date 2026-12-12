import type { Store, Pond, Farmer } from "../domain/types";
import { pondPreparation, waterPreparation } from "../domain/constants";

export const today = () => new Date().toISOString().slice(0, 10);
export const id = () =>
  typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : "id-" + Math.random().toString(36).substring(2, 9);

export function emptyPond(number = "Pond 01"): Pond {
  return {
    id: id(),
    number,
    wsa: 1,
    stocking: 100000,
    density: 10,
    stockingDate: "2026-09-01",
    waterSource: "Sea",
    waterOther: "",
    salinity: "16–30 ppt",
    soil: "Clay",
    soilOther: "",
    preparation: Object.fromEntries(pondPreparation.map((x) => [x, ""])),
    waterPreparation: Object.fromEntries(waterPreparation.map((x) => [x, ""])),
  };
}

export function makeSeed(): Store {
  const names = [
    "Ravi Kumar",
    "Suresh Reddy",
    "Lakshmi Narayanan",
    "Venkatesh Rao",
    "Arun Prakash",
    "Priya Devi",
  ];
  const locations = [
    "Nellore, Andhra Pradesh",
    "Bhimavaram, Andhra Pradesh",
    "Nagapattinam, Tamil Nadu",
    "Ongole, Andhra Pradesh",
    "Cuddalore, Tamil Nadu",
    "Kakinada, Andhra Pradesh",
  ];

  const farmers: Farmer[] = names.map((name, i) => ({
    id: `farmer-${i}`,
    tenantId: "tenant-1",
    role: "FARM_USER",
    name,
    username: i === 0 ? "ravi" : (name.split(" ")[0] ?? "farmer").toLowerCase(),
    password: "farmer123",
    active: i !== 4,
    created: `2026-10-${String(10 + i).padStart(2, "0")}`,
    farms: Array.from({ length: i === 0 ? 2 : 1 }, (_, f) => ({
      id: `farm-${i}-${f}`,
      name:
        [
          ["Bluewater Farm", "Coastal Prawn Farm"],
          ["Sunrise Aqua Farm"],
          ["Green Coast Farm"],
          ["Ocean Harvest"],
          ["Delta Aqua Farm"],
          ["Seabreeze Farm"],
        ]?.[i]?.[f] ?? "Aqua Farm",
      location: locations[i] ?? "Coastal India",
      owner: name,
      ponds: Array.from({ length: i === 0 && f === 0 ? 3 : 2 }, (_, p) => ({
        ...emptyPond(`Pond ${String(p + 1).padStart(2, "0")}`),
        id: `pond-${i}-${f}-${p}`,
      })),
    })),
  }));

  const timings = [
    { id: "t1", name: "Morning", time: "06:00" },
    { id: "t2", name: "Midday", time: "11:00" },
    { id: "t3", name: "Afternoon", time: "16:00" },
    { id: "t4", name: "Evening", time: "21:00" },
  ].map((x) => ({ ...x, tenantId: "tenant-1", active: true, assignments: [] }));

  const date = today();
  const feed = farmers.map((f, i) => ({
    id: `feed-${i}`,
    tenantId: f.tenantId,
    farmerId: f.id,
    pondId: f.farms[0]?.ponds[0]?.id ?? "",
    date,
    quantities: { t1: 18 + i * 2, t2: 20 + i * 2, t3: 22 + i * 2, t4: 20 + i * 2 },
    feedCode: "code-1",
    editor: f.name,
    edited: new Date().toISOString(),
  }));

  return {
    accounts: [
      {
        id: "master-1",
        tenantId: "tenant-1",
        role: "MASTER",
        name: "Jeffrin Rijo",
        username: "master",
        password: "master123",
        active: true,
        created: "2026-09-01",
      },
      {
        id: "super-1",
        tenantId: "platform",
        role: "SUPER_ADMIN",
        name: "Platform Admin",
        username: "admin",
        password: "admin123",
        active: true,
        created: "2026-09-01",
      },
    ],
    farmers,
    products: [
      {
        id: "product-1",
        tenantId: "tenant-1",
        code: "FEED-01",
        name: "Feed",
        unit: "kg",
        stock: 0,
        lowStock: 100,
        active: true,
      },
    ],
    codes: [
      { id: "code-1", tenantId: "tenant-1", name: "PF-01 · Grower", active: true, assignments: [] },
      { id: "code-2", tenantId: "tenant-1", name: "PF-02 · Starter", active: true, assignments: [] },
    ],
    timings,
    applications: [
      { id: "app-1", tenantId: "tenant-1", name: "Fertilizer", active: true, assignments: [] },
      { id: "app-2", tenantId: "tenant-1", name: "Probiotic", active: true, assignments: [] },
    ],
    feed,
    tray: feed
      .slice(0, 4)
      .map((x) => ({ ...x, id: `tray-${x.id}`, quantities: { t1: 0, t2: 0.2, t3: 0.1, t4: 0 } })),
    sampling: feed
      .slice(0, 3)
      .map((x, i) => ({
        id: `sampling-${i}`,
        tenantId: x.tenantId,
        farmerId: x.farmerId,
        pondId: x.pondId,
        date,
        previous: 14,
        present: 17 + i,
        weightGain: 3 + i,
        adg: 0.42,
        sr: 85,
        biomass: 1445,
        totalFeed: 1500,
        fcr: 1.04,
        editor: x.editor,
        edited: x.edited,
      })),
    inventory: [],
    movements: [],
    audits: [],
  };
}
