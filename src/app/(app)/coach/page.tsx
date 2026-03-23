"use client";

import { useEffect, useMemo, useState } from "react";
import { useHabitStore } from "@/store/useHabitStore";
import type { Habit } from "@/types/habit";

type Message = { role: "user" | "assistant"; content: string };

function lastNDates(n: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < n; i += 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    out.push(d.toISOString().split("T")[0]);
  }
  return out.reverse();
}

function buildCoachContext(habits: Habit[]) {
  const dates14 = lastNDates(14);
  const weekdayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const weekdayAgg = Array.from({ length: 7 }, (_, i) => ({ day: weekdayNames[i], done: 0, expected: 0 }));

  const byHabit = habits.map((habit) => {
    const doneSet = new Set(habit.completedDates);
    let completed14 = 0;
    for (const date of dates14) {
      const dayIdx = new Date(`${date}T00:00:00`).getDay();
      weekdayAgg[dayIdx].expected += 1;
      if (doneSet.has(date)) {
        completed14 += 1;
        weekdayAgg[dayIdx].done += 1;
      }
    }
    const completionRate14d = dates14.length ? Math.round((completed14 / dates14.length) * 100) : 0;
    const suggestedDifficulty = completionRate14d >= 85 ? "increase" : completionRate14d <= 40 ? "decrease" : "maintain";
    return {
      title: habit.title,
      category: habit.category,
      completionRate14d,
      suggestedDifficulty,
      completedDates: habit.completedDates.slice(-20),
    };
  });

  const weakestDay = weekdayAgg
    .map((item) => ({
      day: item.day,
      rate: item.expected ? (item.done / item.expected) * 100 : 0,
    }))
    .reduce((a, b) => (a.rate < b.rate ? a : b), { day: "Unknown", rate: 0 });

  return {
    totalHabits: habits.length,
    weakestDay: weakestDay.day,
    overallWeakRate: Math.round(weakestDay.rate),
    habits: byHabit,
  };
}

export default function CoachPage() {
  const { habits, fetchAll } = useHabitStore();
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: "I am your Streakify coach. Ask for motivation, schedule fixes, or behavior insights.",
    },
  ]);
  const coachContext = useMemo(() => buildCoachContext(habits), [habits]);

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div className="grid md:grid-cols-3 gap-3">
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
          <p className="text-xs text-zinc-400">Weak Day Pattern</p>
          <p className="text-lg font-semibold">{coachContext.weakestDay}</p>
        </div>
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
          <p className="text-xs text-zinc-400">Habits Tracked</p>
          <p className="text-lg font-semibold">{coachContext.totalHabits}</p>
        </div>
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
          <p className="text-xs text-zinc-400">Weak-Day Completion</p>
          <p className="text-lg font-semibold">{coachContext.overallWeakRate}%</p>
        </div>
      </div>

      {coachContext.habits.length ? (
        <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4 space-y-2">
          <p className="text-sm font-semibold">Adaptive Difficulty Suggestions</p>
          <div className="space-y-2">
            {coachContext.habits.slice(0, 4).map((habit) => (
              <div key={habit.title} className="flex items-center justify-between text-sm">
                <span>
                  {habit.title} - {habit.completionRate14d}% (14d)
                </span>
                <span className="text-zinc-300 capitalize">{habit.suggestedDifficulty}</span>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-4 h-[60vh] overflow-y-auto space-y-3">
        {messages.map((message, index) => (
          <div
            key={`${message.role}-${index}`}
            className={`p-3 rounded-lg max-w-[85%] ${
              message.role === "user" ? "bg-indigo-600 ml-auto" : "bg-zinc-800"
            }`}
          >
            {message.content}
          </div>
        ))}
      </div>
      <form
        className="flex gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!input.trim()) return;
          const next = [...messages, { role: "user" as const, content: input }];
          setMessages(next);
          setInput("");
          setPending(true);
          try {
            const response = await fetch("/api/coach", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ messages: next, coachContext }),
            });
            const data = await response.json();
            setMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
          } finally {
            setPending(false);
          }
        }}
      >
        <input
          className="flex-1 px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-700"
          placeholder="I keep skipping workouts on weekends..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <button
          disabled={pending}
          className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60"
        >
          {pending ? "Thinking..." : "Send"}
        </button>
      </form>
    </div>
  );
}
