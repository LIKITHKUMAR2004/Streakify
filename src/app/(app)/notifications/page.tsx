"use client";

import { useEffect } from "react";
import { useNotificationStore } from "@/store/useNotificationStore";

export default function NotificationsPage() {
  const {
    permission,
    enabled,
    adaptiveEnabled,
    dailyReminderHour,
    log,
    requestPermission,
    setEnabled,
    setAdaptiveEnabled,
    setDailyReminderHour,
  } = useNotificationStore();

  useEffect(() => {
    void requestPermission();
  }, [requestPermission]);

  return (
    <div className="space-y-6">
      <section className="rounded-xl bg-zinc-900 border border-zinc-800 p-4 space-y-3">
        <h2 className="text-lg font-semibold">Smart Notifications</h2>
        <p className="text-sm text-zinc-400">Permission: {permission}</p>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => {
              void requestPermission();
            }}
            className="px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500"
          >
            Request Permission
          </button>
          <button
            onClick={() => setEnabled(!enabled)}
            className="px-3 py-2 rounded-lg bg-zinc-700 hover:bg-zinc-600"
          >
            {enabled ? "Disable Reminders" : "Enable Reminders"}
          </button>
          <button
            onClick={() => setAdaptiveEnabled(!adaptiveEnabled)}
            className="px-3 py-2 rounded-lg bg-zinc-700 hover:bg-zinc-600"
          >
            Adaptive: {adaptiveEnabled ? "ON" : "OFF"}
          </button>
        </div>
        <div className="space-y-2">
          <p className="text-sm text-zinc-400">Default daily reminder hour: {dailyReminderHour}:00</p>
          <input
            type="range"
            min={0}
            max={23}
            value={dailyReminderHour}
            onChange={(e) => setDailyReminderHour(Number(e.target.value))}
            className="w-full"
          />
        </div>
      </section>

      <section className="rounded-xl bg-zinc-900 border border-zinc-800 p-4 space-y-3">
        <h3 className="font-semibold">Notification Log</h3>
        {log.length ? (
          log.map((entry) => (
            <div key={entry.id} className="text-sm border border-zinc-800 rounded-lg p-3 bg-zinc-950">
              <p className="font-medium">{entry.title}</p>
              <p className="text-zinc-400">{entry.body}</p>
            </div>
          ))
        ) : (
          <p className="text-sm text-zinc-500">No notifications sent yet.</p>
        )}
      </section>
    </div>
  );
}
