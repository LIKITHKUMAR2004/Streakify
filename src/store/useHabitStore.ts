"use client";

import { create } from "zustand";
import type { GamificationStats, Habit, HabitLog, HabitStats, SocialStats } from "@/types/habit";
import { enqueueOperation } from "@/lib/offline/operationQueue";

const HABITS_STORAGE_KEY = "habits";
const GAMIFICATION_STORAGE_KEY = "gamification_profile";
const SOCIAL_STORAGE_KEY = "social_profile";

const REWARD_CATALOG: GamificationStats["rewardCatalog"] = [
  { id: "theme-neon", name: "Neon Theme", costXp: 120, type: "theme" },
  { id: "theme-ocean", name: "Ocean Theme", costXp: 180, type: "theme" },
  { id: "avatar-wolf", name: "Wolf Avatar", costXp: 220, type: "avatar" },
  { id: "avatar-phoenix", name: "Phoenix Avatar", costXp: 400, type: "avatar" },
  { id: "boost-focus", name: "Focus Boost", costXp: 90, type: "boost" },
];

type GamificationProfile = {
  spentXp: number;
  ownedRewardIds: string[];
  equippedRewardId: string | null;
};

type HabitState = {
  habits: Habit[];
  logs: HabitLog[];
  loading: boolean;
  error: string | null;
  fetchAll: () => Promise<void>;
  addHabit: (habit: Omit<Habit, "id" | "order" | "completedDates">) => Promise<void>;
  deleteHabit: (habitId: string) => Promise<void>;
  completeHabit: (habitId: string) => Promise<void>;
  setHabitWeeklyTarget: (habitId: string, weeklyTarget: number) => Promise<void>;
  toggleHabitDate: (habitId: string, dateISO: string) => Promise<void>;
  reorderHabits: (orderedIds: string[]) => Promise<void>;
  getStats: () => HabitStats;
  getGamificationStats: () => GamificationStats;
  buyReward: (rewardId: string) => Promise<void>;
  equipReward: (rewardId: string) => Promise<void>;
  getSocialStats: () => SocialStats;
  addFriend: (name: string) => Promise<void>;
  followFriend: (name: string) => Promise<void>;
  unfollowFriend: (name: string) => Promise<void>;
  inviteFriendToChallenge: (friend: string, challengeName: string) => Promise<void>;
  respondToInvite: (inviteId: string, action: "accepted" | "declined") => Promise<void>;
};

function readHabits(): Habit[] {
  if (typeof window === "undefined") return [];
  const raw = window.localStorage.getItem(HABITS_STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as Habit[];
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch (error) {
    console.error("[readHabits] Failed to parse localStorage", error);
    return [];
  }
}

function writeHabits(habits: Habit[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(HABITS_STORAGE_KEY, JSON.stringify(habits));
}

function normalizeCompletedDates(habits: Habit[]): Habit[] {
  return habits.map((habit, index) => {
    const deduped = [...new Set((habit.completedDates ?? []).filter(Boolean))].sort();
    return {
      ...habit,
      order: typeof habit.order === "number" ? habit.order : index,
      completedDates: deduped,
    };
  });
}

function readGamificationProfile(): GamificationProfile {
  if (typeof window === "undefined") {
    return { spentXp: 0, ownedRewardIds: [], equippedRewardId: null };
  }
  const raw = window.localStorage.getItem(GAMIFICATION_STORAGE_KEY);
  if (!raw) return { spentXp: 0, ownedRewardIds: [], equippedRewardId: null };
  try {
    const parsed = JSON.parse(raw) as GamificationProfile;
    return {
      spentXp: Number(parsed.spentXp ?? 0),
      ownedRewardIds: Array.isArray(parsed.ownedRewardIds) ? parsed.ownedRewardIds : [],
      equippedRewardId: parsed.equippedRewardId ?? null,
    };
  } catch (error) {
    console.error("[readGamificationProfile] Failed to parse profile", error);
    return { spentXp: 0, ownedRewardIds: [], equippedRewardId: null };
  }
}

function writeGamificationProfile(profile: GamificationProfile) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(GAMIFICATION_STORAGE_KEY, JSON.stringify(profile));
}

type SocialProfile = {
  friends: string[];
  following: string[];
  invitations: Array<{ id: string; from: string; challengeName: string; status: "pending" | "accepted" | "declined" }>;
};

function readSocialProfile(): SocialProfile {
  if (typeof window === "undefined") return { friends: [], following: [], invitations: [] };
  const raw = window.localStorage.getItem(SOCIAL_STORAGE_KEY);
  if (!raw) return { friends: [], following: [], invitations: [] };
  try {
    const parsed = JSON.parse(raw) as SocialProfile;
    return {
      friends: Array.isArray(parsed.friends) ? parsed.friends : [],
      following: Array.isArray(parsed.following) ? parsed.following : [],
      invitations: Array.isArray(parsed.invitations) ? parsed.invitations : [],
    };
  } catch (error) {
    console.error("[readSocialProfile] Failed to parse social profile", error);
    return { friends: [], following: [], invitations: [] };
  }
}

function writeSocialProfile(profile: SocialProfile) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(SOCIAL_STORAGE_KEY, JSON.stringify(profile));
}

function getLastNDates(n: number): string[] {
  const dates: string[] = [];
  for (let i = 0; i < n; i += 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    dates.push(d.toISOString().split("T")[0]);
  }
  return dates.reverse();
}

function getGlobalStreaks(habits: Habit[]) {
  const completedDateSet = new Set<string>();
  for (const habit of habits) {
    for (const date of habit.completedDates) completedDateSet.add(date);
  }
  const sortedDates = [...completedDateSet].sort();
  if (!sortedDates.length) return { currentStreak: 0, longestStreak: 0 };

  let longestStreak = 1;
  let running = 1;
  for (let i = 1; i < sortedDates.length; i += 1) {
    const prev = new Date(`${sortedDates[i - 1]}T00:00:00`);
    const current = new Date(`${sortedDates[i]}T00:00:00`);
    const dayDiff = Math.round((current.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
    if (dayDiff === 1) {
      running += 1;
      longestStreak = Math.max(longestStreak, running);
    } else if (dayDiff > 1) {
      running = 1;
    }
  }

  let currentStreak = 0;
  const cursor = new Date();
  while (true) {
    const key = cursor.toISOString().split("T")[0];
    if (completedDateSet.has(key)) {
      currentStreak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }

  return { currentStreak, longestStreak };
}

export const useHabitStore = create<HabitState>((set, get) => ({
  habits: [],
  logs: [],
  loading: false,
  error: null,
  fetchAll: async () => {
    set({ loading: true });
    try {
      const habits = normalizeCompletedDates(readHabits()).sort((a, b) => a.order - b.order);
      writeHabits(habits);
      const logs: HabitLog[] = habits.flatMap((habit) =>
        habit.completedDates.map((date) => ({
          id: `${habit.id}_${date}`,
          habitId: habit.id,
          userId: "local-user",
          date,
          completed: true,
        }))
      );
      set({ habits, logs, error: null });
      console.log("[fetchAll] Habits loaded from localStorage", { habits: habits.length });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to load habit data";
      set({ error: message });
      console.error("[fetchAll] Failed", error);
    } finally {
      set({ loading: false });
    }
  },
  addHabit: async (habit) => {
    try {
      const current = readHabits();
      const nextHabit: Habit = {
        ...habit,
        id: crypto.randomUUID(),
        order: current.length,
        weeklyTarget: habit.weeklyTarget ?? 5,
        completedDates: [],
      };
      const next = [...current, nextHabit];
      writeHabits(next);
      await enqueueOperation({ type: "habit_add", payload: nextHabit });
      set({ habits: next, error: null });
      await get().fetchAll();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to add habit";
      set({ error: message });
      console.error("[addHabit] Failed", error);
      throw error;
    }
  },
  deleteHabit: async (habitId) => {
    if (!habitId) {
      console.error("[deleteHabit] Missing habitId", { habitId });
      return;
    }
    const current = readHabits();
    const next = current.filter((habit) => habit.id !== habitId);
    writeHabits(next);
    await enqueueOperation({ type: "habit_delete", payload: { habitId } });
    set({ habits: next });
    await get().fetchAll();
  },
  completeHabit: async (habitId) => {
    if (!habitId) {
      console.error("[completeHabit] Missing habitId", { habitId });
      return;
    }
    const date = new Date().toISOString().split("T")[0];
    try {
      const current = normalizeCompletedDates(readHabits());
      const next = current.map((habit) => {
        if (habit.id !== habitId) return habit;
        if (habit.completedDates.includes(date)) return habit;
        return {
          ...habit,
          completedDates: [...habit.completedDates, date],
          updatedAt: new Date().toISOString(),
        };
      });
      writeHabits(next);
      await enqueueOperation({ type: "habit_checkin", payload: { habitId, date } });
      set({ habits: next });
      await get().fetchAll();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to check in habit";
      set({ error: message });
      console.error("[completeHabit] Failed", error);
      throw error;
    }
  },
  setHabitWeeklyTarget: async (habitId, weeklyTarget) => {
    if (!habitId) return;
    const target = Math.max(1, Math.min(7, Math.round(weeklyTarget)));
    const current = normalizeCompletedDates(readHabits());
    const next = current.map((habit) =>
      habit.id === habitId ? { ...habit, weeklyTarget: target, updatedAt: new Date().toISOString() } : habit
    );
    writeHabits(next);
    await enqueueOperation({ type: "other", payload: { action: "set_weekly_target", habitId, target } });
    set({ habits: next });
    await get().fetchAll();
  },
  toggleHabitDate: async (habitId, dateISO) => {
    if (!habitId || !dateISO) return;
    try {
      const current = normalizeCompletedDates(readHabits());
      const next = current.map((habit) => {
        if (habit.id !== habitId) return habit;
        const exists = habit.completedDates.includes(dateISO);
        const updatedDates = exists
          ? habit.completedDates.filter((d) => d !== dateISO)
          : [...new Set([...habit.completedDates, dateISO])];
        return {
          ...habit,
          completedDates: updatedDates.sort(),
          updatedAt: new Date().toISOString(),
        };
      });
      writeHabits(next);
      await enqueueOperation({ type: "habit_toggle_date", payload: { habitId, dateISO } });
      set({ habits: next });
      await get().fetchAll();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to toggle habit date";
      set({ error: message });
      console.error("[toggleHabitDate] Failed", error);
      throw error;
    }
  },
  reorderHabits: async (orderedIds) => {
    const current = normalizeCompletedDates(readHabits());
    const rank = new Map(orderedIds.map((id, idx) => [id, idx]));
    const next = [...current]
      .sort((a, b) => (rank.get(a.id) ?? Number.MAX_SAFE_INTEGER) - (rank.get(b.id) ?? Number.MAX_SAFE_INTEGER))
      .map((habit, idx) => ({ ...habit, order: idx, updatedAt: new Date().toISOString() }));
    writeHabits(next);
    await enqueueOperation({ type: "habit_reorder", payload: { orderedIds } });
    set({ habits: next });
    await get().fetchAll();
  },
  getStats: () => {
    const habits = get().habits;
    const today = new Date().toISOString().split("T")[0];
    const habitCount = habits.length;
    const todayCompleted = habits.filter((habit) => habit.completedDates.includes(today)).length;

    const dailyCompletionRate = habitCount ? (todayCompleted / habitCount) * 100 : 0;
    const missedTodayCount = habitCount - todayCompleted;

    const dates7 = getLastNDates(7);
    const dates30 = getLastNDates(30);

    const completedSetByHabit = new Map<string, Set<string>>();
    for (const habit of habits) {
      completedSetByHabit.set(habit.id, new Set(habit.completedDates));
    }

    let completedSlots7 = 0;
    for (const date of dates7) {
      for (const habit of habits) {
        if (completedSetByHabit.get(habit.id)?.has(date)) completedSlots7 += 1;
      }
    }
    let completedSlots30 = 0;
    for (const date of dates30) {
      for (const habit of habits) {
        if (completedSetByHabit.get(habit.id)?.has(date)) completedSlots30 += 1;
      }
    }
    const expectedSlots7 = habitCount * dates7.length;
    const expectedSlots30 = habitCount * dates30.length;

    const completionRate7d = expectedSlots7 ? (completedSlots7 / expectedSlots7) * 100 : 0;
    const completionRate30d = expectedSlots30 ? (completedSlots30 / expectedSlots30) * 100 : 0;
    const consistencyScore = (completionRate7d * 0.6 + completionRate30d * 0.4) || 0;
    const { currentStreak, longestStreak } = getGlobalStreaks(habits);

    return {
      currentStreak,
      longestStreak,
      dailyCompletionRate,
      completionRate7d,
      completionRate30d,
      consistencyScore,
      missedTodayCount,
    };
  },
  getGamificationStats: () => {
    const habits = get().habits;
    const profile = readGamificationProfile();
    const today = new Date().toISOString().split("T")[0];
    const dates7 = getLastNDates(7);

    const totalXp = habits.reduce((sum, habit) => sum + habit.completedDates.length * (habit.xpReward ?? 10), 0);
    const level = Math.floor(Math.sqrt(totalXp / 120)) + 1;
    const levelStartXp = Math.pow(level - 1, 2) * 120;
    const nextLevelXp = Math.pow(level, 2) * 120;
    const xpIntoLevel = Math.max(0, totalXp - levelStartXp);
    const xpToNextLevel = Math.max(1, nextLevelXp - totalXp);

    const todayDone = habits.filter((habit) => habit.completedDates.includes(today)).length;
    const dailyGoal = Math.max(1, Math.ceil(habits.length * 0.8));

    const daysWithAtLeastOneCompletion = dates7.filter((date) =>
      habits.some((habit) => habit.completedDates.includes(date))
    ).length;
    const weeklyGoal = 5;

    const badges: string[] = [];
    if (totalXp >= 100) badges.push("Starter");
    if (totalXp >= 500) badges.push("Momentum");
    if (totalXp >= 1000) badges.push("Discipline");
    const { longestStreak } = getGlobalStreaks(habits);
    if (longestStreak >= 7) badges.push("7-Day Streak");
    if (longestStreak >= 30) badges.push("30-Day Legend");
    if (habits.length >= 5) badges.push("Habit Builder");

    const spendableXp = Math.max(0, totalXp - profile.spentXp);
    let avatarTier: GamificationStats["avatarTier"] = "Seed";
    if (level >= 3) avatarTier = "Sprout";
    if (level >= 5) avatarTier = "Warrior";
    if (level >= 8) avatarTier = "Champion";
    if (level >= 12) avatarTier = "Legend";

    return {
      totalXp,
      level,
      xpIntoLevel,
      xpToNextLevel,
      badges,
      dailyChallenge: {
        label: "Complete 80% of habits today",
        progress: todayDone,
        goal: dailyGoal,
        completed: todayDone >= dailyGoal,
      },
      weeklyChallenge: {
        label: "Stay active on 5 days this week",
        progress: daysWithAtLeastOneCompletion,
        goal: weeklyGoal,
        completed: daysWithAtLeastOneCompletion >= weeklyGoal,
      },
      spendableXp,
      avatarTier,
      equippedRewardId: profile.equippedRewardId,
      ownedRewardIds: profile.ownedRewardIds,
      rewardCatalog: REWARD_CATALOG,
    };
  },
  buyReward: async (rewardId) => {
    const reward = REWARD_CATALOG.find((item) => item.id === rewardId);
    if (!reward) {
      console.error("[buyReward] Reward not found", { rewardId });
      return;
    }
    const stats = get().getGamificationStats();
    if (stats.ownedRewardIds.includes(rewardId)) return;
    if (stats.spendableXp < reward.costXp) {
      set({ error: `Not enough XP for ${reward.name}` });
      return;
    }
    const profile = readGamificationProfile();
    const next: GamificationProfile = {
      ...profile,
      spentXp: profile.spentXp + reward.costXp,
      ownedRewardIds: [...new Set([...profile.ownedRewardIds, rewardId])],
    };
    writeGamificationProfile(next);
    set({ error: null });
    await get().fetchAll();
  },
  equipReward: async (rewardId) => {
    const profile = readGamificationProfile();
    if (!profile.ownedRewardIds.includes(rewardId)) {
      set({ error: "Buy reward before equipping." });
      return;
    }
    const next: GamificationProfile = { ...profile, equippedRewardId: rewardId };
    writeGamificationProfile(next);
    set({ error: null });
    await get().fetchAll();
  },
  getSocialStats: () => {
    const habits = get().habits;
    const social = readSocialProfile();
    const gamification = get().getGamificationStats();
    const stats = get().getStats();
    const today = new Date().toISOString().split("T")[0];

    const feed = [
      {
        id: "self-1",
        text: `You completed ${habits.filter((h) => h.completedDates.includes(today)).length} habits today.`,
        createdAt: new Date().toISOString(),
      },
      {
        id: "self-2",
        text: `Current streak is ${stats.currentStreak} days and level ${gamification.level}.`,
        createdAt: new Date().toISOString(),
      },
      ...social.friends.slice(0, 4).map((name, idx) => ({
        id: `friend-${idx}`,
        text: `${name} just finished their daily challenge.`,
        createdAt: new Date().toISOString(),
      })),
    ];
    const friendFeed = feed.filter((item) => item.id.startsWith("friend-"));

    const groupChallenges = [
      { id: "gc-1", name: "7-Day Consistency Sprint", progress: Math.min(stats.currentStreak, 7), goal: 7 },
      {
        id: "gc-2",
        name: "Team Daily Completion Push",
        progress: Math.round(stats.dailyCompletionRate),
        goal: 100,
      },
    ];

    const leaderboard = [
      { name: "You", score: gamification.totalXp },
      ...social.friends.map((name, idx) => ({
        name,
        score: Math.max(10, gamification.totalXp - (idx + 1) * 35 + (name.length % 7) * 12),
      })),
    ].sort((a, b) => b.score - a.score);

    return {
      friends: social.friends,
      following: social.following,
      feed,
      friendFeed,
      groupChallenges,
      leaderboard,
      invitations: social.invitations,
    };
  },
  addFriend: async (name) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const social = readSocialProfile();
    if (social.friends.includes(trimmed)) return;
    const next: SocialProfile = {
      friends: [...social.friends, trimmed].slice(0, 50),
      following: social.following,
      invitations: social.invitations,
    };
    writeSocialProfile(next);
    await enqueueOperation({ type: "social_update", payload: { action: "add_friend", name: trimmed } });
    await get().fetchAll();
  },
  followFriend: async (name) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const social = readSocialProfile();
    if (!social.friends.includes(trimmed)) return;
    const next: SocialProfile = {
      ...social,
      following: [...new Set([...social.following, trimmed])],
    };
    writeSocialProfile(next);
    await enqueueOperation({ type: "social_update", payload: { action: "follow", name: trimmed } });
    await get().fetchAll();
  },
  unfollowFriend: async (name) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const social = readSocialProfile();
    const next: SocialProfile = {
      ...social,
      following: social.following.filter((entry) => entry !== trimmed),
    };
    writeSocialProfile(next);
    await enqueueOperation({ type: "social_update", payload: { action: "unfollow", name: trimmed } });
    await get().fetchAll();
  },
  inviteFriendToChallenge: async (friend, challengeName) => {
    const social = readSocialProfile();
    if (!social.friends.includes(friend)) return;
    const invite = {
      id: crypto.randomUUID(),
      from: friend,
      challengeName: challengeName.trim() || "Daily Consistency Challenge",
      status: "pending" as const,
    };
    const next: SocialProfile = {
      ...social,
      invitations: [invite, ...social.invitations].slice(0, 30),
    };
    writeSocialProfile(next);
    await enqueueOperation({ type: "social_update", payload: { action: "invite", friend, challengeName } });
    await get().fetchAll();
  },
  respondToInvite: async (inviteId, action) => {
    const social = readSocialProfile();
    const next: SocialProfile = {
      ...social,
      invitations: social.invitations.map((inv) => (inv.id === inviteId ? { ...inv, status: action } : inv)),
    };
    writeSocialProfile(next);
    await enqueueOperation({ type: "social_update", payload: { action: "invite_response", inviteId, decision: action } });
    await get().fetchAll();
  },
}));
