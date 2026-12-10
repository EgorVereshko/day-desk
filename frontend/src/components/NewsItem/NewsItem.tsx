import { ArrowUpRight, ThumbsDown, ThumbsUp } from "lucide-react";
import { useState } from "react";
import type { NewsFeedback, NewsItem as NewsItemData } from "../../types/news";
import "./NewsItem.css";

type NewsItemProps = {
  item: NewsItemData;
  featured?: boolean;
  isFeedbackPending: boolean;
  onFeedback: (item: NewsItemData, feedback: NewsFeedback) => void;
};

const categoryLabels: Record<NewsItemData["category"], string> = {
  general: "Общие новости",
  technology: "Технологии",
  science: "Наука",
  business: "Бизнес",
  sports: "Спорт",
  culture: "Культура",
  world: "Международные новости",
  games: "Игры",
  health: "Здоровье",
  education: "Образование",
  cinema: "Кино",
  music: "Музыка",
  travel: "Путешествия",
};

function formatPublicationDate(value: string | null): string | null {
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
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function NewsItem({
  item,
  featured = false,
  isFeedbackPending,
  onFeedback,
}: NewsItemProps) {
  const [imageUnavailable, setImageUnavailable] = useState(false);
  const publicationDate = formatPublicationDate(item.publishedAt);
  const showImage = Boolean(item.imageUrl && !imageUnavailable);

  return (
    <article
      className={`news-item${featured ? " is-featured" : ""}${showImage ? " has-image" : ""}`}
    >
      {showImage && (
        <a
          className="news-item-image"
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Открыть публикацию: ${item.title}`}
          tabIndex={featured ? 0 : -1}
        >
          <img
            src={item.imageUrl ?? undefined}
            alt=""
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImageUnavailable(true)}
          />
        </a>
      )}
      <div className="news-item-content">
        <div className="news-item-meta">
          <span className="news-item-category">{categoryLabels[item.category]}</span>
          <span>{item.source}</span>
          {publicationDate && (
            <time dateTime={item.publishedAt ?? undefined}>{publicationDate}</time>
          )}
        </div>
        <h3>
          <a href={item.url} target="_blank" rel="noopener noreferrer">
            {item.title}
          </a>
        </h3>
        {item.description && <p className="news-item-description">{item.description}</p>}
        {item.recommendationReasons.length > 0 && (
          <div className="news-recommendation-reasons">
            <strong>Почему рекомендовано?</strong>
            <ul>
              {item.recommendationReasons.map((reason) => <li key={reason}>{reason}</li>)}
            </ul>
          </div>
        )}
        <div className="news-feedback-actions" aria-label="Оценка публикации">
          <button
            type="button"
            className={item.feedback === "interested" ? "is-selected" : ""}
            aria-pressed={item.feedback === "interested"}
            disabled={isFeedbackPending}
            onClick={() => onFeedback(
              item,
              item.feedback === "interested" ? "neutral" : "interested",
            )}
          >
            <ThumbsUp size={12} aria-hidden="true" />
            Интересно
          </button>
          <button
            type="button"
            className={item.feedback === "not_interested" ? "is-selected is-negative" : ""}
            aria-pressed={item.feedback === "not_interested"}
            disabled={isFeedbackPending}
            onClick={() => onFeedback(
              item,
              item.feedback === "not_interested" ? "neutral" : "not_interested",
            )}
          >
            <ThumbsDown size={12} aria-hidden="true" />
            Не интересно
          </button>
        </div>
        <a
          className="news-item-link"
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          Читать в источнике <ArrowUpRight size={14} aria-hidden="true" />
        </a>
      </div>
    </article>
  );
}
