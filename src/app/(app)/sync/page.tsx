"use client";

import { useEffect } from "react";
import { useSyncStore } from "@/store/useSyncStore";

export default function SyncPage() {
  const { isOnline, syncing, pendingCount, init, refreshPendingCount, flushQueue } = useSyncStore();

  useEffect(() => {
    init();
    void refreshPendingCount();
  }, [init, refreshPendingCount]);

  return (
    <div className="space-y-6">
      <section className="rounded-xl bg-zinc-900 border border-zinc-800 p-4 space-y-3">
        <h2 className="text-lg font-semibold">Offline Sync Status</h2>
        <p className="text-sm text-zinc-400">Network: {isOnline ? "Online" : "Offline"}</p>
        <p className="text-sm text-zinc-400">Pending operations: {pendingCount}</p>
        <div className="flex gap-2">
          <button
            onClick={() => {
              void refreshPendingCount();
            }}
            className="px-3 py-2 rounded-lg bg-zinc-700 hover:bg-zinc-600"
          >
            Refresh
          </button>
          <button
            disabled={!isOnline || syncing || pendingCount === 0}
            onClick={() => {
              void flushQueue();
            }}
            className="px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50"
          >
            {syncing ? "Syncing..." : "Sync Now"}
          </button>
        </div>
        <p className="text-xs text-zinc-500">
          Queue is stored in IndexedDB. Current sync adapter is local placeholder and ready for backend integration.
        </p>
      </section>
    </div>
  );
}
