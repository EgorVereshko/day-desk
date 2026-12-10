import { useCallback, useEffect, useState } from "react";
import {
  createHabit as requestCreateHabit,
  deleteHabit as requestDeleteHabit,
  getCompletions,
  getHabits as requestHabits,
  markHabitCompleted,
  unmarkHabitCompleted,
  updateHabit as requestUpdateHabit,
} from "../services/habitsApi";
import type { Habit, HabitInput } from "../types/habits";

function getErrorMessage(error: unknown): string {
  if (error instanceof TypeError) {
    return "Не удалось связаться с сервером. Проверь соединение и попробуй снова.";
  }
  return error instanceof Error
    ? error.message
    : "Произошла неизвестная ошибка. Попробуй ещё раз.";
}

export function useHabits(selectedDate: string) {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [completionByDate, setCompletionByDate] = useState<Record<string, number[]>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isCompletionsLoading, setIsCompletionsLoading] = useState(true);
  const [completionRefresh, setCompletionRefresh] = useState(0);
  const [isMutating, setIsMutating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setCompletionRefresh((current) => current + 1);
    try {
      setHabits(await requestHabits());
    } catch (loadError: unknown) {
      setError(getErrorMessage(loadError));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    let active = true;
    setIsCompletionsLoading(true);
    setError(null);
    void getCompletions(selectedDate)
      .then((completions) => {
        if (active) {
          setCompletionByDate((current) => ({
            ...current,
            [selectedDate]: completions.map(({ habitId }) => habitId),
          }));
        }
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(getErrorMessage(loadError));
        }
      })
      .finally(() => {
        if (active) {
          setIsCompletionsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [selectedDate, completionRefresh]);

  const runMutation = useCallback(
    async <T,>(
      action: () => Promise<T>,
      onSuccess: (value: T) => void,
      successMessage: string,
    ): Promise<boolean> => {
      setIsMutating(true);
      setError(null);
      setNotice(null);
      try {
        const value = await action();
        onSuccess(value);
        setNotice(successMessage);
        return true;
      } catch (mutationError: unknown) {
        setError(getErrorMessage(mutationError));
        return false;
      } finally {
        setIsMutating(false);
      }
    },
    [],
  );

  const create = useCallback(
    (input: HabitInput) =>
      runMutation(
        () => requestCreateHabit(input),
        (habit) => setHabits((current) => [...current, habit]),
        "Привычка создана.",
      ),
    [runMutation],
  );

  const update = useCallback(
    (id: number, input: HabitInput) =>
      runMutation(
        () => requestUpdateHabit(id, input),
        (updatedHabit) =>
          setHabits((current) =>
            current.map((habit) => (habit.id === id ? updatedHabit : habit)),
          ),
        "Изменения сохранены.",
      ),
    [runMutation],
  );

  const remove = useCallback(
    (id: number) =>
      runMutation(
        () => requestDeleteHabit(id),
        () => setHabits((current) => current.filter((habit) => habit.id !== id)),
        "Привычка удалена.",
      ),
    [runMutation],
  );

  const toggleCompletion = useCallback(
    (id: number, completed: boolean) =>
      runMutation(
        async () => {
          if (completed) {
            await unmarkHabitCompleted(id, selectedDate);
            return;
          }
          await markHabitCompleted(id, selectedDate);
        },
        () =>
          setCompletionByDate((current) => {
            const dateCompletions = new Set(current[selectedDate] ?? []);
            if (completed) {
              dateCompletions.delete(id);
            } else {
              dateCompletions.add(id);
            }
            return { ...current, [selectedDate]: [...dateCompletions] };
          }),
        completed ? "Отметка снята." : "Привычка отмечена выполненной.",
      ),
    [runMutation, selectedDate],
  );

  return {
    habits,
    completedHabitIds: completionByDate[selectedDate] ?? [],
    isLoading,
    isCompletionsLoading,
    isMutating,
    error,
    notice,
    reload,
    create,
    update,
    remove,
    toggleCompletion,
  };
}
