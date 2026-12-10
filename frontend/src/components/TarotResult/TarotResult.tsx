import type { TarotDraw } from "../../types/entertainment";
import { formatActionDateTime } from "../../utils/entertainment";
import "./TarotResult.css";

type TarotResultProps = {
  draw: TarotDraw;
};

export function TarotResult({ draw }: TarotResultProps) {
  const { card } = draw;

  return (
    <article className={`tarot-result tarot-result-${card.arcana}`}>
      <div className="tarot-illustration" aria-label={`${card.title}, стилизованная карта`}>
        <span className="tarot-illustration-number">{card.numberLabel}</span>
        <span className="tarot-illustration-symbol" aria-hidden="true">{card.symbol}</span>
        <span className="tarot-illustration-suit">
          {card.suit ?? "СТАРШИЙ АРКАН"}
        </span>
      </div>
      <div className="tarot-result-copy">
        <div className="tarot-result-meta">
          {card.arcana === "major"
            ? "Старший аркан"
            : `${card.numberLabel} · ${card.suit}`}
          <time dateTime={draw.createdAt}>{formatActionDateTime(draw.createdAt)}</time>
        </div>
        <h3>{card.title}</h3>
        <p className="tarot-result-description">{card.description}</p>
        <p><strong>Значение:</strong> {card.meaning}</p>
        <p className="tarot-reflection"><strong>Для размышления:</strong> {card.reflection}</p>
      </div>
    </article>
  );
}
