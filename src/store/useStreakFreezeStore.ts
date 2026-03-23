"use client";

import { create } from "zustand";

const STREAK_FREEZE_KEY = "streak_freeze_profile";

type FreezeProfile = {
  weekKey: string;
  usedDates: string[];
};

type StreakFreezeState = {
  weekKey: string;
  usedDates: string[];
  getAvailable: () => number;
  ensureWeek: () => void;
  consumeFreezeForDate: (dateISO: string) => boolean;
};

function getWeekKey(date = new Date()) {
  const yearStart = new Date(date.getFullYear(), 0, 1);
  const dayMs = 1000 * 60 * 60 * 24;
  const week = Math.ceil(((date.getTime() - yearStart.getTime()) / dayMs + yearStart.getDay() + 1) / 7);
  return `${date.getFullYear()}-W${week}`;
}

function readProfile(): FreezeProfile {
  if (typeof window === "undefined") return { weekKey: getWeekKey(), usedDates: [] };
  const raw = window.localStorage.getItem(STREAK_FREEZE_KEY);
  if (!raw) return { weekKey: getWeekKey(), usedDates: [] };
  try {
    const parsed = JSON.parse(raw) as FreezeProfile;
    return {
      weekKey: parsed.weekKey || getWeekKey(),
      usedDates: Array.isArray(parsed.usedDates) ? parsed.usedDates : [],
    };
  } catch {
    return { weekKey: getWeekKey(), usedDates: [] };
  }
}

function writeProfile(profile: FreezeProfile) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STREAK_FREEZE_KEY, JSON.stringify(profile));
}

const initial = readProfile();

export const useStreakFreezeStore = create<StreakFreezeState>((set, get) => ({
  weekKey: initial.weekKey,
  usedDates: initial.usedDates,
  getAvailable: () => Math.max(0, 1 - get().usedDates.length),
  ensureWeek: () => {
    const currentWeek = getWeekKey();
    if (get().weekKey === currentWeek) return;
    const next = { weekKey: currentWeek, usedDates: [] };
    writeProfile(next);
    set(next);
  },
  consumeFreezeForDate: (dateISO) => {
    get().ensureWeek();
    if (!dateISO) return false;
    const state = get();
    if (state.usedDates.includes(dateISO) || state.usedDates.length >= 1) return false;
    const next = { weekKey: state.weekKey, usedDates: [...state.usedDates, dateISO] };
    writeProfile(next);
    set(next);
    return true;
  },
}));
