export type Habit = {
  id: number;
  title: string;
  description: string;
  createdAt: string;
  updatedAt: string;
};

export type HabitRow = {
  id: number;
  title: string;
  description: string;
  created_at: string;
  updated_at: string;
};

export type HabitCompletion = {
  id: number;
  habitId: number;
  completionDate: string;
  createdAt: string;
};

export type HabitCompletionRow = {
  id: number;
  habit_id: number;
  completion_date: string;
  created_at: string;
};

export type HabitInput = {
  title: string;
  description: string;
};

export type HabitHistory = {
  habitId: number;
  period: "7" | "30" | "all";
  completedDays: number;
  completedInPeriod: number;
  daysSinceCreation: number;
  eligibleDays: number;
  completionPercentage: number;
  recentCompletions: string[];
};
