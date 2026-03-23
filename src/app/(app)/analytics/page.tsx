"use client";

import { useEffect, useMemo } from "react";
import {
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from "recharts";
import { useHabitStore } from "@/store/useHabitStore";

function lastNDates(n: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < n; i += 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    out.push(d.toISOString().split("T")[0]);
  }
  return out.reverse();
}

export default function AnalyticsPage() {
  const { habits, logs, fetchAll } = useHabitStore();
  const mounted = typeof window !== "undefined";

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  const trend14d = useMemo(() => {
    const dates = lastNDates(14);
    const setByHabit = new Map<string, Set<string>>();
    for (const habit of habits) {
      setByHabit.set(habit.id, new Set(habit.completedDates));
    }
    return dates.map((date) => {
      let completed = 0;
      for (const habit of habits) {
        if (setByHabit.get(habit.id)?.has(date)) completed += 1;
      }
      const expected = Math.max(1, habits.length);
      const pct = Math.round((completed / expected) * 100);
      const short = new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" });
      return { date, label: short, completed, pct };
    });
  }, [habits]);

  const weeklyTrend = useMemo(() => {
    const out: Array<{ week: string; completionPct: number }> = [];
    for (let w = 5; w >= 0; w -= 1) {
      const start = new Date();
      start.setDate(start.getDate() - w * 7 - 6);
      const weekDates: string[] = [];
      for (let i = 0; i < 7; i += 1) {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        weekDates.push(d.toISOString().split("T")[0]);
      }
      let done = 0;
      for (const habit of habits) {
        const set = new Set(habit.completedDates);
        for (const d of weekDates) if (set.has(d)) done += 1;
      }
      const expected = Math.max(1, habits.length * 7);
      const completionPct = Math.round((done / expected) * 100);
      out.push({ week: `W${6 - w}`, completionPct });
    }
    return out;
  }, [habits]);

  const monthlyTrend = useMemo(() => {
    const out: Array<{ month: string; completionPct: number }> = [];
    for (let m = 5; m >= 0; m -= 1) {
      const base = new Date();
      base.setDate(1);
      base.setMonth(base.getMonth() - m);
      const year = base.getFullYear();
      const month = base.getMonth();
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const monthDates: string[] = [];
      for (let d = 1; d <= daysInMonth; d += 1) {
        const iso = new Date(year, month, d).toISOString().split("T")[0];
        monthDates.push(iso);
      }
      let done = 0;
      for (const habit of habits) {
        const set = new Set(habit.completedDates);
        for (const d of monthDates) if (set.has(d)) done += 1;
      }
      const expected = Math.max(1, habits.length * monthDates.length);
      const completionPct = Math.round((done / expected) * 100);
      out.push({
        month: base.toLocaleDateString(undefined, { month: "short" }),
        completionPct,
      });
    }
    return out;
  }, [habits]);

  const categoryData = useMemo(() => {
    const byCategory = new Map<string, { completed: number; expected: number }>();
    const dates30 = lastNDates(30);
    for (const habit of habits) {
      const current = byCategory.get(habit.category) ?? { completed: 0, expected: 0 };
      current.expected += dates30.length;
      const set = new Set(habit.completedDates);
      for (const d of dates30) {
        if (set.has(d)) current.completed += 1;
      }
      byCategory.set(habit.category, current);
    }
    return [...byCategory.entries()].map(([category, values]) => ({
      category,
      score: values.expected ? Math.round((values.completed / values.expected) * 100) : 0,
    }));
  }, [habits]);

  const prediction = useMemo(() => {
    const weekdayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const scores = Array.from({ length: 7 }, (_, i) => ({ day: weekdayNames[i], done: 0, total: 0 }));
    const dates30 = lastNDates(30);
    const habitCount = habits.length;

    for (const date of dates30) {
      const dayIdx = new Date(`${date}T00:00:00`).getDay();
      scores[dayIdx].total += habitCount;
    }
    for (const habit of habits) {
      const doneSet = new Set(habit.completedDates);
      for (const date of dates30) {
        if (doneSet.has(date)) {
          const dayIdx = new Date(`${date}T00:00:00`).getDay();
          scores[dayIdx].done += 1;
        }
      }
    }
    const withRates = scores.map((item) => ({
      ...item,
      rate: item.total ? (item.done / item.total) * 100 : 0,
    }));
    const weakest = withRates.reduce((a, b) => (a.rate < b.rate ? a : b), withRates[0] ?? { day: "N/A", rate: 0 });
    const avgRate = withRates.reduce((sum, d) => sum + d.rate, 0) / (withRates.length || 1);
    const failureRisk = Math.max(0, Math.min(100, Math.round(100 - avgRate)));
    const performanceScore = Math.round(avgRate * 0.7 + Math.max(0, 100 - failureRisk) * 0.3);
    return { weakestDay: weakest.day, failureRisk, performanceScore, weekdayRates: withRates };
  }, [habits]);

  const heatmapData = useMemo(() => {
    const dates = lastNDates(84);
    const setByHabit = habits.map((h) => new Set(h.completedDates));
    return dates.map((date) => {
      let count = 0;
      for (const completed of setByHabit) if (completed.has(date)) count += 1;
      const ratio = habits.length ? count / habits.length : 0;
      const intensity = ratio === 0 ? 0 : ratio <= 0.33 ? 1 : ratio <= 0.66 ? 2 : 3;
      const tooltipDate = new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" });
      const tooltip = `${count} habits completed on ${tooltipDate}`;
      return { date, count, intensity, tooltip };
    });
  }, [habits]);

  const weeklyComparison = useMemo(() => {
    const current = lastNDates(7);
    const previous = lastNDates(14).slice(0, 7);
    const currentDone = habits.reduce(
      (sum, habit) => sum + current.reduce((count, date) => count + (habit.completedDates.includes(date) ? 1 : 0), 0),
      0
    );
    const previousDone = habits.reduce(
      (sum, habit) => sum + previous.reduce((count, date) => count + (habit.completedDates.includes(date) ? 1 : 0), 0),
      0
    );
    const improvement = previousDone > 0 ? Math.round(((currentDone - previousDone) / previousDone) * 100) : currentDone > 0 ? 100 : 0;
    return { currentDone, previousDone, improvement };
  }, [habits]);

  const dayInsights = useMemo(() => {
    const sorted = [...prediction.weekdayRates].sort((a, b) => b.rate - a.rate);
    const most = sorted[0] ?? { day: "N/A", rate: 0 };
    const weak = sorted[sorted.length - 1] ?? { day: "N/A", rate: 0 };
    return { most, weak };
  }, [prediction.weekdayRates]);
  const smartInsights = useMemo(() => {
    const weekdayAvg =
      prediction.weekdayRates
        .filter((d) => !["Sun", "Sat"].includes(d.day))
        .reduce((sum, d) => sum + d.rate, 0) / 5;
    const weekendAvg =
      prediction.weekdayRates
        .filter((d) => ["Sun", "Sat"].includes(d.day))
        .reduce((sum, d) => sum + d.rate, 0) / 2;
    return [
      weekdayAvg > weekendAvg ? "You are most consistent on weekdays." : "Your weekday/weekend consistency is balanced.",
      `Your weakest day is ${dayInsights.weak.day}.`,
      `Consistency ${weeklyComparison.improvement >= 0 ? "improved" : "dropped"} by ${Math.abs(
        weeklyComparison.improvement
      )}% this week.`,
    ];
  }, [dayInsights.weak.day, prediction.weekdayRates, weeklyComparison.improvement]);

  const hasMeaningfulData = logs.length > 0 || habits.length > 0;
  const hasCategoryData = categoryData.length > 0;
  const safeTrend14d = trend14d.some((d) => d.completed > 0)
    ? trend14d
    : trend14d.map((d, idx) => ({ ...d, completed: idx % 3 === 0 ? 1 : 0, pct: idx % 3 === 0 ? 10 : 0 }));
  const safeWeeklyTrend = weeklyTrend.some((d) => d.completionPct > 0)
    ? weeklyTrend
    : weeklyTrend.map((d, idx) => ({ ...d, completionPct: 10 + idx * 2 }));
  const safeMonthlyTrend = monthlyTrend.some((d) => d.completionPct > 0)
    ? monthlyTrend
    : monthlyTrend.map((d, idx) => ({ ...d, completionPct: 12 + idx * 3 }));

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
        <h2 className="text-lg font-semibold mb-4">Heatmap (Last 12 Weeks)</h2>
        <div className="grid grid-cols-10 md:grid-cols-21 gap-1.5">
          {heatmapData.map((cell) => (
            <div key={`wrap-${cell.date}`} className="relative group">
              <div
              key={cell.date}
              title={cell.tooltip}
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
              <div className="absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-zinc-950 border border-zinc-700 px-2 py-1 text-[10px] text-zinc-200 opacity-0 group-hover:opacity-100 pointer-events-none transition">
                {cell.tooltip}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-end gap-2 text-xs text-zinc-400">
          <span>Less</span>
          <span className="h-3 w-3 rounded bg-zinc-800" />
          <span className="h-3 w-3 rounded bg-emerald-900" />
          <span className="h-3 w-3 rounded bg-emerald-600" />
          <span className="h-3 w-3 rounded bg-emerald-400" />
          <span>More</span>
        </div>
      </div>

      <div className="grid md:grid-cols-4 gap-3">
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
          <p className="text-sm text-zinc-400">Most Consistent Day</p>
          <p className="text-2xl font-semibold">{dayInsights.most.day}</p>
          <p className="text-xs text-zinc-500 mt-1">{Math.round(dayInsights.most.rate)}% completion</p>
        </div>
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
          <p className="text-sm text-zinc-400">Weakest Day</p>
          <p className="text-2xl font-semibold">{dayInsights.weak.day}</p>
          <p className="text-xs text-zinc-500 mt-1">{Math.round(dayInsights.weak.rate)}% completion</p>
        </div>
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
          <p className="text-sm text-zinc-400">Best Streak</p>
          <p className="text-2xl font-semibold">{useHabitStore.getState().getStats().longestStreak}</p>
          <p className="text-xs text-zinc-500 mt-1">Longest consecutive run</p>
        </div>
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
          <p className="text-sm text-zinc-400">Weekly Improvement</p>
          <p className="text-2xl font-semibold">
            {weeklyComparison.improvement >= 0 ? "↑" : "↓"} {Math.abs(weeklyComparison.improvement)}%
          </p>
          <p className="text-xs text-zinc-500 mt-1">
            {weeklyComparison.currentDone}/{weeklyComparison.previousDone || 0} completions
          </p>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
          <h2 className="text-lg font-semibold mb-4">Weekly Completion Trend</h2>
          {mounted && hasMeaningfulData ? (
            <div className="h-64 min-h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={safeWeeklyTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#3f3f46" />
                  <XAxis dataKey="week" tick={{ fill: "#a1a1aa", fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fill: "#a1a1aa", fontSize: 11 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="completionPct" stroke="#22c55e" strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-zinc-500">Track more data to see insights</p>
          )}
        </div>
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
          <h2 className="text-lg font-semibold mb-4">Category Progress</h2>
          {hasCategoryData ? (
            <div className="space-y-3">
              {categoryData.map((item) => (
                <div key={item.category}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="capitalize text-zinc-300">{item.category}</span>
                    <span className="text-zinc-400">{item.score}%</span>
                  </div>
                  <div className="h-2 mt-1 rounded bg-zinc-800 overflow-hidden">
                    <div className="h-full bg-emerald-500" style={{ width: `${item.score}%` }} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-zinc-500">Track more data to see insights</p>
          )}
        </div>
      </div>

      <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4 space-y-2">
        <h2 className="text-lg font-semibold">Smart Insights</h2>
        {smartInsights.map((insight) => (
          <p key={insight} className="text-sm text-zinc-300">
            {insight}
          </p>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
          <h2 className="text-lg font-semibold mb-4">Daily Completion Trend (14 Days)</h2>
          <div className="h-64 min-h-64">
            {mounted ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={safeTrend14d}>
                <CartesianGrid strokeDasharray="3 3" stroke="#3f3f46" />
                <XAxis dataKey="label" tick={{ fill: "#a1a1aa", fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fill: "#a1a1aa", fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="pct" stroke="#22c55e" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-zinc-500">Track more data to see insights</p>
            )}
          </div>
        </div>
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
          <h2 className="text-lg font-semibold mb-4">Monthly Completion %</h2>
          <div className="h-64 min-h-64">
            {mounted ? (
              <ResponsiveContainer width="100%" height="100%">
              <LineChart data={safeMonthlyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#3f3f46" />
                <XAxis dataKey="month" tick={{ fill: "#a1a1aa", fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fill: "#a1a1aa", fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="completionPct" stroke="#22c55e" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-zinc-500">Track more data to see insights</p>
            )}
          </div>
        </div>
      </div>

      {!logs.length ? <p className="text-sm text-zinc-400">No check-in data yet. Charts are showing starter baselines until data grows.</p> : null}
    </div>
  );
}
