import { RefreshCw, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import type { DailyAffirmation } from "../../types/dailyContent";
import { getDailyAffirmation } from "../../services/dailyContentApi";
import { formatDateLabel } from "../../utils/calendar";
import { Card } from "../Card/Card";
import "./DailyAffirmationCard.css";

type DailyAffirmationCardProps = {
  selectedDate: string;
};

export function DailyAffirmationCard({ selectedDate }: DailyAffirmationCardProps) {
  const [affirmation, setAffirmation] = useState<DailyAffirmation | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setIsLoading(true);
    setError(null);

    void getDailyAffirmation(selectedDate, controller.signal)
      .then((result) => {
        if (active) {
          setAffirmation(result);
        }
      })
      .catch((reason: unknown) => {
        if (active) {
          setAffirmation(null);
          setError(
            reason instanceof Error
              ? reason.message
              : "Не удалось получить установку дня. Попробуй ещё раз.",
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
      controller.abort();
    };
  }, [retry, selectedDate]);

  return (
    <Card className="daily-affirmation-card" aria-labelledby="daily-affirmation-title">
      <div className="daily-affirmation-heading">
        <span className="daily-affirmation-icon" aria-hidden="true">
          <Sun size={16} strokeWidth={1.7} />
        </span>
        <div>
          <p className="section-kicker">МЯГКОЕ НАПОМИНАНИЕ</p>
          <h2 id="daily-affirmation-title">Установка дня</h2>
        </div>
        <span className="daily-affirmation-date">{formatDateLabel(selectedDate)}</span>
      </div>

      {isLoading ? (
        <p className="daily-affirmation-state" role="status">Ищем слова для этого дня…</p>
      ) : error ? (
        <div className="daily-affirmation-error" role="alert">
          <p>{error}</p>
          <button type="button" onClick={() => setRetry((current) => current + 1)}>
            <RefreshCw size={13} aria-hidden="true" />
            Попробовать снова
          </button>
        </div>
      ) : affirmation ? (
        <blockquote className="daily-affirmation-quote">
          <span aria-hidden="true">“</span>
          <p>{affirmation.text}</p>
        </blockquote>
      ) : null}
    </Card>
  );
}
