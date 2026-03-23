"use client";

import { useEffect } from "react";
import { integrationAdapters } from "@/lib/integrations/adapters";
import { exportHabitsCsv, exportPrintableReport } from "@/lib/integrations/exporters";
import { useHabitStore } from "@/store/useHabitStore";

export default function IntegrationsPage() {
  const { habits, fetchAll } = useHabitStore();

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  return (
    <div className="space-y-6">
      <section className="rounded-xl bg-zinc-900 border border-zinc-800 p-4 space-y-3">
        <h2 className="text-lg font-semibold">Data Export</h2>
        <p className="text-sm text-zinc-400">Export habit data for analysis, backup, or sharing.</p>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => exportHabitsCsv(habits)}
            className="px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500"
          >
            Export CSV
          </button>
          <button
            onClick={() => exportPrintableReport(habits)}
            className="px-3 py-2 rounded-lg bg-zinc-700 hover:bg-zinc-600"
          >
            Export Printable Report
          </button>
        </div>
      </section>

      <section className="rounded-xl bg-zinc-900 border border-zinc-800 p-4 space-y-3">
        <h2 className="text-lg font-semibold">Integration Adapters</h2>
        <div className="space-y-2">
          {integrationAdapters.map((adapter) => (
            <div key={adapter.id} className="rounded-lg border border-zinc-800 bg-zinc-950 p-3">
              <div className="flex items-center justify-between">
                <p className="font-medium">{adapter.label}</p>
                <span className="text-xs text-zinc-400">{adapter.status}</span>
              </div>
              <p className="text-sm text-zinc-400 mt-1">{adapter.description}</p>
              <button
                onClick={() => {
                  void adapter.connect();
                }}
                className="mt-2 px-3 py-1 rounded bg-zinc-700 hover:bg-zinc-600 text-sm"
              >
                Run Adapter Stub
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
