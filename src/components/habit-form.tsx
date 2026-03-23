"use client";

import { useState } from "react";
import type { Habit } from "@/types/habit";
import { useHabitStore } from "@/store/useHabitStore";
import { toast } from "sonner";

export function HabitForm() {
  const addHabit = useHabitStore((s) => s.addHabit);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<Habit["category"]>("productivity");
  const [weeklyTarget, setWeeklyTarget] = useState(5);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className="grid md:grid-cols-4 gap-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setError(null);
        if (!title.trim()) {
          setError("Habit title is required.");
          return;
        }
        const now = new Date().toISOString();
        setSubmitting(true);
        try {
          await addHabit({
            title: title.trim(),
            category,
            type: "boolean",
            weeklyTarget,
            schedule: { frequency: "daily", daysOfWeek: [0, 1, 2, 3, 4, 5, 6] },
            xpReward: 10,
            createdAt: now,
            updatedAt: now,
          });
          setTitle("");
          toast.success("Habit added", { description: "Your dashboard and insights are updated instantly." });
        } catch (err) {
          setError(err instanceof Error ? err.message : "Unable to create habit");
        } finally {
          setSubmitting(false);
        }
      }}
    >
      <input
        className="px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-700"
        placeholder="New habit title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <select
        className="px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-700"
        value={category}
        onChange={(e) => setCategory(e.target.value as Habit["category"])}
      >
        <option value="health">Health</option>
        <option value="study">Study</option>
        <option value="fitness">Fitness</option>
        <option value="productivity">Productivity</option>
        <option value="mindfulness">Mindfulness</option>
      </select>
      <button
        disabled={submitting}
        className="px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60"
      >
        Add Habit
      </button>
      <input
        type="number"
        min={1}
        max={7}
        value={weeklyTarget}
        onChange={(e) => setWeeklyTarget(Number(e.target.value))}
        className="px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-700"
        placeholder="Weekly target"
      />
      {error ? <p className="text-sm text-rose-400 md:col-span-4">{error}</p> : null}
    </form>
  );
}
