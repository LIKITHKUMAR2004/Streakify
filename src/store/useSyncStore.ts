"use client";

import { create } from "zustand";
import { clearQueuedOperations, getQueuedOperations } from "@/lib/offline/operationQueue";

type SyncState = {
  isOnline: boolean;
  hydrated: boolean;
  syncing: boolean;
  pendingCount: number;
  init: () => void;
  refreshPendingCount: () => Promise<void>;
  flushQueue: () => Promise<void>;
};

export const useSyncStore = create<SyncState>((set, get) => ({
  isOnline: false,
  hydrated: false,
  syncing: false,
  pendingCount: 0,
  init: () => {
    if (typeof window === "undefined") return;
    const update = () => set({ isOnline: navigator.onLine });
    update();
    set({ hydrated: true });
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    void get().refreshPendingCount();
  },
  refreshPendingCount: async () => {
    const items = await getQueuedOperations();
    set({ pendingCount: items.length });
  },
  flushQueue: async () => {
    const { isOnline } = get();
    if (!isOnline) return;
    set({ syncing: true });
    try {
      const operations = await getQueuedOperations();
      if (!operations.length) return;
      // Placeholder sync adapter for future backend integration.
      await clearQueuedOperations(operations.map((op) => op.id));
      set({ pendingCount: 0 });
    } finally {
      set({ syncing: false });
    }
  },
}));
