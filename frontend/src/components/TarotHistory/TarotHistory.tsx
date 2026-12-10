import { History, Trash2 } from "lucide-react";
import type { TarotDraw } from "../../types/entertainment";
import { formatActionDateTime } from "../../utils/entertainment";
import "./TarotHistory.css";

type TarotHistoryProps = {
  history: TarotDraw[];
  isLoading: boolean;
  isLoadingMore: boolean;
  isClearing: boolean;
  hasMore: boolean;
  error: string | null;
  onLoadMore: () => void;
  onRetry: () => void;
  onClear: () => void;
};

export function TarotHistory({
  history,
  isLoading,
  isLoadingMore,
  isClearing,
  hasMore,
  error,
  onLoadMore,
  onRetry,
  onClear,
}: TarotHistoryProps) {
  return (
    <section className="tarot-history" aria-labelledby="tarot-history-title">
      <div className="tarot-history-heading">
        <h3 id="tarot-history-title"><History size={14} aria-hidden="true" /> История вытягиваний</h3>
        {history.length > 0 && (
          <button type="button" onClick={onClear} disabled={isClearing}>
            <Trash2 size={12} aria-hidden="true" />
            {isClearing ? "Очищаем…" : "Очистить"}
          </button>
        )}
      </div>

      {isLoading ? (
        <p className="tarot-history-state" role="status">Загружаем историю…</p>
      ) : error ? (
        <div className="tarot-history-error" role="alert">
          <p>{error}</p>
          <button type="button" onClick={onRetry}>Загрузить снова</button>
        </div>
      ) : history.length === 0 ? (
        <p className="tarot-history-state">Здесь появятся карты, которые ты вытянул.</p>
      ) : (
        <>
          <ol className="tarot-history-list">
            {history.map((draw) => (
              <li key={draw.id}>
                <span className="tarot-history-symbol" aria-hidden="true">{draw.card.symbol}</span>
                <span className="tarot-history-name">{draw.card.title}</span>
                <time dateTime={draw.createdAt}>{formatActionDateTime(draw.createdAt)}</time>
              </li>
            ))}
          </ol>
          {hasMore && (
            <button
              className="tarot-history-more"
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
