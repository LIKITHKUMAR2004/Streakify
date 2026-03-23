"use client";

import { create } from "zustand";

const LIFE_STORAGE_KEY = "life_profile";

type MoodEntry = {
  date: string;
  mood: "great" | "good" | "okay" | "low";
  note?: string;
};

type JournalEntry = {
  id: string;
  createdAt: string;
  content: string;
  tags: string[];
};

type FocusSession = {
  id: string;
  startedAt: string;
  date: string;
  durationSeconds: number;
  durationMinutes?: number;
  habit?: string;
};

type LifeState = {
  moodEntries: MoodEntry[];
  journalEntries: JournalEntry[];
  focusSessions: FocusSession[];
  logMood: (mood: MoodEntry["mood"], note?: string) => void;
  addJournalEntry: (content: string, tags: string[]) => void;
  addFocusSession: (durationSeconds: number, options?: { durationMinutes?: number; habit?: string }) => void;
};

function readLifeProfile() {
  if (typeof window === "undefined") {
    return { moodEntries: [], journalEntries: [], focusSessions: [] } as Pick<
      LifeState,
      "moodEntries" | "journalEntries" | "focusSessions"
    >;
  }
  const raw = window.localStorage.getItem(LIFE_STORAGE_KEY);
  if (!raw) return { moodEntries: [], journalEntries: [], focusSessions: [] };
  try {
    const parsed = JSON.parse(raw) as Pick<LifeState, "moodEntries" | "journalEntries" | "focusSessions">;
    return {
      moodEntries: Array.isArray(parsed.moodEntries) ? parsed.moodEntries : [],
      journalEntries: Array.isArray(parsed.journalEntries) ? parsed.journalEntries : [],
      focusSessions: Array.isArray(parsed.focusSessions) ? parsed.focusSessions : [],
    };
  } catch {
    return { moodEntries: [], journalEntries: [], focusSessions: [] };
  }
}

function writeLifeProfile(state: Pick<LifeState, "moodEntries" | "journalEntries" | "focusSessions">) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LIFE_STORAGE_KEY, JSON.stringify(state));
}

const initial = readLifeProfile();

export const useLifeStore = create<LifeState>((set, get) => ({
  moodEntries: initial.moodEntries,
  journalEntries: initial.journalEntries,
  focusSessions: initial.focusSessions,
  logMood: (mood, note) => {
    const date = new Date().toISOString().split("T")[0];
    const current = get();
    const nextEntries = [
      ...current.moodEntries.filter((entry) => entry.date !== date),
      { date, mood, note: note?.trim() || undefined },
    ].sort((a, b) => (a.date < b.date ? 1 : -1));
    const nextState = {
      moodEntries: nextEntries,
      journalEntries: current.journalEntries,
      focusSessions: current.focusSessions,
    };
    writeLifeProfile(nextState);
    set({ moodEntries: nextEntries });
  },
  addJournalEntry: (content, tags) => {
    const text = content.trim();
    if (!text) return;
    const current = get();
    const nextEntries = [
      {
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        content: text,
        tags: tags.filter(Boolean),
      },
      ...current.journalEntries,
    ].slice(0, 200);
    const nextState = {
      moodEntries: current.moodEntries,
      journalEntries: nextEntries,
      focusSessions: current.focusSessions,
    };
    writeLifeProfile(nextState);
    set({ journalEntries: nextEntries });
  },
  addFocusSession: (durationSeconds, options) => {
    if (durationSeconds <= 0) return;
    const current = get();
    const now = new Date();
    const nextSessions = [
      {
        id: crypto.randomUUID(),
        startedAt: now.toISOString(),
        date: now.toISOString().split("T")[0],
        durationSeconds,
        durationMinutes: options?.durationMinutes,
        habit: options?.habit ?? "Study",
      },
      ...current.focusSessions,
    ].slice(0, 500);
    const nextState = {
      moodEntries: current.moodEntries,
      journalEntries: current.journalEntries,
      focusSessions: nextSessions,
    };
    writeLifeProfile(nextState);
    set({ focusSessions: nextSessions });
  },
}));
