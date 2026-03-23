"use client";

import { useEffect } from "react";
import { useMemo } from "react";
import { useRef } from "react";
import { useState } from "react";
import { motion } from "framer-motion";
import { HabitForm } from "@/components/habit-form";
import { HabitList } from "@/components/habit-list";
import { useHabitStore } from "@/store/useHabitStore";
import { useNotificationStore } from "@/store/useNotificationStore";
import { useSyncStore } from "@/store/useSyncStore";
import { useStreakFreezeStore } from "@/store/useStreakFreezeStore";
import { toast } from "sonner";

export default function DashboardPage() {
  const { habits, fetchAll, getStats, getGamificationStats, buyReward, equipReward, completeHabit, loading, error } =
    useHabitStore();
  const runNotificationChecks = useNotificationStore((s) => s.runNotificationChecks);
  const { init: initSync, pendingCount, isOnline, hydrated, refreshPendingCount } = useSyncStore();
  const { usedDates, getAvailable, consumeFreezeForDate, ensureWeek } = useStreakFreezeStore();
  const stats = getStats();
  const game = getGamificationStats();
  const today = new Date().toISOString().split("T")[0];
  const [showReminder, setShowReminder] = useState(false);
  const [focusOpen, setFocusOpen] = useState(false);
  const [xpPulse, setXpPulse] = useState<number | null>(null);
  const prevCompletedRef = useRef(0);

  const todayProgress = useMemo(() => {
    const total = habits.length;
    const completed = habits.filter((habit) => habit.completedDates.includes(today)).length;
    return { total, completed };
  }, [habits, today]);
  const todayScore = useMemo(() => {
    if (!todayProgress.total) return 0;
    return Math.round((todayProgress.completed / todayProgress.total) * 100);
  }, [todayProgress]);
  const todayMissingHabits = useMemo(
    () => habits.filter((habit) => !habit.completedDates.includes(today)).map((habit) => habit.title),
    [habits, today]
  );
  const levelProgressPct = useMemo(() => {
    const totalLevelRange = game.xpIntoLevel + game.xpToNextLevel;
    if (!totalLevelRange) return 0;
    return Math.max(0, Math.min(100, Math.round((game.xpIntoLevel / totalLevelRange) * 100)));
  }, [game.xpIntoLevel, game.xpToNextLevel]);
  const focusMessage = useMemo(() => {
    if (!todayProgress.total) return "Add a habit to start today.";
    const left = todayProgress.total - todayProgress.completed;
    if (left <= 0) return "You're doing great today!";
    if (left === 1) return "1 habit left to complete";
    return `${left} habits left to complete`;
  }, [todayProgress.completed, todayProgress.total]);

  const weeklySummary = useMemo(() => {
    const dates: string[] = [];
    for (let i = 0; i < 7; i += 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      dates.push(d.toISOString().split("T")[0]);
    }
    const items = habits.map((habit) => ({
      habit,
      done: dates.reduce((count, date) => count + (habit.completedDates.includes(date) ? 1 : 0), 0),
    }));
    const totalCompleted = items.reduce((sum, item) => sum + item.done, 0);
    const totalExpected = habits.length * 7;
    const best = items.length ? [...items].sort((a, b) => b.done - a.done)[0] : null;
    const weakest = items.length ? [...items].sort((a, b) => a.done - b.done)[0] : null;
    return { totalCompleted, totalExpected, best, weakest };
  }, [habits]);

  const weeklyStory = useMemo(() => {
    const currentWeek: string[] = [];
    const previousWeek: string[] = [];
    for (let i = 0; i < 7; i += 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      currentWeek.push(d.toISOString().split("T")[0]);
      const p = new Date();
      p.setDate(p.getDate() - (i + 7));
      previousWeek.push(p.toISOString().split("T")[0]);
    }
    const currentCompleted = habits.reduce(
      (sum, habit) => sum + currentWeek.reduce((c, date) => c + (habit.completedDates.includes(date) ? 1 : 0), 0),
      0
    );
    const previousCompleted = habits.reduce(
      (sum, habit) => sum + previousWeek.reduce((c, date) => c + (habit.completedDates.includes(date) ? 1 : 0), 0),
      0
    );
    const improvementPct =
      previousCompleted > 0
        ? Math.round(((currentCompleted - previousCompleted) / previousCompleted) * 100)
        : currentCompleted > 0
        ? 100
        : 0;
    const items = habits.map((habit) => ({
      habit,
      done: currentWeek.reduce((count, date) => count + (habit.completedDates.includes(date) ? 1 : 0), 0),
    }));
    const best = items.length ? [...items].sort((a, b) => b.done - a.done)[0] : null;
    const weakest = items.length ? [...items].sort((a, b) => a.done - b.done)[0] : null;
    return { currentCompleted, previousCompleted, improvementPct, best, weakest };
  }, [habits]);

  const behaviorInsights = useMemo(() => {
    const toDay = (iso: string) => new Date(`${iso}T00:00:00`).getDay();
    return habits.slice(0, 4).map((habit) => {
      const weekends = habit.completedDates.filter((d) => [0, 6].includes(toDay(d))).length;
      const weekdays = habit.completedDates.filter((d) => ![0, 6].includes(toDay(d))).length;
      const sorted = [...habit.completedDates].sort();
      let streak = 0;
      let bestStreak = 0;
      for (let i = 1; i < sorted.length; i += 1) {
        const prev = new Date(`${sorted[i - 1]}T00:00:00`);
        const cur = new Date(`${sorted[i]}T00:00:00`);
        const diff = Math.round((cur.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
        streak = diff === 1 ? streak + 1 : 1;
        bestStreak = Math.max(bestStreak, streak);
      }
      const insight =
        weekends < weekdays * 0.35
          ? "You often miss this habit on weekends."
          : weekdays >= weekends
          ? "Your best performance is on weekdays."
          : "Your consistency is balanced across the week.";
      const streakNote =
        bestStreak >= 3 ? `You usually complete this habit ${bestStreak} days in a row.` : "Try building a 3-day streak.";
      return { id: habit.id, title: habit.title, insight, streakNote };
    });
  }, [habits]);
  const offlineCoachInsights = useMemo(() => {
    const dates14: string[] = [];
    for (let i = 13; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      dates14.push(d.toISOString().split("T")[0]);
    }
    const weekdayDone = { done: 0, total: 0 };
    const weekendDone = { done: 0, total: 0 };
    const dayStats = Array.from({ length: 7 }, () => ({ done: 0, total: 0 }));
    for (const date of dates14) {
      const day = new Date(`${date}T00:00:00`).getDay();
      const total = habits.length;
      const done = habits.reduce((sum, habit) => sum + (habit.completedDates.includes(date) ? 1 : 0), 0);
      dayStats[day].done += done;
      dayStats[day].total += total;
      if (day === 0 || day === 6) {
        weekendDone.done += done;
        weekendDone.total += total;
      } else {
        weekdayDone.done += done;
        weekdayDone.total += total;
      }
    }
    const current7 = dates14.slice(7);
    const previous7 = dates14.slice(0, 7);
    const currentDone = habits.reduce(
      (sum, habit) => sum + current7.reduce((count, d) => count + (habit.completedDates.includes(d) ? 1 : 0), 0),
      0
    );
    const previousDone = habits.reduce(
      (sum, habit) => sum + previous7.reduce((count, d) => count + (habit.completedDates.includes(d) ? 1 : 0), 0),
      0
    );
    const weekdaysRate = weekdayDone.total ? Math.round((weekdayDone.done / weekdayDone.total) * 100) : 0;
    const weekendRate = weekendDone.total ? Math.round((weekendDone.done / weekendDone.total) * 100) : 0;
    const weakestDayIndex = dayStats
      .map((v, idx) => ({ idx, rate: v.total ? v.done / v.total : 1 }))
      .sort((a, b) => a.rate - b.rate)[0]?.idx;
    const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    return [
      weekdaysRate > weekendRate + 8
        ? "You perform better on weekdays."
        : "Your weekday and weekend rhythm is fairly balanced.",
      currentDone < previousDone
        ? "Your consistency dropped this week. Try one tiny win before noon."
        : "You're maintaining momentum this week.",
      weakestDayIndex !== undefined
        ? `Try reducing habit load on ${dayNames[weakestDayIndex]}s.`
        : "Keep your daily habit count realistic to protect consistency.",
    ];
  }, [habits]);

  const goalProgress = useMemo(() => {
    const dates: string[] = [];
    for (let i = 0; i < 7; i += 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      dates.push(d.toISOString().split("T")[0]);
    }
    return habits.map((habit) => {
      const done = dates.reduce((count, date) => count + (habit.completedDates.includes(date) ? 1 : 0), 0);
      const target = habit.weeklyTarget ?? 5;
      const pct = Math.min(100, Math.round((done / target) * 100));
      return { id: habit.id, title: habit.title, done, target, pct };
    });
  }, [habits]);

  const milestoneBadges = useMemo(() => {
    const streak = stats.currentStreak;
    return [
      { label: "⭐ Starter", unlocked: streak >= 3, requirement: "3-day streak" },
      { label: "🔥 Consistent", unlocked: streak >= 7, requirement: "7-day streak" },
      { label: "🏆 Master", unlocked: streak >= 30, requirement: "30-day streak" },
    ];
  }, [stats.currentStreak]);

  const effectiveCurrentStreak = useMemo(() => {
    const completedDates = new Set<string>();
    for (const habit of habits) {
      for (const d of habit.completedDates) completedDates.add(d);
    }
    for (const d of usedDates) completedDates.add(d);
    let streak = 0;
    const cursor = new Date();
    while (true) {
      const key = cursor.toISOString().split("T")[0];
      if (completedDates.has(key)) {
        streak += 1;
        cursor.setDate(cursor.getDate() - 1);
      } else {
        break;
      }
    }
    return streak;
  }, [habits, usedDates]);

  const missedDayInsight = useMemo(() => {
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const dates: string[] = [];
    for (let i = 13; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      dates.push(d.toISOString().split("T")[0]);
    }
    const agg = Array.from({ length: 7 }, (_, idx) => ({ idx, total: 0, done: 0 }));
    for (const date of dates) {
      const dayIdx = new Date(`${date}T00:00:00`).getDay();
      agg[dayIdx].total += habits.length;
      agg[dayIdx].done += habits.reduce((sum, h) => sum + (h.completedDates.includes(date) ? 1 : 0), 0);
    }
    const weakest = agg
      .map((d) => ({ day: days[d.idx], rate: d.total ? d.done / d.total : 0 }))
      .sort((a, b) => a.rate - b.rate)[0];
    return weakest ? `You often miss habits on ${weakest.day}s` : "Track a few more days to unlock miss-day insight.";
  }, [habits]);

  const heatmap = useMemo(() => {
    const dates: string[] = [];
    for (let i = 29; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      dates.push(d.toISOString().split("T")[0]);
    }
    return dates.map((date) => {
      const count = habits.reduce((sum, habit) => sum + (habit.completedDates.includes(date) ? 1 : 0), 0);
      const ratio = habits.length ? count / habits.length : 0;
      let intensity = 0;
      if (ratio > 0 && ratio <= 0.33) intensity = 1;
      if (ratio > 0.33 && ratio <= 0.66) intensity = 2;
      if (ratio > 0.66) intensity = 3;
      return { date, count, intensity };
    });
  }, [habits]);

  useEffect(() => {
    void fetchAll();
    initSync();
    void refreshPendingCount();
    ensureWeek();
  }, [ensureWeek, fetchAll, initSync, refreshPendingCount]);

  useEffect(() => {
    runNotificationChecks(habits);
    const id = window.setInterval(() => runNotificationChecks(useHabitStore.getState().habits), 60 * 1000);
    return () => window.clearInterval(id);
  }, [habits, runNotificationChecks]);

  useEffect(() => {
    if (!habits.length) return;
    if (todayProgress.completed > 0) return;
    if (stats.currentStreak <= 0) return;
    if (getAvailable() <= 0) return;
    const used = consumeFreezeForDate(today);
    if (used) {
      toast("Streak saved using freeze");
    }
  }, [consumeFreezeForDate, getAvailable, habits.length, stats.currentStreak, today, todayProgress.completed]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      const completed = habits.filter((habit) => habit.completedDates.includes(today)).length;
      setShowReminder(habits.length > 0 && completed === 0);
    }, 1200);
    return () => window.clearTimeout(id);
  }, [habits, today]);

  useEffect(() => {
    const prev = prevCompletedRef.current;
    const now = todayProgress.completed;
    if (now > prev) {
      setXpPulse((now - prev) * 10);
      const id = window.setTimeout(() => setXpPulse(null), 1200);
      prevCompletedRef.current = now;
      return () => window.clearTimeout(id);
    }
    prevCompletedRef.current = now;
    return undefined;
  }, [todayProgress.completed]);

  return (
    <div className="space-y-6">
      <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl bg-zinc-900 border border-zinc-800 p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Today Summary</h2>
            <p className="text-sm text-zinc-400">
              Completed: {todayProgress.completed} / {todayProgress.total} habits
            </p>
          </div>
          <p className="text-sm text-zinc-400">Completion: {todayScore}%</p>
        </div>
        <div className="h-2.5 rounded-full bg-zinc-800 overflow-hidden">
          <motion.div initial={{ width: 0 }} animate={{ width: `${todayScore}%` }} transition={{ duration: 0.35 }} className="h-full bg-emerald-500" />
        </div>
        <div className="grid md:grid-cols-2 gap-2 text-sm">
          <p className="text-zinc-300">🔥 Current streak: {effectiveCurrentStreak}</p>
          <p className="text-zinc-300">⚠️ Missed: {todayMissingHabits.length ? todayMissingHabits.join(", ") : "None"}</p>
        </div>
      </motion.section>

      <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl bg-zinc-900 border border-zinc-800 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Today Score</h2>
          <button
            onClick={() => setFocusOpen(true)}
            className="px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-medium"
          >
            Start Today
          </button>
        </div>
        <p className="text-sm text-zinc-400">{todayScore}/100</p>
        <div className="h-3 rounded-full bg-zinc-800 overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${todayScore}%` }}
            transition={{ duration: 0.35 }}
            className="h-full bg-emerald-500"
          />
        </div>
        <p className="text-xs text-zinc-400">{focusMessage}</p>
      </motion.section>

      {todayProgress.total > 0 && todayProgress.completed === 0 ? (
        <motion.section initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-xl bg-amber-950/40 border border-amber-600 p-4">
          <p className="text-sm text-amber-200">⚠️ Complete at least one habit today to maintain your streak</p>
        </motion.section>
      ) : null}

      <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl bg-zinc-900 border border-zinc-800 p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Today&apos;s Focus</h2>
          <p className="text-sm text-zinc-400">
            {todayProgress.completed}/{todayProgress.total} done
          </p>
        </div>
        {habits.length ? (
          <div className="space-y-3">
            <div className="h-2.5 rounded-full bg-zinc-800 overflow-hidden">
              <motion.div initial={{ width: 0 }} animate={{ width: `${todayScore}%` }} className="h-full bg-indigo-500" />
            </div>
            <div className="grid md:grid-cols-2 gap-3">
            {habits.map((habit) => {
              const done = habit.completedDates.includes(today);
              return (
                <motion.div
                  key={habit.id}
                  whileHover={{ scale: 1.01 }}
                  className={`rounded-lg border p-3 flex items-center justify-between ${
                    done ? "border-zinc-800 bg-zinc-950" : "border-indigo-700/50 bg-zinc-950"
                  }`}
                >
                  <p className="font-medium">{habit.title}</p>
                  <button
                    onClick={() => {
                      if (!done)
                        void completeHabit(habit.id).then(() => {
                          toast.success("Habit completed ✅", { description: "Streak increased 🔥" });
                        });
                    }}
                    disabled={done}
                    className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
                      done ? "bg-emerald-700 text-white opacity-80" : "bg-indigo-600 hover:bg-indigo-500 text-white"
                    }`}
                  >
                    {done ? "Done ✓" : "Check In"}
                  </button>
                </motion.div>
              );
            })}
            </div>
          </div>
        ) : (
          <p className="text-sm text-zinc-500">No habits yet. Add your first habit to build today&apos;s focus list.</p>
        )}
      </motion.section>

      {showReminder ? (
        <motion.section initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-xl bg-amber-950/40 border border-amber-700 p-4">
          <p className="text-sm text-amber-200">You haven&apos;t completed today&apos;s habits yet.</p>
        </motion.section>
      ) : null}

      <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="grid lg:grid-cols-2 gap-3">
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4 space-y-3">
          <h3 className="font-semibold">Habit Intelligence</h3>
          {behaviorInsights.length ? (
            behaviorInsights.map((item) => (
              <div key={item.id} className="rounded-lg border border-zinc-800 bg-zinc-950 p-3">
                <p className="font-medium text-sm">{item.title}</p>
                <p className="text-xs text-zinc-400 mt-1">{item.insight}</p>
                <p className="text-xs text-zinc-500 mt-1">{item.streakNote}</p>
              </div>
            ))
          ) : (
            <p className="text-sm text-zinc-500">Insights will appear after a few check-ins.</p>
          )}
        </div>
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4 space-y-2">
          <h3 className="font-semibold">AI Coach (Offline Smart Mode)</h3>
          <div className="space-y-2">
            {offlineCoachInsights.map((insight) => (
              <p key={insight} className="text-sm text-zinc-300">
                {insight}
              </p>
            ))}
          </div>
        </div>
      </motion.section>

      <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="grid lg:grid-cols-2 gap-3">
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4 space-y-2">
          <h3 className="font-semibold">Weekly Story</h3>
          <p className="text-sm text-zinc-300">
            {weeklyStory.improvementPct >= 0 ? "You improved" : "You dipped"} by {Math.abs(weeklyStory.improvementPct)}%
          </p>
          <p className="text-sm text-zinc-300">You completed {weeklyStory.currentCompleted} habits this week</p>
          <p className="text-sm text-emerald-300">
            Best: {weeklyStory.best ? `${weeklyStory.best.habit.title} (${weeklyStory.best.done} days)` : "N/A"}
          </p>
          <p className="text-sm text-amber-300">
            Weakest: {weeklyStory.weakest ? `${weeklyStory.weakest.habit.title} (${weeklyStory.weakest.done} days)` : "N/A"}
          </p>
        </div>
      </motion.section>

      <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl bg-zinc-900 border border-zinc-800 p-4 space-y-3">
        <h3 className="font-semibold">Goal Targets</h3>
        {goalProgress.length ? (
          goalProgress.map((item) => (
            <div key={item.id} className="space-y-1">
              <div className="flex items-center justify-between text-sm">
                <span>{item.title}</span>
                <span className="text-zinc-400">
                  {item.done}/{item.target} days
                </span>
              </div>
              <div className="h-2 rounded bg-zinc-800 overflow-hidden">
                <div className="h-full bg-emerald-500" style={{ width: `${item.pct}%` }} />
              </div>
            </div>
          ))
        ) : (
          <p className="text-sm text-zinc-500">No goals yet.</p>
        )}
      </motion.section>

      <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="grid md:grid-cols-5 gap-3">
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
          <p className="text-sm text-zinc-400">Current Streak</p>
          <p className="text-2xl font-semibold">{effectiveCurrentStreak}</p>
          <p className="text-xs text-zinc-500 mt-1">Base: {stats.currentStreak}</p>
        </div>
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
          <p className="text-sm text-zinc-400">Longest Streak</p>
          <p className="text-2xl font-semibold">{stats.longestStreak}</p>
        </div>
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
          <p className="text-sm text-zinc-400">Daily Completion</p>
          <p className="text-2xl font-semibold">{stats.dailyCompletionRate.toFixed(0)}%</p>
        </div>
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
          <p className="text-sm text-zinc-400">Missed Today</p>
          <p className="text-2xl font-semibold">{stats.missedTodayCount}</p>
        </div>
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
          <p className="text-sm text-zinc-400">Sync Queue</p>
          <p className="text-2xl font-semibold">{pendingCount}</p>
          <p className="text-xs text-zinc-500 mt-1">{hydrated ? (isOnline ? "Online" : "Offline") : "Checking..."}</p>
        </div>
      </motion.section>

      <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-zinc-300">{missedDayInsight}</p>
          <p className="text-xs text-zinc-400">Streak Freeze Available: {getAvailable()}</p>
        </div>
      </motion.section>

      <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl bg-zinc-900 border border-zinc-800 p-4 space-y-3">
        <h3 className="font-semibold">Streak Rewards</h3>
        <div className="grid md:grid-cols-3 gap-3">
          {milestoneBadges.map((badge) => (
            <motion.div
              key={badge.label}
              whileHover={{ scale: 1.01 }}
              className={`rounded-lg border p-3 ${
                badge.unlocked ? "border-emerald-600 bg-emerald-950/30" : "border-zinc-800 bg-zinc-950"
              }`}
            >
              <p className="font-medium">{badge.label}</p>
              <p className={`text-xs mt-1 ${badge.unlocked ? "text-emerald-300" : "text-zinc-500"}`}>
                {badge.unlocked ? "Unlocked" : `Locked - ${badge.requirement}`}
              </p>
            </motion.div>
          ))}
        </div>
      </motion.section>

      <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="grid lg:grid-cols-2 gap-3">
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4 space-y-2">
          <h3 className="font-semibold">Weekly Summary</h3>
          <p className="text-sm text-zinc-300">
            This week: {weeklySummary.totalCompleted}/{weeklySummary.totalExpected} completed
          </p>
          <p className="text-sm text-emerald-300">
            Best: {weeklySummary.best ? `${weeklySummary.best.habit.title} (${weeklySummary.best.done} days)` : "N/A"}
          </p>
          <p className="text-sm text-amber-300">
            Needs focus: {weeklySummary.weakest ? `${weeklySummary.weakest.habit.title} (${weeklySummary.weakest.done} days)` : "N/A"}
          </p>
        </div>
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4 space-y-2">
          <h3 className="font-semibold">30-Day Activity Heatmap</h3>
          <div className="grid grid-cols-10 gap-1">
            {heatmap.map((cell) => (
              <motion.div
                key={cell.date}
                whileHover={{ scale: 1.08 }}
                title={`${cell.date}: ${cell.count} completions`}
                className={[
                  "h-5 rounded",
                  cell.intensity === 0 && "bg-zinc-800",
                  cell.intensity === 1 && "bg-emerald-900",
                  cell.intensity === 2 && "bg-emerald-600",
                  cell.intensity === 3 && "bg-emerald-400",
                ]
                  .filter(Boolean)
                  .join(" ")}
              />
            ))}
          </div>
          <p className="text-xs text-zinc-500">Lighter means lower activity, darker green means higher completion density.</p>
        </div>
      </motion.section>
      <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="grid md:grid-cols-3 gap-3">
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
          <p className="text-sm text-zinc-400">7d Completion</p>
          <p className="text-2xl font-semibold">{stats.completionRate7d.toFixed(0)}%</p>
        </div>
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
          <p className="text-sm text-zinc-400">30d Completion</p>
          <p className="text-2xl font-semibold">{stats.completionRate30d.toFixed(0)}%</p>
        </div>
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
          <p className="text-sm text-zinc-400">Consistency Score</p>
          <p className="text-2xl font-semibold">{stats.consistencyScore.toFixed(0)}</p>
        </div>
      </motion.section>
      <section className="grid md:grid-cols-3 gap-3">
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
          <p className="text-sm text-zinc-400">Level</p>
          <p className="text-2xl font-semibold">{game.level}</p>
          <div className="h-2 rounded bg-zinc-800 overflow-hidden mt-2">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${levelProgressPct}%` }}
              transition={{ duration: 0.35 }}
              className="h-full bg-indigo-500"
            />
          </div>
          <p className="text-xs text-zinc-500 mt-1">
            {game.xpIntoLevel} XP in level - {game.xpToNextLevel} XP to next
          </p>
        </div>
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
          <p className="text-sm text-zinc-400">Total XP</p>
          <p className="text-2xl font-semibold">{game.totalXp}</p>
          {xpPulse ? (
            <motion.p initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="text-xs text-emerald-400 mt-1">
              +{xpPulse} XP
            </motion.p>
          ) : null}
          <p className="text-xs text-zinc-500 mt-1">Spendable: {game.spendableXp} XP</p>
        </div>
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
          <p className="text-sm text-zinc-400">Badges</p>
          <p className="text-sm font-medium mt-1">{game.badges.length ? game.badges.join(", ") : "No badges yet"}</p>
        </div>
      </section>
      <section className="grid md:grid-cols-2 gap-3">
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
          <p className="text-sm text-zinc-400">Avatar Evolution</p>
          <p className="text-2xl font-semibold mt-1">{game.avatarTier}</p>
          <p className="text-xs text-zinc-500 mt-1">
            Equipped: {game.equippedRewardId ?? "Default Avatar"}
          </p>
        </div>
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
          <p className="text-sm text-zinc-400">Reward Shop</p>
          <div className="mt-2 space-y-2">
            {game.rewardCatalog.map((reward) => {
              const owned = game.ownedRewardIds.includes(reward.id);
              const equipped = game.equippedRewardId === reward.id;
              return (
                <div key={reward.id} className="flex items-center justify-between text-sm">
                  <span>
                    {reward.name} ({reward.costXp} XP)
                  </span>
                  {owned ? (
                    <button
                      onClick={() => {
                        void equipReward(reward.id);
                      }}
                      className="px-2 py-1 rounded bg-zinc-700 hover:bg-zinc-600"
                    >
                      {equipped ? "Equipped" : "Equip"}
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        void buyReward(reward.id);
                      }}
                      className="px-2 py-1 rounded bg-indigo-600 hover:bg-indigo-500"
                    >
                      Buy
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
      <section className="grid md:grid-cols-2 gap-3">
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
          <p className="text-sm text-zinc-400">Daily Challenge</p>
          <p className="font-medium mt-1">{game.dailyChallenge.label}</p>
          <p className="text-sm mt-2">
            Progress: {game.dailyChallenge.progress}/{game.dailyChallenge.goal}{" "}
            {game.dailyChallenge.completed ? "✅" : ""}
          </p>
        </div>
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
          <p className="text-sm text-zinc-400">Weekly Challenge</p>
          <p className="font-medium mt-1">{game.weeklyChallenge.label}</p>
          <p className="text-sm mt-2">
            Progress: {game.weeklyChallenge.progress}/{game.weeklyChallenge.goal}{" "}
            {game.weeklyChallenge.completed ? "✅" : ""}
          </p>
        </div>
      </section>
      <section className="rounded-xl bg-zinc-900 border border-zinc-800 p-4 space-y-4">
        <h2 className="text-lg font-semibold">Create Habit</h2>
        <HabitForm />
      </section>
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-xl bg-zinc-900 border border-zinc-800 p-4 space-y-4"
      >
        <h2 className="text-lg font-semibold">Your Habits</h2>
        {error ? <p className="text-sm text-rose-400">{error}</p> : null}
        {loading ? <p className="text-zinc-400">Loading habits...</p> : <HabitList />}
      </motion.section>

      {focusOpen ? (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-zinc-950 border border-zinc-800 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">Today Focus Mode</h2>
              <button
                onClick={() => setFocusOpen(false)}
                className="px-3 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-sm"
              >
                Close
              </button>
            </div>
            <div className="space-y-3 max-h-[65vh] overflow-auto">
              {habits.map((habit) => {
                const done = habit.completedDates.includes(today);
                return (
                  <motion.div
                    key={`focus-${habit.id}`}
                    whileTap={{ scale: 0.99 }}
                    className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 flex items-center justify-between"
                  >
                    <p className="font-medium text-lg">{habit.title}</p>
                    <button
                      disabled={done}
                      onClick={() => {
                        if (done) return;
                        void completeHabit(habit.id).then(() => {
                          toast.success("Habit completed ✅", { description: "Streak increased 🔥" });
                        });
                      }}
                      className={`px-6 py-3 rounded-xl text-base font-semibold ${
                        done ? "bg-emerald-700 opacity-70" : "bg-indigo-600 hover:bg-indigo-500"
                      }`}
                    >
                      {done ? "Done ✓" : "Check"}
                    </button>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
