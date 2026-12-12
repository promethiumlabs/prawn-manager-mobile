import { mobileHttpClient } from "./http-client";
import type {
  OperationalContextSelection,
  UpdateOperationalSelectionInput,
} from "../../shared";

class MobileContextManager {
  private currentContext: OperationalContextSelection | null = null;
  private listeners: ((context: OperationalContextSelection | null) => void)[] = [];
  private fetchPromise: Promise<OperationalContextSelection | null> | null = null;

  public subscribe(listener: (context: OperationalContextSelection | null) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify(): void {
    for (const listener of this.listeners) {
      try {
        listener(this.currentContext);
      } catch (err) {
        console.error("Mobile context listener error", err);
      }
    }
  }

  public getContext(): OperationalContextSelection | null {
    return this.currentContext;
  }

  public async fetchContext(
    farmerId?: string,
  ): Promise<OperationalContextSelection | null> {
    if (!this.fetchPromise) {
      this.fetchPromise = (async () => {
        try {
          const params: Record<string, string> = {};
          if (farmerId) params.farmerId = farmerId;

          const res = await mobileHttpClient.get<OperationalContextSelection>("/context/selection", {
            params,
          });

          this.currentContext = res;
          this.notify();
          return res;
        } catch (err: any) {
          if (err?.status === 404) {
            this.currentContext = null;
            this.notify();
            return null;
          }
          throw err;
        } finally {
          this.fetchPromise = null;
        }
      })();
    }

    return this.fetchPromise;
  }

  public async updateSelection(
    input: UpdateOperationalSelectionInput,
  ): Promise<OperationalContextSelection> {
    const res = await mobileHttpClient.put<OperationalContextSelection>("/context/selection", input);
    this.currentContext = res;
    this.notify();
    return res;
  }

  public clearContext(): void {
    this.currentContext = null;
    this.notify();
  }
}

export const mobileContextManager = new MobileContextManager();
