import { vi } from "vitest";

const memoryStorage = new Map<string, string>();

vi.mock("@react-native-async-storage/async-storage", () => {
  return {
    default: {
      getItem: vi.fn(async (key: string) => memoryStorage.get(key) ?? null),
      setItem: vi.fn(async (key: string, value: string) => {
        memoryStorage.set(key, value);
      }),
      removeItem: vi.fn(async (key: string) => {
        memoryStorage.delete(key);
      }),
      clear: vi.fn(async () => {
        memoryStorage.clear();
      }),
    },
  };
});

const secureMemoryStorage = new Map<string, string>();

vi.mock("expo-secure-store", () => {
  return {
    getItemAsync: vi.fn(async (key: string) => secureMemoryStorage.get(key) ?? null),
    setItemAsync: vi.fn(async (key: string, value: string) => {
      secureMemoryStorage.set(key, value);
    }),
    deleteItemAsync: vi.fn(async (key: string) => {
      secureMemoryStorage.delete(key);
    }),
  };
});
