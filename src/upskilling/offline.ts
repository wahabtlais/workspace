import * as React from "react";
import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";

/* Offline-first foundations for the prototype.

   - Platform data is kept in IndexedDB (falls back to localStorage), so work survives refreshes and browser
     restarts. It used to be sessionStorage, which loses everything when the tab closes.
   - What belongs to this device (who is at the laptop, the offline simulation) is kept apart in localStorage.
   - Student answers carry a sync state: pending → synced, or failed. The "server" here is mocked: a sync marks
     records synced by id, so sending the same record twice can never create a duplicate.

   Not in the prototype (needs backend and infrastructure work): a real sync API, conflict rules between
   devices, authentication, and a service worker that caches the app and lesson resources for offline start. */

const DB = "codebrave-upskilling";
const STORE = "kv";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
let dbp: Promise<IDBDatabase> | null = null;
const db = () => (dbp ??= openDb());

function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  return db().then((d) => new Promise<T>((resolve, reject) => {
    const r = fn(d.transaction(STORE, mode).objectStore(STORE));
    r.onsuccess = () => resolve(r.result as T);
    r.onerror = () => reject(r.error);
  }));
}

const hasIdb = typeof indexedDB !== "undefined";

/** Key-value storage on IndexedDB, with localStorage as the fallback. */
export const deviceStorage: StateStorage = {
  getItem: (k) => (hasIdb ? tx<string | undefined>("readonly", (s) => s.get(k)).then((v) => v ?? null).catch(() => localStorage.getItem(k)) : localStorage.getItem(k)),
  setItem: (k, v) => (hasIdb ? tx<void>("readwrite", (s) => s.put(v, k)).then(() => undefined).catch(() => localStorage.setItem(k, v)) : localStorage.setItem(k, v)),
  removeItem: (k) => (hasIdb ? tx<void>("readwrite", (s) => s.delete(k)).then(() => undefined).catch(() => localStorage.removeItem(k)) : localStorage.removeItem(k)),
};

/* ---------------- This device ---------------- */

/** Who is working at this device: a pair (or one student) of a class, and who said they are here. */
export interface Seat { classId: string; learnerId: string; pairId?: string; present: string[]; since: string }

interface DeviceState {
  /** Seat per student persona, so switching personas in the prototype keeps each one's choice. */
  seats: Record<string, Seat | undefined>;
  simulateOffline: boolean;
  failNextSync: boolean;
  setSeat: (personaKey: string, seat: Seat | undefined) => void;
  setOffline: (v: boolean) => void;
  setFailNext: (v: boolean) => void;
}

export const useDevice = create<DeviceState>()(
  persist(
    (set) => ({
      seats: {},
      simulateOffline: false,
      failNextSync: false,
      setSeat: (k, seat) => set((s) => ({ seats: { ...s.seats, [k]: seat } })),
      setOffline: (v) => set({ simulateOffline: v }),
      setFailNext: (v) => set({ failNextSync: v }),
    }),
    { name: "codebrave-device-v1", storage: createJSONStorage(() => localStorage) },
  ),
);

function useBrowserOnline() {
  const [on, setOn] = React.useState(() => (typeof navigator === "undefined" ? true : navigator.onLine));
  React.useEffect(() => {
    const up = () => setOn(true), down = () => setOn(false);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    return () => { window.removeEventListener("online", up); window.removeEventListener("offline", down); };
  }, []);
  return on;
}

/** Online = the browser has a connection and the prototype isn't simulating an offline classroom. */
export function useOnline() {
  const sim = useDevice((s) => s.simulateOffline);
  return useBrowserOnline() && !sim;
}
export const isOnlineNow = () => (typeof navigator === "undefined" || navigator.onLine) && !useDevice.getState().simulateOffline;
