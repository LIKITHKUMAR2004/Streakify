"use client";

import { Reorder } from "framer-motion";
import { toast } from "sonner";
import { useHabitStore } from "@/store/useHabitStore";

export function HabitList() {
  const { habits, deleteHabit, completeHabit, reorderHabits, setHabitWeeklyTarget } = useHabitStore();
  const today = new Date().toISOString().split("T")[0];

  if (!habits.length) {
    return <p className="text-zinc-400">No habits yet. Create your first habit above.</p>;
  }

  return (
    <Reorder.Group
      axis="y"
      values={habits}
      onReorder={(nextHabits) => {
        void reorderHabits(nextHabits.map((habit) => habit.id));
      }}
      className="grid gap-3"
    >
      {habits.map((habit) => {
        const isDoneToday = habit.completedDates.includes(today);
        return (
          <Reorder.Item
            value={habit}
            key={habit.id}
            whileDrag={{ scale: 1.01 }}
            whileHover={{ y: -1 }}
            transition={{ duration: 0.15 }}
            className={`p-4 rounded-xl border flex items-center justify-between cursor-grab active:cursor-grabbing ${
              isDoneToday ? "border-emerald-600 bg-emerald-950/40" : "border-zinc-800 bg-zinc-900"
            }`}
          >
            <div>
              <p className="font-medium">{habit.title}</p>
              <p className="text-sm text-zinc-400 capitalize">{habit.category}</p>
              <p className={`text-xs mt-1 ${isDoneToday ? "text-emerald-300" : "text-zinc-500"}`}>
                {isDoneToday ? "Done ✅" : "Not completed today"}
              </p>
              <div className="mt-2 flex items-center gap-2">
                <span className="text-xs text-zinc-500">Target/week</span>
                <input
                  type="number"
                  min={1}
                  max={7}
                  defaultValue={habit.weeklyTarget ?? 5}
                  onBlur={(e) => {
                    const value = Number(e.target.value);
                    void setHabitWeeklyTarget(habit.id, value);
                    toast.success("Target updated");
                  }}
                  className="w-16 px-2 py-1 rounded bg-zinc-800 border border-zinc-700 text-xs"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  if (!habit.id) {
                    console.error("[HabitList] Missing habit.id for check-in", {
                      habitId: habit.id,
                    });
                    return;
                  }
                  void completeHabit(habit.id).then(() => {
                    toast.success("Habit completed ✅", { description: "Streak increased 🔥" });
                  });
                }}
                disabled={isDoneToday}
                className="px-3 py-2 text-sm rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50"
              >
                {isDoneToday ? "Done ✅" : "Check In"}
              </button>
              <button
                onClick={() => {
                  if (!habit.id) {
                    console.error("[HabitList] Missing habit.id for delete", {
                      habitId: habit.id,
                    });
                    return;
                  }
                  void deleteHabit(habit.id).then(() => {
                    toast.success("Habit deleted");
                  });
                }}
                className="px-3 py-2 text-sm rounded-lg bg-zinc-700 hover:bg-zinc-600"
              >
                Delete
              </button>
            </div>
          </Reorder.Item>
        );
      })}
    </Reorder.Group>
  );
}
