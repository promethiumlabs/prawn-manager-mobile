import React, { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ApiError } from "../shared";
import type { Farmer, Farm, Pond, OperationalContextSelection } from "../services/domain/types";
import { localStorageAdapter } from "../services/api/local-storage-adapter";
import { mobileAuthManager, type MobileApiUser } from "../services/api/auth-manager";
import { mobileContextManager } from "../services/api/context-manager";
import { mobileOperationalApi } from "../services/api/operational-api";
import { today } from "../services/seed/seed";

interface FarmContextType {
  farmer: Farmer | null;
  activeFarm: Farm | null;
  activePond: Pond | null;
  activeDate: string;
  operationalContext: OperationalContextSelection | null;
  ready: boolean;
  selectFarm: (farmId: string) => void;
  selectPond: (pondId: string) => void;
  selectDate: (date: string) => void;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshFarmer: () => Promise<void>;
}

const FarmContext = createContext<FarmContextType | null>(null);

function normalizeFarmer(raw: Farmer): Farmer {
  return {
    ...raw,
    role: "FARM_USER",
    password: "",
    created: String(raw.created).slice(0, 10),
    farms: (raw.farms ?? []).map((fm) => ({
      ...fm,
      ponds: (fm.ponds ?? []).map((p) => ({
        ...p,
        wsa: Number(p.wsa),
        stocking: Number(p.stocking),
        density: Number(p.density),
        stockingDate: String(p.stockingDate).slice(0, 10),
      })),
    })),
  };
}

async function fetchAuthenticatedFarmer(apiUser: MobileApiUser): Promise<Farmer> {
  if (!apiUser.farmerId) {
    throw new Error("This account does not have an assigned farmer profile.");
  }

  const cacheKey = `@promethium/cached_farmer_${apiUser.farmerId}`;
  try {
    const rawFarmer = await mobileOperationalApi.farmers.getById(apiUser.farmerId);
    const normalized = normalizeFarmer(rawFarmer);
    await AsyncStorage.setItem(cacheKey, JSON.stringify(normalized)).catch(() => {});
    return normalized;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    const cached = await AsyncStorage.getItem(cacheKey).catch(() => null);
    if (cached) {
      return JSON.parse(cached) as Farmer;
    }
    throw err;
  }
}

export function FarmProvider({ children }: { children: ReactNode }) {
  const [farmer, setFarmer] = useState<Farmer | null>(null);
  const [farmId, setFarmId] = useState<string>("");
  const [pondId, setPondId] = useState<string>("");
  const [activeDate, setActiveDate] = useState<string>(today());
  const [operationalContext, setOperationalContext] = useState<OperationalContextSelection | null>(null);
  const [ready, setReady] = useState<boolean>(false);

  // Resolve active farm and pond with cascading and auto-selection
  const activeFarm =
    farmer?.farms.find((f) => f.id === farmId) ??
    (farmer?.farms.length ? farmer.farms[0] : null);

  const activePond =
    activeFarm?.ponds.find((p) => p.id === pondId) ??
    (activeFarm?.ponds.length ? activeFarm.ponds[0] : null);

  const initializeFarmerContext = useCallback(async (currentFarmer: Farmer) => {
    setFarmer(currentFarmer);

    // 1. Attempt to fetch authenticated backend operational context
    let backendCtx: OperationalContextSelection | null = null;
    if (mobileAuthManager.getAccessToken()) {
      try {
        backendCtx = await mobileContextManager.fetchContext(currentFarmer.id);
        setOperationalContext(backendCtx);
      } catch (e) {
        console.warn("Backend operational context fetch deferred", e);
      }
    }

    // 2. Retrieve local saved context for this farmer
    const saved = await localStorageAdapter.context.getSelection(currentFarmer.id);

    // Resolve initial farm: backend context -> saved -> first farm
    const initialFarm =
      (backendCtx?.farmId ? currentFarmer.farms.find((f) => f.id === backendCtx?.farmId) : null) ??
      currentFarmer.farms.find((f) => f.id === saved?.farmId) ??
      (currentFarmer.farms.length > 0 ? currentFarmer.farms[0] : null);

    // Resolve initial pond: backend context -> saved -> first pond
    const initialPond =
      (backendCtx?.pondId ? initialFarm?.ponds.find((p) => p.id === backendCtx?.pondId) : null) ??
      initialFarm?.ponds.find((p) => p.id === saved?.pondId) ??
      (initialFarm && initialFarm.ponds.length > 0 ? initialFarm.ponds[0] : null);

    const resolvedFarmId = initialFarm?.id ?? "";
    const resolvedPondId = initialPond?.id ?? "";
    const resolvedDate = backendCtx?.lastDate ?? saved?.date ?? today();

    setFarmId(resolvedFarmId);
    setPondId(resolvedPondId);
    setActiveDate(resolvedDate);

    // Save resolved context locally
    if (resolvedFarmId && resolvedPondId) {
      await localStorageAdapter.context.saveSelection(currentFarmer.id, {
        farmId: resolvedFarmId,
        pondId: resolvedPondId,
        date: resolvedDate,
      });
    }
  }, []);

  useEffect(() => {
    async function loadInitialSession() {
      try {
        // 1. Attempt session restoration from SecureStore via mobileAuthManager
        const restoredUser = await mobileAuthManager.restoreSession();
        if (restoredUser && restoredUser.farmerId) {
          const apiFarmer = await fetchAuthenticatedFarmer(restoredUser);
          await initializeFarmerContext(apiFarmer);
        }
      } catch (e) {
        console.error("Failed to load initial farmer session", e);
      } finally {
        setReady(true);
      }
    }
    loadInitialSession();

    const unsubscribeContext = mobileContextManager.subscribe((ctx) => {
      setOperationalContext(ctx);
    });

    return () => {
      unsubscribeContext();
    };
  }, [initializeFarmerContext]);

  const selectFarm = useCallback(
    async (newFarmId: string) => {
      if (!farmer) return;
      const targetFarm = farmer.farms.find((f) => f.id === newFarmId);
      const targetPondId = targetFarm?.ponds[0]?.id ?? "";

      setFarmId(newFarmId);
      setPondId(targetPondId);

      // Persist to local adapter
      await localStorageAdapter.context.saveSelection(farmer.id, {
        farmId: newFarmId,
        pondId: targetPondId,
        date: activeDate,
      });

      // Update backend context if authenticated
      if (mobileAuthManager.getAccessToken()) {
        try {
          await mobileContextManager.updateSelection({
            farmerId: farmer.id,
            farmId: newFarmId,
            pondId: targetPondId,
            lastDate: activeDate,
          });
        } catch {
          // Ignore offline failure, local selection preserved
        }
      }
    },
    [farmer, activeDate],
  );

  const selectPond = useCallback(
    async (newPondId: string) => {
      if (!farmer || !activeFarm) return;
      setPondId(newPondId);

      // Persist to local adapter
      await localStorageAdapter.context.saveSelection(farmer.id, {
        farmId: activeFarm.id,
        pondId: newPondId,
        date: activeDate,
      });

      // Update backend context if authenticated
      if (mobileAuthManager.getAccessToken()) {
        try {
          await mobileContextManager.updateSelection({
            farmerId: farmer.id,
            farmId: activeFarm.id,
            pondId: newPondId,
            lastDate: activeDate,
          });
        } catch {
          // Ignore offline failure
        }
      }
    },
    [farmer, activeFarm, activeDate],
  );

  const selectDate = useCallback(
    async (newDate: string) => {
      setActiveDate(newDate);
      if (farmer && activeFarm && activePond) {
        await localStorageAdapter.context.saveSelection(farmer.id, {
          farmId: activeFarm.id,
          pondId: activePond.id,
          date: newDate,
        });

        if (mobileAuthManager.getAccessToken()) {
          try {
            await mobileContextManager.updateSelection({
              farmerId: farmer.id,
              farmId: activeFarm.id,
              pondId: activePond.id,
              lastDate: newDate,
            });
          } catch {}
        }
      }
    },
    [farmer, activeFarm, activePond],
  );

  const login = useCallback(
    async (username: string, password: string) => {
      const res = await mobileAuthManager.login(username, password);
      if (res.user.role !== "FARM_USER" || !res.user.farmerId) {
        await mobileAuthManager.logout();
        throw new Error("Only FARM_USER accounts can sign in to the mobile app.");
      }
      const apiFarmer = await fetchAuthenticatedFarmer(res.user);
      await initializeFarmerContext(apiFarmer);
    },
    [initializeFarmerContext],
  );

  const logout = useCallback(async () => {
    mobileContextManager.clearContext();
    await mobileAuthManager.logout();
    await localStorageAdapter.auth.logout();
    setFarmer(null);
    setFarmId("");
    setPondId("");
    setOperationalContext(null);
    setActiveDate(today());
  }, []);

  const refreshFarmer = useCallback(async () => {
    const apiUser = mobileAuthManager.getUser();
    if (mobileAuthManager.getAccessToken() && apiUser?.farmerId) {
      const apiFarmer = await fetchAuthenticatedFarmer(apiUser);
      setFarmer(apiFarmer);
      return;
    }
    const current = await localStorageAdapter.auth.getCurrentFarmer();
    if (current) {
      setFarmer(current);
    }
  }, []);

  return (
    <FarmContext.Provider
      value={{
        farmer,
        activeFarm: activeFarm ?? null,
        activePond: activePond ?? null,
        activeDate,
        operationalContext,
        ready,
        selectFarm,
        selectPond,
        selectDate,
        login,
        logout,
        refreshFarmer,
      }}
    >
      {children}
    </FarmContext.Provider>
  );
}

export function useFarmContext(): FarmContextType {
  const context = useContext(FarmContext);
  if (!context) {
    throw new Error("useFarmContext must be used within a FarmProvider");
  }
  return context;
}
