export type HabitType = "boolean" | "numeric" | "timer" | "checklist";

export type HabitSchedule = {
  frequency: "daily" | "weekly" | "custom";
  daysOfWeek: number[];
  reminderTime?: string;
};

export type HabitChecklistItem = {
  id: string;
  label: string;
  completed: boolean;
};

export type Habit = {
  id: string;
  order: number;
  title: string;
  description?: string;
  category: "health" | "study" | "fitness" | "productivity" | "mindfulness";
  type: HabitType;
  targetValue?: number;
  weeklyTarget?: number;
  schedule: HabitSchedule;
  checklistItems?: HabitChecklistItem[];
  xpReward: number;
  createdAt: string;
  updatedAt: string;
  completedDates: string[];
};

export type HabitLog = {
  id: string;
  habitId: string;
  userId: string;
  date: string;
  completed: boolean;
  value?: number;
  durationSeconds?: number;
  checklistState?: HabitChecklistItem[];
};

export type HabitStats = {
  currentStreak: number;
  longestStreak: number;
  dailyCompletionRate: number;
  completionRate7d: number;
  completionRate30d: number;
  consistencyScore: number;
  missedTodayCount: number;
};

export type GamificationStats = {
  totalXp: number;
  level: number;
  xpIntoLevel: number;
  xpToNextLevel: number;
  badges: string[];
  dailyChallenge: {
    label: string;
    progress: number;
    goal: number;
    completed: boolean;
  };
  weeklyChallenge: {
    label: string;
    progress: number;
    goal: number;
    completed: boolean;
  };
  spendableXp: number;
  avatarTier: "Seed" | "Sprout" | "Warrior" | "Champion" | "Legend";
  equippedRewardId: string | null;
  ownedRewardIds: string[];
  rewardCatalog: Array<{
    id: string;
    name: string;
    costXp: number;
    type: "theme" | "avatar" | "boost";
  }>;
};

export type SocialStats = {
  friends: string[];
  following: string[];
  feed: Array<{ id: string; text: string; createdAt: string }>;
  friendFeed: Array<{ id: string; text: string; createdAt: string }>;
  groupChallenges: Array<{ id: string; name: string; progress: number; goal: number }>;
  leaderboard: Array<{ name: string; score: number }>;
  invitations: Array<{ id: string; from: string; challengeName: string; status: "pending" | "accepted" | "declined" }>;
};
