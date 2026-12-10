import { Leaf, X } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import type { Habit, HabitInput } from "../../types/habits";
import { handleDialogKeyDown } from "../../utils/dialog";
import "./HabitForm.css";

type HabitFormProps = {
  habit: Habit | null;
  isSaving: boolean;
  error: string | null;
  onSave: (input: HabitInput) => Promise<boolean>;
  onClose: () => void;
};

export function HabitForm({
  habit,
  isSaving,
  error,
  onSave,
  onClose,
}: HabitFormProps) {
  const [title, setTitle] = useState(habit?.title ?? "");
  const [description, setDescription] = useState(habit?.description ?? "");
  const [validationError, setValidationError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLElement>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();
    if (trimmedTitle.length === 0 || trimmedTitle.length > 80) {
      setValidationError("Название должно содержать от 1 до 80 символов.");
      return;
    }
    if (trimmedDescription.length > 240) {
      setValidationError("Описание не должно превышать 240 символов.");
      return;
    }

    setValidationError(null);
    if (await onSave({ title: trimmedTitle, description: trimmedDescription })) {
      onClose();
    }
  };

  return (
    <div className="habit-form-backdrop">
      <section
        ref={dialogRef}
        className="habit-form-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="habit-form-title"
        onKeyDown={(event) => handleDialogKeyDown(event, dialogRef.current, onClose, !isSaving)}
      >
        <div className="habit-form-heading">
          <div className="habit-form-mark"><Leaf size={18} /></div>
          <div>
            <p className="section-kicker">МАЛЕНЬКИЕ ШАГИ</p>
            <h2 id="habit-form-title">{habit ? "Измени привычку" : "Новая привычка"}</h2>
            <p>Небольшое действие, которое хочется повторять.</p>
          </div>
          <button
            className="habit-form-close"
            type="button"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Закрыть форму"
          >
            <X size={18} />
          </button>
        </div>

        <form className="habit-form" onSubmit={(event) => void handleSubmit(event)} noValidate>
          <label className="habit-form-field">
            <span>Название</span>
            <input
              autoFocus
              maxLength={80}
              value={title}
              placeholder="Например, читать каждый день"
              aria-invalid={Boolean(validationError)}
              onChange={(event) => {
                setTitle(event.target.value);
                setValidationError(null);
              }}
            />
            <small>До 80 символов.</small>
          </label>
          <label className="habit-form-field">
            <span>Короткое описание <i>необязательно</i></span>
            <textarea
              maxLength={240}
              rows={3}
              value={description}
              placeholder="Добавь небольшую подсказку для себя"
              onChange={(event) => setDescription(event.target.value)}
            />
            <small>{description.length}/240 символов</small>
          </label>
          {(validationError || error) && (
            <p className="habit-form-error" role="alert">
              {validationError ?? error}
            </p>
          )}
          <div className="habit-form-actions">
            <button type="button" className="habit-form-cancel" onClick={onClose} disabled={isSaving}>
              Отмена
            </button>
            <button type="submit" className="habit-form-submit" disabled={isSaving}>
              {isSaving ? "Сохраняем…" : habit ? "Сохранить" : "Создать привычку"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
