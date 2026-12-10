import { ArrowRight, Bookmark, Clock3, Newspaper } from "lucide-react";
import { news } from "../../data/dashboard";
import { Card } from "../Card/Card";
import "./NewsCard.css";

export function NewsCard() {
  const [featured, ...stories] = news;

  return (
    <Card className="news-card" id="news" aria-label="Новости и статьи">
      <div className="section-heading news-heading">
        <div>
          <p className="section-kicker">ВЫБРАНО ДЛЯ ТЕБЯ</p>
          <h2><Newspaper size={19} strokeWidth={1.7} /> Журнал</h2>
        </div>
        <span className="news-count">03 материала</span>
      </div>

      <article className="featured-story">
        <div className={`story-art art-${featured.visual}`} aria-hidden="true">
          <span className="art-sun" />
          <span className="art-orbit art-orbit-one" />
          <span className="art-orbit art-orbit-two" />
          <span className="art-caption">slow<br />living</span>
          <span className="art-number">01 / 03</span>
        </div>
        <div className="featured-copy">
          <div className="story-meta">
            <span>{featured.category}</span>
            <span className="meta-dot">·</span>
            <span><Clock3 size={12} /> {featured.time}</span>
          </div>
          <h3>{featured.title}</h3>
          <p>{featured.summary}</p>
          <div className="featured-bottom">
            <span className="read-story">Читать статью <ArrowRight size={15} /></span>
            <Bookmark size={17} strokeWidth={1.7} aria-label="Сохранить статью" />
          </div>
        </div>
      </article>

      <div className="story-list">
        {stories.map((story, index) => (
          <article className="story-row" key={story.title}>
            <div className={`story-thumb thumb-${story.visual}`} aria-hidden="true">
              <span>{index === 0 ? "02" : "03"}</span>
            </div>
            <div className="story-row-copy">
              <span className="story-category">{story.category} <span>·</span> {story.time}</span>
              <h3>{story.title}</h3>
              <p>{story.summary}</p>
            </div>
            <ArrowRight size={17} className="story-row-arrow" aria-hidden="true" />
          </article>
        ))}
      </div>
    </Card>
  );
}
