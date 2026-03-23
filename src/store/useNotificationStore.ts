"use client";

import { create } from "zustand";
import type { Habit } from "@/types/habit";

const NOTIFICATION_STORAGE_KEY = "notification_profile";

type NotificationProfile = {
  enabled: boolean;
  dailyReminderHour: number;
  adaptiveEnabled: boolean;
  lastDailyReminderDate: string | null;
  lastMissedAlertDate: string | null;
  log: Array<{ id: string; title: string; body: string; createdAt: string }>;
};

type NotificationState = NotificationProfile & {
  permission: NotificationPermission | "unsupported";
  requestPermission: () => Promise<void>;
  setEnabled: (enabled: boolean) => void;
  setDailyReminderHour: (hour: number) => void;
  setAdaptiveEnabled: (enabled: boolean) => void;
  runNotificationChecks: (habits: Habit[]) => void;
};

function readProfile(): NotificationProfile {
  if (typeof window === "undefined") {
    return {
      enabled: false,
      dailyReminderHour: 20,
      adaptiveEnabled: true,
      lastDailyReminderDate: null,
      lastMissedAlertDate: null,
      log: [],
    };
  }
  const raw = window.localStorage.getItem(NOTIFICATION_STORAGE_KEY);
  if (!raw) {
    return {
      enabled: false,
      dailyReminderHour: 20,
      adaptiveEnabled: true,
      lastDailyReminderDate: null,
      lastMissedAlertDate: null,
      log: [],
    };
  }
  try {
    const parsed = JSON.parse(raw) as NotificationProfile;
    return {
      enabled: Boolean(parsed.enabled),
      dailyReminderHour: Number.isFinite(parsed.dailyReminderHour) ? parsed.dailyReminderHour : 20,
      adaptiveEnabled: parsed.adaptiveEnabled ?? true,
      lastDailyReminderDate: parsed.lastDailyReminderDate ?? null,
      lastMissedAlertDate: parsed.lastMissedAlertDate ?? null,
      log: Array.isArray(parsed.log) ? parsed.log : [],
    };
  } catch {
    return {
      enabled: false,
      dailyReminderHour: 20,
      adaptiveEnabled: true,
      lastDailyReminderDate: null,
      lastMissedAlertDate: null,
      log: [],
    };
  }
}

function writeProfile(profile: NotificationProfile) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(NOTIFICATION_STORAGE_KEY, JSON.stringify(profile));
}

function sendBrowserNotification(title: string, body: string) {
  if (typeof window === "undefined" || !("Notification" in window)) return false;
  if (Notification.permission !== "granted") return false;
  new Notification(title, { body });
  return true;
}

function inferAdaptiveHour(habits: Habit[]) {
  const hourScores = new Map<number, number>();
  for (const habit of habits) {
    for (const date of habit.completedDates.slice(-30)) {
      const d = new Date(`${date}T20:00:00`);
      const h = d.getHours();
      hourScores.set(h, (hourScores.get(h) ?? 0) + 1);
    }
  }
  let bestHour = 20;
  let best = -1;
  for (const [hour, score] of hourScores.entries()) {
    if (score > best) {
      best = score;
      bestHour = hour;
    }
  }
  return bestHour;
}

const initial = readProfile();

export const useNotificationStore = create<NotificationState>((set, get) => ({
  ...initial,
  permission:
    typeof window === "undefined"
      ? "default"
      : "Notification" in window
      ? Notification.permission
      : "unsupported",
  requestPermission: async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      set({ permission: "unsupported" });
      return;
    }
    const permission = await Notification.requestPermission();
    set({ permission });
  },
  setEnabled: (enabled) => {
    const next = { ...get(), enabled };
    writeProfile(next);
    set({ enabled });
  },
  setDailyReminderHour: (hour) => {
    const clamped = Math.max(0, Math.min(23, hour));
    const next = { ...get(), dailyReminderHour: clamped };
    writeProfile(next);
    set({ dailyReminderHour: clamped });
  },
  setAdaptiveEnabled: (enabled) => {
    const next = { ...get(), adaptiveEnabled: enabled };
    writeProfile(next);
    set({ adaptiveEnabled: enabled });
  },
  runNotificationChecks: (habits) => {
    const state = get();
    if (!state.enabled) return;
    const now = new Date();
    const today = now.toISOString().split("T")[0];
    const todayCompleted = habits.filter((h) => h.completedDates.includes(today)).length;
    const missed = Math.max(0, habits.length - todayCompleted);
    const adaptiveHour = state.adaptiveEnabled ? inferAdaptiveHour(habits) : state.dailyReminderHour;

    let changed = false;
    const next = { ...state };

    // Daily reminder
    if (now.getHours() >= adaptiveHour && state.lastDailyReminderDate !== today) {
      const sent = sendBrowserNotification(
        "Daily Habit Reminder",
        `You have ${missed} habits pending today. Keep your streak alive.`
      );
      if (sent) {
        next.lastDailyReminderDate = today;
        next.log = [
          {
            id: crypto.randomUUID(),
            title: "Daily Reminder",
            body: `Sent at hour ${adaptiveHour}. Pending habits: ${missed}`,
            createdAt: new Date().toISOString(),
          },
          ...next.log,
        ].slice(0, 100);
        changed = true;
      }
    }

    // Missed alert (late evening)
    if (now.getHours() >= 22 && missed > 0 && state.lastMissedAlertDate !== today) {
      const sent = sendBrowserNotification(
        "Missed Habit Alert",
        `You still have ${missed} incomplete habits today. Do one now.`
      );
      if (sent) {
        next.lastMissedAlertDate = today;
        next.log = [
          {
            id: crypto.randomUUID(),
            title: "Missed Alert",
            body: `${missed} habits incomplete.`,
            createdAt: new Date().toISOString(),
          },
          ...next.log,
        ].slice(0, 100);
        changed = true;
      }
    }

    if (changed) {
      writeProfile(next);
      set(next);
    }
  },
}));
