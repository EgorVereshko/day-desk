import { ChevronDown, RotateCcw, Sparkles } from "lucide-react";
import type { NewsPreferences } from "../../types/news";
import "./PersonalizationPanel.css";

type PersonalizationPanelProps = {
  preferences: NewsPreferences;
  isResetting: boolean;
  onReset: () => void;
};

export function PersonalizationPanel({
  preferences,
  isResetting,
  onReset,
}: PersonalizationPanelProps) {
  const resetWithConfirmation = () => {
    if (window.confirm("Сбросить оценки новостей? Интересы профиля останутся без изменений.")) {
      onReset();
    }
  };

  return (
    <details className="personalization-panel">
      <summary>
        <Sparkles size={15} aria-hidden="true" />
        Настройки персонализации
        <ChevronDown className="personalization-chevron" size={14} aria-hidden="true" />
      </summary>
      <div className="personalization-content">
        <div>
          <span className="personalization-label">ТВОИ ИНТЕРЕСЫ</span>
          <p>
            {preferences.interests.length > 0
              ? preferences.interests.join(" · ")
              : "Не выбраны — подборка учитывает свежесть и оценки."}
          </p>
        </div>
        <div className="personalization-feedback-counts">
          <span>Интересно <strong>{preferences.positiveFeedbackCount}</strong></span>
          <span>Не интересно <strong>{preferences.negativeFeedbackCount}</strong></span>
        </div>
        <p className="personalization-explanation">
          Подборка учитывает темы публикаций, свежесть и твои оценки. Ни одна категория
          полностью не исключается.
        </p>
        <button
          type="button"
          onClick={resetWithConfirmation}
          disabled={isResetting || preferences.positiveFeedbackCount + preferences.negativeFeedbackCount === 0}
        >
          <RotateCcw size={13} aria-hidden="true" />
          {isResetting ? "Сбрасываем…" : "Сбросить персонализацию"}
        </button>
      </div>
    </details>
  );
}
