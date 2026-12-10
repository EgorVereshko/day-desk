export type Habit = {
  id: number;
  title: string;
  description: string;
  createdAt: string;
  updatedAt: string;
};

export type HabitInput = {
  title: string;
  description: string;
};

export type HabitCompletion = {
  id: number;
  habitId: number;
  completionDate: string;
  createdAt: string;
};

export type HabitHistoryPeriod = "7" | "30" | "all";

export type HabitHistory = {
  habitId: number;
  period: HabitHistoryPeriod;
  completedDays: number;
  completedInPeriod: number;
  daysSinceCreation: number;
  eligibleDays: number;
  completionPercentage: number;
  recentCompletions: string[];
};
