"use client";

import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useHabitStore } from "@/store/useHabitStore";

function pad(n: number) {
  return String(n).padStart(2, "0");
}

export default function CalendarPage() {
  const { habits, fetchAll, toggleHabitDate } = useHabitStore();
  const [viewMode, setViewMode] = useState<"grid" | "heatmap">("grid");

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const todayISO = `${year}-${pad(month + 1)}-${pad(now.getDate())}`;

  const monthLabel = now.toLocaleString("en-US", { month: "long", year: "numeric" });
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const dayNumbers = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const rows = useMemo(
    () =>
      habits.map((habit) => {
        const completedSet = new Set(habit.completedDates);
        const completedCount = dayNumbers.reduce((count, d) => {
          const dateISO = `${year}-${pad(month + 1)}-${pad(d)}`;
          return count + (completedSet.has(dateISO) ? 1 : 0);
        }, 0);
        const completionPct = daysInMonth ? Math.round((completedCount / daysInMonth) * 100) : 0;
        return { habit, completedSet, completedCount, completionPct };
      }),
    [habits, dayNumbers, daysInMonth, month, year]
  );

  const last7Dates = useMemo(() => {
    const dates: string[] = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      dates.push(d.toISOString().split("T")[0]);
    }
    return dates;
  }, []);

  const habitProgress = useMemo(
    () =>
      habits.map((habit) => {
        const set = new Set(habit.completedDates);
        const weeklyDone = last7Dates.reduce((count, d) => count + (set.has(d) ? 1 : 0), 0);
        const monthlyDone = dayNumbers.reduce((count, d) => {
          const dateISO = `${year}-${pad(month + 1)}-${pad(d)}`;
          return count + (set.has(dateISO) ? 1 : 0);
        }, 0);
        const monthlyPct = daysInMonth ? Math.round((monthlyDone / daysInMonth) * 100) : 0;
        return { id: habit.id, title: habit.title, weeklyDone, monthlyDone, monthlyPct };
      }),
    [habits, last7Dates, dayNumbers, year, month, daysInMonth]
  );

  const overallStats = useMemo(() => {
    const totalHabits = habits.length;
    const weeklyTotal = habitProgress.reduce((sum, h) => sum + h.weeklyDone, 0);
    const avgConsistency = habitProgress.length
      ? Math.round(habitProgress.reduce((sum, h) => sum + h.monthlyPct, 0) / habitProgress.length)
      : 0;
    return { totalHabits, weeklyTotal, avgConsistency };
  }, [habits.length, habitProgress]);

  const weeklyChartData = useMemo(() => {
    return last7Dates.map((date) => {
      const completed = habits.reduce((sum, habit) => sum + (habit.completedDates.includes(date) ? 1 : 0), 0);
      return { day: date.slice(5), completed };
    });
  }, [last7Dates, habits]);

  const monthlyTrendData = useMemo(() => {
    return dayNumbers.map((d) => {
      const dateISO = `${year}-${pad(month + 1)}-${pad(d)}`;
      const completed = habits.reduce((sum, habit) => sum + (habit.completedDates.includes(dateISO) ? 1 : 0), 0);
      return { day: d, completed };
    });
  }, [dayNumbers, year, month, habits]);

  const heatmapMonths = useMemo(() => {
    const months = Array.from({ length: 12 }, (_, i) => {
      const date = new Date(year, month - (11 - i), 1);
      return { year: date.getFullYear(), month: date.getMonth() };
    });

    const completionByDate = new Map<string, number>();
    for (const habit of habits) {
      for (const date of habit.completedDates) {
        completionByDate.set(date, (completionByDate.get(date) ?? 0) + 1);
      }
    }

    return months.map(({ year: y, month: m }) => {
      const firstDay = new Date(y, m, 1);
      const days = new Date(y, m + 1, 0).getDate();
      const monthName = firstDay.toLocaleString("en-US", { month: "short" });
      const startDay = firstDay.getDay();
      const weeks = Math.ceil((startDay + days) / 7);

      const columns = Array.from({ length: weeks }, (_, weekIndex) =>
        Array.from({ length: 7 }, (_, dayOfWeek) => {
          const dayNumber = weekIndex * 7 + dayOfWeek - startDay + 1;
          if (dayNumber < 1 || dayNumber > days) return null;
          const iso = `${y}-${pad(m + 1)}-${pad(dayNumber)}`;
          const count = completionByDate.get(iso) ?? 0;
          return {
            iso,
            count,
            labelDate: new Date(`${iso}T00:00:00`).toLocaleDateString("en-US", {
              month: "long",
              day: "numeric",
            }),
          };
        })
      );

      return { key: `${y}-${m}`, monthName, columns };
    });
  }, [habits, month, year]);

  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
        <h1 className="text-xl font-semibold">Habit Calendar</h1>
        <p className="text-sm text-zinc-400 mt-1">{monthLabel}</p>
      </div>

      <div className="rounded-xl bg-zinc-900 border border-zinc-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full border-collapse">
            <thead className="bg-zinc-950">
              <tr>
                <th className="sticky left-0 z-20 bg-zinc-950 border-b border-r border-zinc-800 px-3 py-2 text-left text-sm font-semibold min-w-[220px]">
                  Habit
                </th>
                {dayNumbers.map((d) => {
                  const dateISO = `${year}-${pad(month + 1)}-${pad(d)}`;
                  const isToday = dateISO === todayISO;
                  return (
                    <th
                      key={d}
                      className={`border-b border-zinc-800 px-2 py-2 text-xs font-medium min-w-[44px] ${
                        isToday ? "bg-indigo-950 text-indigo-200" : "text-zinc-400"
                      }`}
                    >
                      {d}
                    </th>
                  );
                })}
                <th className="border-b border-zinc-800 px-3 py-2 text-xs text-zinc-400 min-w-[80px]">Done</th>
                <th className="border-b border-zinc-800 px-3 py-2 text-xs text-zinc-400 min-w-[90px]">Percent</th>
              </tr>
            </thead>
            <tbody>
              {rows.length ? (
                rows.map(({ habit, completedSet, completedCount, completionPct }) => (
                  <tr key={habit.id} className="hover:bg-zinc-900/50">
                    <td className="sticky left-0 z-10 bg-zinc-900 border-r border-b border-zinc-800 px-3 py-2">
                      <div>
                        <p className="text-sm font-medium">{habit.title}</p>
                        <p className="text-xs text-zinc-500 capitalize">{habit.category}</p>
                      </div>
                    </td>
                    {dayNumbers.map((d) => {
                      const dateISO = `${year}-${pad(month + 1)}-${pad(d)}`;
                      const checked = completedSet.has(dateISO);
                      const isToday = dateISO === todayISO;
                      return (
                        <td key={`${habit.id}-${d}`} className={`border-b border-zinc-800 p-1 ${isToday ? "bg-indigo-950/30" : ""}`}>
                          <button
                            onClick={() => {
                              void toggleHabitDate(habit.id, dateISO);
                            }}
                            className={`w-8 h-8 mx-auto rounded border transition ${
                              checked
                                ? "bg-emerald-600 border-emerald-500 text-white"
                                : "bg-zinc-800 border-zinc-700 hover:bg-zinc-700 text-zinc-300"
                            }`}
                            aria-label={`Toggle ${habit.title} on ${dateISO}`}
                          >
                            {checked ? "✓" : ""}
                          </button>
                        </td>
                      );
                    })}
                    <td className="border-b border-zinc-800 px-3 py-2 text-sm text-zinc-300 text-center">{completedCount}</td>
                    <td className="border-b border-zinc-800 px-3 py-2 text-sm text-zinc-300 text-center">{completionPct}%</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={daysInMonth + 3} className="px-4 py-6 text-sm text-zinc-400 text-center">
                    No habits yet. Add habits from the dashboard to use calendar tracking.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Alternative View</h2>
          <div className="flex gap-2 text-xs">
            <button
              onClick={() => setViewMode("grid")}
              className={`px-3 py-1 rounded ${viewMode === "grid" ? "bg-indigo-600" : "bg-zinc-700 hover:bg-zinc-600"}`}
            >
              Grid View
            </button>
            <button
              onClick={() => setViewMode("heatmap")}
              className={`px-3 py-1 rounded ${viewMode === "heatmap" ? "bg-indigo-600" : "bg-zinc-700 hover:bg-zinc-600"}`}
            >
              Heatmap View
            </button>
          </div>
        </div>

        {viewMode === "grid" ? (
          <p className="text-sm text-zinc-400">Grid View is shown in the tracker table above.</p>
        ) : (
          <div className="overflow-x-auto">
            <div className="inline-flex gap-6 min-w-max">
              {heatmapMonths.map((monthBlock) => (
                <div key={monthBlock.key} className="space-y-2">
                  <p className="text-xs font-semibold text-zinc-300">{monthBlock.monthName}</p>
                  <div className="flex gap-1">
                    {monthBlock.columns.map((week, weekIdx) => (
                      <div key={`${monthBlock.key}-w${weekIdx}`} className="flex flex-col gap-1">
                        {week.map((cell, dayIdx) => {
                          if (!cell) {
                            return <div key={`${monthBlock.key}-empty-${weekIdx}-${dayIdx}`} className="w-3.5 h-3.5" />;
                          }
                          const colorClass =
                            cell.count === 0
                              ? "bg-zinc-700"
                              : cell.count === 1
                              ? "bg-emerald-900"
                              : cell.count <= 3
                              ? "bg-emerald-600"
                              : "bg-emerald-400";
                          return (
                            <div
                              key={cell.iso}
                              title={`${cell.count} habits completed on ${cell.labelDate}`}
                              className={`w-3.5 h-3.5 rounded-[3px] ${colorClass} transition-transform hover:scale-110`}
                            />
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="grid md:grid-cols-3 gap-3">
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
          <p className="text-sm text-zinc-400">Total Habits</p>
          <p className="text-2xl font-semibold">{overallStats.totalHabits}</p>
        </div>
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
          <p className="text-sm text-zinc-400">Total Completed This Week</p>
          <p className="text-2xl font-semibold">{overallStats.weeklyTotal}</p>
        </div>
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
          <p className="text-sm text-zinc-400">Average Consistency</p>
          <p className="text-2xl font-semibold">{overallStats.avgConsistency}%</p>
        </div>
      </div>

      <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4 space-y-4">
        <h2 className="text-lg font-semibold">Progress Insights</h2>
        {habitProgress.length ? (
          <div className="space-y-4">
            {habitProgress.map((item) => (
              <div key={item.id} className="space-y-2 border border-zinc-800 rounded-lg p-3 bg-zinc-950">
                <div className="flex items-center justify-between text-sm">
                  <p className="font-medium">{item.title}</p>
                  <p className="text-zinc-400">{item.monthlyPct}%</p>
                </div>
                <div>
                  <div className="flex items-center justify-between text-xs text-zinc-400 mb-1">
                    <span>Weekly Progress</span>
                    <span>{item.weeklyDone}/7 days completed</span>
                  </div>
                  <div className="h-2 rounded bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full bg-emerald-500"
                      style={{ width: `${Math.round((item.weeklyDone / 7) * 100)}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between text-xs text-zinc-400 mb-1">
                    <span>Monthly Progress</span>
                    <span>
                      {item.monthlyDone}/{daysInMonth} days
                    </span>
                  </div>
                  <div className="h-2 rounded bg-zinc-800 overflow-hidden">
                    <div className="h-full bg-emerald-600" style={{ width: `${item.monthlyPct}%` }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-zinc-500">No habits available for progress insights.</p>
        )}
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
          <h3 className="text-sm font-semibold mb-3">Weekly Activity (Last 7 Days)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#3f3f46" />
                <XAxis dataKey="day" tick={{ fill: "#a1a1aa", fontSize: 11 }} />
                <YAxis tick={{ fill: "#a1a1aa", fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="completed" fill="#22c55e" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
          <h3 className="text-sm font-semibold mb-3">Monthly Trend</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyTrendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#3f3f46" />
                <XAxis dataKey="day" tick={{ fill: "#a1a1aa", fontSize: 11 }} />
                <YAxis tick={{ fill: "#a1a1aa", fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="completed" stroke="#22c55e" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
