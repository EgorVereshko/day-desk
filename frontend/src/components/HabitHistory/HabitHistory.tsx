import { useEffect, useState } from "react";
import { getHabitHistory } from "../../services/habitsApi";
import type { HabitHistory as HabitHistoryData, HabitHistoryPeriod } from "../../types/habits";
import { formatDateLabel } from "../../utils/calendar";
import "./HabitHistory.css";

type HabitHistoryProps = {
  habitId: number;
};

const periods: Array<{ value: HabitHistoryPeriod; label: string }> = [
  { value: "7", label: "7 дней" },
  { value: "30", label: "30 дней" },
  { value: "all", label: "Всё время" },
];

export function HabitHistory({ habitId }: HabitHistoryProps) {
  const [period, setPeriod] = useState<HabitHistoryPeriod>("7");
  const [history, setHistory] = useState<HabitHistoryData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError(null);
    void getHabitHistory(habitId, period)
      .then((result) => {
        if (active) {
          setHistory(result);
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Не удалось загрузить историю.",
          );
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [habitId, period]);

  return (
    <div className="habit-history">
      <div className="habit-history-periods" role="group" aria-label="Период истории">
        {periods.map((option) => (
          <button
            type="button"
            key={option.value}
            className={period === option.value ? "is-active" : ""}
            aria-pressed={period === option.value}
            onClick={() => setPeriod(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <p className="habit-history-state" role="status">Загружаем историю…</p>
      ) : error ? (
        <p className="habit-history-error" role="alert">{error}</p>
      ) : history ? (
        <>
          <div className="habit-history-stats">
            <div>
              <strong>{history.completedInPeriod}<small>/{history.eligibleDays}</small></strong>
              <span>выполнено за период</span>
            </div>
            <div>
              <strong>{history.completedDays}</strong>
              <span>выполненных дней всего</span>
            </div>
            <div>
              <strong>{history.daysSinceCreation}</strong>
              <span>дней с создания</span>
            </div>
          </div>
          <div
            className="habit-history-progress"
            role="progressbar"
            aria-label="Выполнение за период"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={history.completionPercentage}
          >
            <span style={{ width: `${history.completionPercentage}%` }} />
          </div>
          <p className="habit-history-percent">{history.completionPercentage}% за выбранный период</p>
          <div className="habit-history-dates">
            <strong>Последние выполнения</strong>
            {history.recentCompletions.length > 0 ? (
              <ul>
                {history.recentCompletions.map((date) => (
                  <li key={date}>{formatDateLabel(date)}</li>
                ))}
              </ul>
            ) : (
              <span>Пока нет отметок</span>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}
