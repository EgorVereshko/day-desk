import { CalendarDays, Check, Sparkles, X } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import {
  INTEREST_CATEGORIES,
  type InterestCategory,
  type Profile,
  type ProfileFormErrors,
  type ProfileInput,
} from "../../types/profile";
import {
  calculateAge,
  formatAge,
  getTodayDateString,
  getZodiacSign,
  isValidBirthDate,
} from "../../utils/profile";
import { validateProfileInput } from "../../utils/profileValidation";
import { handleDialogKeyDown } from "../../utils/dialog";
import "./ProfileForm.css";

type ProfileFormProps = {
  profile: Profile | null;
  isSaving: boolean;
  saveError: string | null;
  onSave: (input: ProfileInput) => Promise<void>;
  onClose?: () => void;
};

export function ProfileForm({
  profile,
  isSaving,
  saveError,
  onSave,
  onClose,
}: ProfileFormProps) {
  const [name, setName] = useState(profile?.name ?? "");
  const [birthDate, setBirthDate] = useState(profile?.birthDate ?? "");
  const [interests, setInterests] = useState<InterestCategory[]>(
    profile?.interests ?? [],
  );
  const [errors, setErrors] = useState<ProfileFormErrors>({});
  const dialogRef = useRef<HTMLElement>(null);
  const today = getTodayDateString();
  const validBirthDate = isValidBirthDate(birthDate);
  const age = validBirthDate ? calculateAge(birthDate) : null;
  const zodiac = validBirthDate ? getZodiacSign(birthDate) : null;

  const toggleInterest = (interest: InterestCategory, selected: boolean) => {
    setInterests((current) => {
      if (selected) {
        return current.includes(interest) ? current : [...current, interest];
      }

      return current.filter((item) => item !== interest);
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const input: ProfileInput = {
      name: name.trim(),
      birthDate,
      interests: [...new Set(interests)],
    };
    const nextErrors = validateProfileInput(input);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    await onSave(input);
  };

  return (
    <div className="profile-form-backdrop">
      <section
        ref={dialogRef}
        className="profile-form-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-form-title"
        onKeyDown={(event) => handleDialogKeyDown(event, dialogRef.current, onClose, !isSaving)}
      >
        <div className="profile-form-heading">
          <div className="profile-form-mark"><Sparkles size={18} /></div>
          <div>
            <p className="section-kicker">ТВОЁ ЛИЧНОЕ ПРОСТРАНСТВО</p>
            <h2 id="profile-form-title">
              {profile ? "Обнови свой профиль" : "Давай знакомиться"}
            </h2>
            <p className="profile-form-intro">
              {profile
                ? "Измени данные — они обновятся сразу после сохранения."
                : "Заполни пару деталей, чтобы сделать его по-настоящему твоим."}
            </p>
          </div>
          {onClose && (
            <button
              className="profile-form-close"
              type="button"
              onClick={onClose}
              aria-label="Закрыть форму"
            >
              <X size={18} />
            </button>
          )}
        </div>

        <form className="profile-form" onSubmit={(event) => void handleSubmit(event)} noValidate>
          <div className="profile-form-fields">
            <label className="profile-form-field">
              <span>Как тебя зовут?</span>
              <input
                type="text"
                name="name"
                value={name}
                maxLength={80}
                autoComplete="name"
                autoFocus
                placeholder="Например, Анна"
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? "profile-name-error" : "profile-name-hint"}
                onChange={(event) => {
                  setName(event.target.value);
                  setErrors((current) => ({ ...current, name: undefined }));
                }}
              />
              {errors.name ? (
                <small className="profile-field-error" id="profile-name-error" role="alert">
                  {errors.name}
                </small>
              ) : (
                <small id="profile-name-hint">Это имя будет видно только в твоём пространстве.</small>
              )}
            </label>

            <label className="profile-form-field">
              <span>Дата рождения</span>
              <span className="date-input-wrap">
                <input
                  type="date"
                  name="birthDate"
                  value={birthDate}
                  max={today}
                  aria-invalid={Boolean(errors.birthDate)}
                  aria-describedby={errors.birthDate ? "profile-birth-error" : "profile-birth-hint"}
                  onChange={(event) => {
                    setBirthDate(event.target.value);
                    setErrors((current) => ({ ...current, birthDate: undefined }));
                  }}
                />
                <CalendarDays size={16} aria-hidden="true" />
              </span>
              {errors.birthDate ? (
                <small className="profile-field-error" id="profile-birth-error" role="alert">
                  {errors.birthDate}
                </small>
              ) : (
                <small id="profile-birth-hint">Будущий день выбрать нельзя.</small>
              )}
              {age !== null && zodiac && (
                <span className="profile-date-preview" aria-live="polite">
                  <span>{formatAge(age)}</span>
                  <span className="preview-divider" />
                  <span><i aria-hidden="true">{zodiac.symbol}</i> {zodiac.name}</span>
                </span>
              )}
            </label>
          </div>

          <fieldset className="profile-interests-field">
            <legend>Что тебе интересно?</legend>
            <p>Выбери несколько тем. Их всегда можно изменить позже.</p>
            <div className="profile-interest-options">
              {INTEREST_CATEGORIES.map((interest) => {
                const selected = interests.includes(interest);
                return (
                  <label
                    className={`profile-interest-option${selected ? " is-selected" : ""}`}
                    key={interest}
                  >
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={(event) => toggleInterest(interest, event.target.checked)}
                    />
                    <span className="interest-check" aria-hidden="true">
                      {selected && <Check size={12} />}
                    </span>
                    <span>{interest}</span>
                  </label>
                );
              })}
            </div>
            {errors.interests && (
              <small className="profile-field-error" role="alert">{errors.interests}</small>
            )}
          </fieldset>

          {saveError && (
            <p className="profile-save-error" role="alert">
              Не удалось сохранить профиль. {saveError}
            </p>
          )}

          <div className="profile-form-actions">
            {onClose && (
              <button
                className="profile-cancel-button"
                type="button"
                onClick={onClose}
                disabled={isSaving}
              >
                Отмена
              </button>
            )}
            <button className="profile-submit-button" type="submit" disabled={isSaving}>
              {isSaving ? "Сохраняем…" : profile ? "Сохранить изменения" : "Сохранить профиль"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
