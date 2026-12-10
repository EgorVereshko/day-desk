import { Check, Leaf, Plus } from "lucide-react";
import { useState } from "react";
import { useHabits } from "../../hooks/useHabits";
import type { Habit, HabitInput } from "../../types/habits";
import { formatDateLabel } from "../../utils/calendar";
import { Card } from "../Card/Card";
import { HabitForm } from "../HabitForm/HabitForm";
import { HabitItem } from "../HabitItem/HabitItem";
import "./HabitsCard.css";

type HabitsCardProps = {
  selectedDate: string;
};

export function HabitsCard({ selectedDate }: HabitsCardProps) {
  const {
    habits,
    completedHabitIds,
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
  } = useHabits(selectedDate);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const completed = habits.filter((habit) => completedHabitIds.includes(habit.id)).length;
  const progress = habits.length > 0 ? Math.round((completed / habits.length) * 100) : 0;

  const openNewForm = () => {
    setEditingHabit(null);
    setIsFormOpen(true);
  };

  const openEditForm = (habit: Habit) => {
    setEditingHabit(habit);
    setIsFormOpen(true);
  };

  const handleSave = (input: HabitInput) =>
    editingHabit ? update(editingHabit.id, input) : create(input);

  return (
    <>
      <Card className="habits-card" id="habits" aria-label="Привычки на выбранную дату">
        <div className="section-heading">
          <div>
            <p className="section-kicker">МАЛЕНЬКИЕ ШАГИ</p>
            <h2><Leaf size={19} strokeWidth={1.7} /> Привычки</h2>
          </div>
          <button
            className="habit-add-button"
            type="button"
            onClick={openNewForm}
            aria-label="Добавить привычку"
            title="Добавить привычку"
          >
            <Plus size={16} />
          </button>
        </div>

        <div className="habit-summary">
          <div
            className="habit-progress"
            role="progressbar"
            aria-label="Выполнение привычек за выбранную дату"
            aria-valuemin={0}
            aria-valuemax={Math.max(1, habits.length)}
            aria-valuenow={completed}
          >
            <span style={{ width: `${progress}%` }} />
          </div>
          <span>
            {isCompletionsLoading ? "Загрузка…" : `${completed} из ${habits.length} · ${progress}%`}
          </span>
        </div>

        <p className="habit-selected-date">
          <Check size={12} aria-hidden="true" />
          {formatDateLabel(selectedDate)}
        </p>

        {error && (
          <div className="habits-message is-error" role="alert">
            <span>{error}</span>
            <button type="button" onClick={() => void reload()}>Повторить</button>
          </div>
        )}
        {notice && <p className="habits-message is-success" role="status">{notice}</p>}

        {isLoading ? (
          <p className="habits-empty" role="status">Загружаем привычки…</p>
        ) : habits.length === 0 ? (
          <div className="habits-empty">
            <strong>Пока нет привычек</strong>
            <span>Добавь небольшой шаг, который хочется повторять.</span>
            <button type="button" onClick={openNewForm}>Создать первую привычку</button>
          </div>
        ) : (
          <ul className="habit-list">
            {habits.map((habit) => {
              const isCompleted = completedHabitIds.includes(habit.id);
              return (
                <HabitItem
                  key={habit.id}
                  habit={habit}
                  completed={isCompleted}
                  disabled={isMutating || isCompletionsLoading}
                  onToggle={() => void toggleCompletion(habit.id, isCompleted)}
                  onEdit={() => openEditForm(habit)}
                  onDelete={() => void remove(habit.id)}
                />
              );
            })}
          </ul>
        )}

        {!isLoading && habits.length > 0 && (
          <div className="habit-footer">
            <span>Тихо и последовательно — тоже прогресс.</span>
            <span className="habit-sparkle" aria-hidden="true">✳</span>
          </div>
        )}
      </Card>
      {isFormOpen && (
        <HabitForm
          key={editingHabit?.id ?? "new-habit"}
          habit={editingHabit}
          isSaving={isMutating}
          error={error}
          onSave={handleSave}
          onClose={() => setIsFormOpen(false)}
        />
      )}
    </>
  );
}
