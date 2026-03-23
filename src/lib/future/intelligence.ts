"use client";

import type { Habit } from "@/types/habit";

function lastNDates(n: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < n; i += 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    out.push(d.toISOString().split("T")[0]);
  }
  return out.reverse();
}

export function computeBurnoutRisk(habits: Habit[]) {
  const dates14 = lastNDates(14);
  const dates7 = lastNDates(7);
  if (!habits.length) return { risk: 0, reason: "No active habits yet." };

  const completed14 = habits.reduce((sum, h) => sum + dates14.filter((d) => h.completedDates.includes(d)).length, 0);
  const completed7 = habits.reduce((sum, h) => sum + dates7.filter((d) => h.completedDates.includes(d)).length, 0);
  const expected14 = habits.length * dates14.length;
  const expected7 = habits.length * dates7.length;
  const rate14 = expected14 ? completed14 / expected14 : 0;
  const rate7 = expected7 ? completed7 / expected7 : 0;
  const drop = Math.max(0, rate14 - rate7);
  const risk = Math.round(Math.min(100, drop * 180 + (1 - rate7) * 30));
  const reason =
    risk >= 70
      ? "Recent completion dropped sharply. Reduce load and protect recovery."
      : risk >= 40
      ? "Consistency is softening. Add lighter fallback versions."
      : "Current load appears sustainable.";
  return { risk, reason };
}

export function computeLifeScore(habits: Habit[]) {
  if (!habits.length) return 0;
  const dates30 = lastNDates(30);
  const completed = habits.reduce((sum, h) => sum + dates30.filter((d) => h.completedDates.includes(d)).length, 0);
  const expected = habits.length * dates30.length;
  const consistency = expected ? completed / expected : 0;
  const balanceBonus = new Set(habits.map((h) => h.category)).size / 5;
  return Math.round(Math.min(100, consistency * 85 + balanceBonus * 15));
}

export function buildDigitalTwinForecast(habits: Habit[]) {
  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const dates30 = lastNDates(30);
  const dayAgg = Array.from({ length: 7 }, (_, i) => ({ day: dayNames[i], done: 0, total: 0 }));

  for (const date of dates30) {
    const idx = new Date(`${date}T00:00:00`).getDay();
    dayAgg[idx].total += habits.length;
  }
  for (const habit of habits) {
    const set = new Set(habit.completedDates);
    for (const date of dates30) {
      if (set.has(date)) {
        const idx = new Date(`${date}T00:00:00`).getDay();
        dayAgg[idx].done += 1;
      }
    }
  }
  const rates = dayAgg.map((d) => ({ day: d.day, rate: d.total ? Math.round((d.done / d.total) * 100) : 0 }));
  const weakest = rates.reduce((a, b) => (a.rate < b.rate ? a : b), rates[0] ?? { day: "N/A", rate: 0 });
  const strongest = rates.reduce((a, b) => (a.rate > b.rate ? a : b), rates[0] ?? { day: "N/A", rate: 0 });
  return {
    weakestDay: weakest.day,
    strongestDay: strongest.day,
    rates,
    forecast:
      weakest.rate < 45
        ? `Predicted dip on ${weakest.day}. Schedule low-friction tasks and reminders there.`
        : "Pattern is stable. Increase one habit target gradually.",
  };
}

export function suggestAdaptiveDifficulty(habits: Habit[]) {
  const dates14 = lastNDates(14);
  return habits.map((habit) => {
    const done = dates14.filter((d) => habit.completedDates.includes(d)).length;
    const rate = dates14.length ? Math.round((done / dates14.length) * 100) : 0;
    const action = rate >= 85 ? "increase" : rate <= 40 ? "decrease" : "maintain";
    return { habitId: habit.id, title: habit.title, rate, action };
  });
}
