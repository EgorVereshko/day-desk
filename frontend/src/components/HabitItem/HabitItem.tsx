import { Check, ChevronDown, ChevronUp, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import type { Habit } from "../../types/habits";
import { HabitHistory } from "../HabitHistory/HabitHistory";
import "./HabitItem.css";

type HabitItemProps = {
  habit: Habit;
  completed: boolean;
  disabled: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

export function HabitItem({
  habit,
  completed,
  disabled,
  onToggle,
  onEdit,
  onDelete,
}: HabitItemProps) {
  const [showHistory, setShowHistory] = useState(false);

  const confirmDelete = () => {
    if (window.confirm(`Удалить привычку «${habit.title}» и её историю выполнения?`)) {
      onDelete();
    }
  };

  return (
    <li className="habit-item">
      <div className="habit-item-row">
        <button
          type="button"
          className={`habit-check${completed ? " is-done" : ""}`}
          onClick={onToggle}
          disabled={disabled}
          aria-pressed={completed}
          aria-label={completed ? `Снять отметку: ${habit.title}` : `Отметить: ${habit.title}`}
        >
          {completed && <Check size={13} strokeWidth={2.2} />}
        </button>
        <div className="habit-copy">
          <strong className={completed ? "is-completed" : ""}>{habit.title}</strong>
          <small>{habit.description || "Без описания"}</small>
        </div>
        <div className="habit-actions">
          <button
            type="button"
            onClick={() => setShowHistory((visible) => !visible)}
            aria-expanded={showHistory}
            aria-label={showHistory ? "Скрыть историю" : "Показать историю"}
            title="История"
            disabled={disabled}
          >
            {showHistory ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
          <button type="button" onClick={onEdit} aria-label={`Изменить: ${habit.title}`} title="Изменить" disabled={disabled}>
            <Pencil size={13} />
          </button>
          <button type="button" onClick={confirmDelete} aria-label={`Удалить: ${habit.title}`} title="Удалить" disabled={disabled}>
            <Trash2 size={13} />
          </button>
        </div>
      </div>
      {showHistory && <HabitHistory habitId={habit.id} />}
    </li>
  );
}
