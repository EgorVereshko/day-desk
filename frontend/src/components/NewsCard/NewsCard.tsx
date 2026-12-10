import { AlertCircle, LoaderCircle, Newspaper, RefreshCw } from "lucide-react";
import { useNews } from "../../hooks/useNews";
import type { InterestCategory } from "../../types/profile";
import { Card } from "../Card/Card";
import { NewsItem } from "../NewsItem/NewsItem";
import { PersonalizationPanel } from "../PersonalizationPanel/PersonalizationPanel";
import "./NewsCard.css";

type NewsCardProps = {
  interests: readonly InterestCategory[];
};

function formatUpdatedAt(value: string | null): string | null {
  if (!value) {
    return null;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function NewsCard({ interests }: NewsCardProps) {
  const {
    payload,
    preferences,
    isLoading,
    isLoadingMore,
    isRefreshing,
    isResetting,
    pendingFeedbackIds,
    error,
    notice,
    canLoadMore,
    retry,
    refresh,
    loadMore,
    submitFeedback,
    reset,
  } = useNews(interests);
  const news = payload?.news ?? [];
  const [featured, ...stories] = news;
  const sources = payload?.sources ?? [];
  const unavailableSources = sources.filter(
    ({ status }) => status === "unavailable" || status === "stale",
  ).length;
  const availableSources = sources.filter(({ status }) => status === "available").length;
  const updatedAt = formatUpdatedAt(payload?.updatedAt ?? null);

  let sourceMessage: string | null = null;
  if (unavailableSources > 0) {
    if (availableSources === 0 && news.length === 0) {
      sourceMessage = "Сейчас ни один RSS-источник недоступен.";
    } else if (availableSources === 0) {
      sourceMessage = "Источники временно недоступны — показаны последние сохранённые новости.";
    } else {
      sourceMessage = `Временно недоступны ${unavailableSources} из ${sources.length} источников; показываем доступные публикации и последний кэш.`;
    }
  }

  return (
    <Card className="news-card" id="news" aria-label="Новости из RSS-источников">
      <div className="section-heading news-heading">
        <div>
          <p className="section-kicker">СВЕЖЕЕ ИЗ ИСТОЧНИКОВ</p>
          <h2><Newspaper size={19} strokeWidth={1.7} /> Новости</h2>
        </div>
        <div className="news-heading-actions">
          {updatedAt && <span className="news-updated">Обновлено · {updatedAt}</span>}
          <button
            className="news-refresh-button"
            type="button"
            onClick={() => void refresh()}
            disabled={isLoading || isRefreshing}
            aria-label="Обновить новости"
            title="Обновить новости"
          >
            <RefreshCw
              size={15}
              className={isRefreshing ? "is-spinning" : ""}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      <PersonalizationPanel
        preferences={preferences}
        isResetting={isResetting}
        onReset={() => void reset()}
      />

      {error && (
        <div className="news-message is-error" role="alert">
          <span><AlertCircle size={14} aria-hidden="true" /> {error}</span>
          <button type="button" onClick={() => void retry()} disabled={isLoading}>
            Повторить
          </button>
        </div>
      )}
      {notice && <p className="news-message is-success" role="status">{notice}</p>}
      {sourceMessage && (
        <p
          className={`news-message ${availableSources === 0 ? "is-error" : "is-warning"}`}
          role="status"
        >
          <AlertCircle size={14} aria-hidden="true" />
          <span>{sourceMessage}</span>
        </p>
      )}

      {isLoading && !payload ? (
        <div className="news-loading" role="status">
          <LoaderCircle size={17} className="is-spinning" aria-hidden="true" />
          <span>Загружаем свежие публикации…</span>
        </div>
      ) : featured ? (
        <>
          <NewsItem
            item={featured}
            featured
            isFeedbackPending={pendingFeedbackIds.has(featured.id)}
            onFeedback={(item, feedback) => void submitFeedback(item, feedback)}
          />
          {stories.length > 0 && (
            <div className="news-list">
              {stories.map((story) => (
                <NewsItem
                  key={story.id}
                  item={story}
                  isFeedbackPending={pendingFeedbackIds.has(story.id)}
                  onFeedback={(item, feedback) => void submitFeedback(item, feedback)}
                />
              ))}
            </div>
          )}
          <div className="news-footer">
            <span>{news.length} {news.length === 1 ? "публикация" : "публикаций"}</span>
            {canLoadMore && (
              <button
                type="button"
                onClick={() => void loadMore()}
                disabled={isLoadingMore}
              >
                {isLoadingMore ? "Загружаем…" : "Показать ещё"}
              </button>
            )}
          </div>
        </>
      ) : isLoading ? (
        <div className="news-loading" role="status">
          <LoaderCircle size={17} className="is-spinning" aria-hidden="true" />
          <span>Обновляем ленту…</span>
        </div>
      ) : (
        <div className="news-empty">
          <Newspaper size={21} strokeWidth={1.5} aria-hidden="true" />
          <strong>Пока нет публикаций</strong>
          <span>
            {unavailableSources > 0
              ? "Проверь доступность источников и попробуй обновить ленту."
              : "В подключённых RSS-лентах сейчас нет подходящих материалов."}
          </span>
          <button type="button" onClick={() => void refresh()} disabled={isRefreshing}>
            {isRefreshing ? "Обновляем…" : "Обновить ленту"}
          </button>
        </div>
      )}
    </Card>
  );
}
