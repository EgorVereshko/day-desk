import { History, Trash2 } from "lucide-react";
import type { DiceRoll } from "../../types/entertainment";
import { formatActionDateTime } from "../../utils/entertainment";
import "./DiceHistory.css";

type DiceHistoryProps = {
  history: DiceRoll[];
  isLoading: boolean;
  isLoadingMore: boolean;
  isClearing: boolean;
  hasMore: boolean;
  error: string | null;
  onLoadMore: () => void;
  onRetry: () => void;
  onClear: () => void;
};

export function DiceHistory({
  history,
  isLoading,
  isLoadingMore,
  isClearing,
  hasMore,
  error,
  onLoadMore,
  onRetry,
  onClear,
}: DiceHistoryProps) {
  return (
    <section className="dice-history" aria-labelledby="dice-history-title">
      <div className="dice-history-heading">
        <h3 id="dice-history-title"><History size={14} aria-hidden="true" /> История бросков</h3>
        {history.length > 0 && (
          <button type="button" onClick={onClear} disabled={isClearing}>
            <Trash2 size={12} aria-hidden="true" />
            {isClearing ? "Очищаем…" : "Очистить"}
          </button>
        )}
      </div>

      {isLoading ? (
        <p className="dice-history-state" role="status">Загружаем историю…</p>
      ) : error ? (
        <div className="dice-history-error" role="alert">
          <p>{error}</p>
          <button type="button" onClick={onRetry}>Загрузить снова</button>
        </div>
      ) : history.length === 0 ? (
        <p className="dice-history-state">Здесь появятся результаты твоих бросков.</p>
      ) : (
        <>
          <ol className="dice-history-list">
            {history.map((roll) => (
              <li key={roll.id}>
                <span className="dice-history-value">{roll.result}</span>
                <time dateTime={roll.createdAt}>{formatActionDateTime(roll.createdAt)}</time>
              </li>
            ))}
          </ol>
          {hasMore && (
            <button
              className="dice-history-more"
              type="button"
              onClick={onLoadMore}
              disabled={isLoadingMore}
            >
              {isLoadingMore ? "Загружаем…" : "Показать более ранние"}
            </button>
          )}
        </>
      )}
    </section>
  );
}
