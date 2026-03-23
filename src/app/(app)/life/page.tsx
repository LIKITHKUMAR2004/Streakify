"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useLifeStore } from "@/store/useLifeStore";
import { useHabitStore } from "@/store/useHabitStore";
import { toast } from "sonner";
import { LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

const POMODORO_SECONDS = 25 * 60;

function formatTime(seconds: number) {
  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

export default function LifePage() {
  const { moodEntries, journalEntries, focusSessions, logMood, addJournalEntry, addFocusSession } = useLifeStore();
  const { habits, completeHabit, fetchAll } = useHabitStore();
  const [note, setNote] = useState("");
  const [journalText, setJournalText] = useState("");
  const [journalTags, setJournalTags] = useState("");
  const [remaining, setRemaining] = useState(POMODORO_SECONDS);
  const [running, setRunning] = useState(false);
  const [customMinutes, setCustomMinutes] = useState(25);

  const timerSeconds = useMemo(() => Math.max(1, customMinutes) * 60, [customMinutes]);

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  useEffect(() => {
    setRemaining(timerSeconds);
  }, [timerSeconds]);

  const autoCheckStudyHabit = useCallback(async () => {
    const today = new Date().toISOString().split("T")[0];
    const studyHabit = habits.find((h) => h.title.trim().toLowerCase() === "study");
    if (!studyHabit) return;
    if (studyHabit.completedDates.includes(today)) return;
    await completeHabit(studyHabit.id);
  }, [completeHabit, habits]);

  const finalizeSession = useCallback(async (durationSeconds: number) => {
    if (durationSeconds <= 0) return;
    addFocusSession(durationSeconds, { durationMinutes: Math.round(durationSeconds / 60), habit: "Study" });
    try {
      const ctx = new AudioContext();
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.frequency.value = 880;
      gain.gain.value = 0.03;
      oscillator.start();
      oscillator.stop(ctx.currentTime + 0.2);
    } catch {
      // Audio can be blocked by browser policies; session still completes.
    }
    await autoCheckStudyHabit();
    toast.success("Session completed 🎉");
  }, [addFocusSession, autoCheckStudyHabit]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          void finalizeSession(timerSeconds);
          setRunning(false);
          return timerSeconds;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [finalizeSession, running, timerSeconds]);

  const focusStats = useMemo(() => {
    const totalSeconds = focusSessions.reduce((sum, s) => sum + s.durationSeconds, 0);
    const totalHours = (totalSeconds / 3600).toFixed(1);
    const today = new Date().toISOString().split("T")[0];
    const isInCurrentWeek = (isoDate: string) => {
      const now = new Date();
      const start = new Date(now);
      start.setDate(now.getDate() - 6);
      return new Date(`${isoDate}T00:00:00`) >= new Date(start.toISOString().split("T")[0]);
    };
    const todaySeconds = focusSessions
      .filter((s) => (s.date ?? s.startedAt.split("T")[0]) === today)
      .reduce((sum, s) => sum + s.durationSeconds, 0);
    const weeklySeconds = focusSessions
      .filter((s) => isInCurrentWeek(s.date ?? s.startedAt.split("T")[0]))
      .reduce((sum, s) => sum + s.durationSeconds, 0);
    const monthMap = new Map<string, number>();
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(1);
      d.setMonth(d.getMonth() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      monthMap.set(key, 0);
    }
    for (const session of focusSessions) {
      const key = (session.date ?? session.startedAt.split("T")[0]).slice(0, 7);
      if (monthMap.has(key)) monthMap.set(key, (monthMap.get(key) ?? 0) + session.durationSeconds);
    }
    const monthlyTrend = [...monthMap.entries()].map(([key, seconds]) => {
      const [y, m] = key.split("-").map(Number);
      const label = new Date(y, (m || 1) - 1, 1).toLocaleDateString(undefined, { month: "short" });
      return { month: label, minutes: Math.round(seconds / 60) };
    });
    return {
      totalSessions: focusSessions.length,
      totalHours,
      todayMinutes: Math.round(todaySeconds / 60),
      weeklyMinutes: Math.round(weeklySeconds / 60),
      monthlyTrend,
    };
  }, [focusSessions]);

  return (
    <div className="space-y-6">
      <section className="grid md:grid-cols-3 gap-3">
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
          <p className="text-sm text-zinc-400">Mood Entries</p>
          <p className="text-2xl font-semibold">{moodEntries.length}</p>
        </div>
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
          <p className="text-sm text-zinc-400">Journal Entries</p>
          <p className="text-2xl font-semibold">{journalEntries.length}</p>
        </div>
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
          <p className="text-sm text-zinc-400">Focus Hours</p>
          <p className="text-2xl font-semibold">{focusStats.totalHours}</p>
        </div>
      </section>
      <section className="grid md:grid-cols-3 gap-3">
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
          <p className="text-sm text-zinc-400">Today Focus Time</p>
          <p className="text-2xl font-semibold">{focusStats.todayMinutes}m</p>
        </div>
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
          <p className="text-sm text-zinc-400">Weekly Focus Time</p>
          <p className="text-2xl font-semibold">{focusStats.weeklyMinutes}m</p>
        </div>
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
          <p className="text-sm text-zinc-400">Completed Sessions</p>
          <p className="text-2xl font-semibold">{focusStats.totalSessions}</p>
        </div>
      </section>

      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-xl bg-zinc-900 border border-zinc-800 p-4 space-y-3"
      >
        <h2 className="text-lg font-semibold">Mood Tracker</h2>
        <div className="flex flex-wrap gap-2">
          {(["great", "good", "okay", "low"] as const).map((mood) => (
            <button
              key={mood}
              onClick={() => {
                logMood(mood, note);
                setNote("");
              }}
              className="px-3 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 capitalize"
            >
              {mood}
            </button>
          ))}
        </div>
        <input
          className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-700"
          placeholder="Optional note about your mood today"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </motion.section>

      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-xl bg-zinc-900 border border-zinc-800 p-4 space-y-3"
      >
        <h2 className="text-lg font-semibold">Journal</h2>
        <textarea
          className="w-full min-h-28 px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-700"
          placeholder="Write your reflection..."
          value={journalText}
          onChange={(e) => setJournalText(e.target.value)}
        />
        <input
          className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-700"
          placeholder="Tags (comma separated): gratitude, wins, ideas"
          value={journalTags}
          onChange={(e) => setJournalTags(e.target.value)}
        />
        <button
          onClick={() => {
            addJournalEntry(
              journalText,
              journalTags
                .split(",")
                .map((tag) => tag.trim().toLowerCase())
                .filter(Boolean)
            );
            setJournalText("");
            setJournalTags("");
          }}
          className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500"
        >
          Save Entry
        </button>
      </motion.section>

      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-xl bg-zinc-900 border border-zinc-800 p-4 space-y-3"
      >
        <h2 className="text-lg font-semibold">Focus Timer (Pomodoro)</h2>
        <div className="flex items-center gap-2">
          <label htmlFor="custom-minutes" className="text-sm text-zinc-300">
            Duration (minutes)
          </label>
          <input
            id="custom-minutes"
            type="number"
            min={1}
            max={180}
            value={customMinutes}
            onChange={(e) => {
              const next = Number(e.target.value);
              setCustomMinutes(Number.isFinite(next) ? Math.max(1, Math.min(180, Math.round(next))) : 25);
            }}
            className="w-24 px-2 py-1 rounded-md bg-zinc-950 border border-zinc-700"
          />
        </div>
        <p className="text-4xl font-bold">{formatTime(remaining)}</p>
        <div className="flex gap-2">
          <button
            onClick={() => setRunning((v) => !v)}
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500"
          >
            {running ? "Pause" : "Start"}
          </button>
          <button
            onClick={() => {
              setRunning(false);
              setRemaining(timerSeconds);
            }}
            className="px-4 py-2 rounded-lg bg-zinc-700 hover:bg-zinc-600"
          >
            Reset
          </button>
          <button
            onClick={() => {
              const elapsed = timerSeconds - remaining;
              void finalizeSession(elapsed);
              setRunning(false);
              setRemaining(timerSeconds);
            }}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500"
          >
            Save Session
          </button>
        </div>
        <p className="text-sm text-zinc-400">Completed sessions: {focusStats.totalSessions}</p>
      </motion.section>
      <section className="rounded-xl bg-zinc-900 border border-zinc-800 p-4 space-y-3">
        <h2 className="text-lg font-semibold">Monthly Focus Trend</h2>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={focusStats.monthlyTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#3f3f46" />
              <XAxis dataKey="month" tick={{ fill: "#a1a1aa", fontSize: 11 }} />
              <YAxis tick={{ fill: "#a1a1aa", fontSize: 11 }} />
              <Tooltip />
              <Line type="monotone" dataKey="minutes" stroke="#22c55e" strokeWidth={2.5} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>
      <section className="rounded-xl bg-zinc-900 border border-zinc-800 p-4 space-y-3">
        <h2 className="text-lg font-semibold">Recent Entries</h2>
        {!journalEntries.length ? (
          <p className="text-sm text-zinc-500">
            No journal entries yet. Capture one reflection today to build your personal timeline.
          </p>
        ) : (
          journalEntries.slice(0, 5).map((entry) => (
            <div key={entry.id} className="border border-zinc-800 rounded-lg p-3 bg-zinc-950">
              <p className="text-sm">{entry.content}</p>
              <p className="text-xs text-zinc-500 mt-2">
                {entry.tags.length ? `#${entry.tags.join(" #")}` : "No tags"}
              </p>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
