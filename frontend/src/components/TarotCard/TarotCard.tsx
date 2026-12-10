import { RefreshCw, Sparkles } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  clearTarotHistory,
  drawTarotCard,
  getTarotHistory,
} from "../../services/entertainmentApi";
import type { TarotDraw } from "../../types/entertainment";
import { Card } from "../Card/Card";
import { TarotHistory } from "../TarotHistory/TarotHistory";
import { TarotResult } from "../TarotResult/TarotResult";
import "./TarotCard.css";

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export function TarotCard() {
  const [history, setHistory] = useState<TarotDraw[]>([]);
  const [currentDraw, setCurrentDraw] = useState<TarotDraw | null>(null);
  const [nextOffset, setNextOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [historyRefresh, setHistoryRefresh] = useState(0);
  const drawInFlight = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setIsLoadingHistory(true);
    setHistoryError(null);
    void getTarotHistory(0, controller.signal)
      .then((page) => {
        if (active) {
          setHistory(page.history);
          setCurrentDraw(page.history[0] ?? null);
          setNextOffset(page.nextOffset);
          setHasMore(page.hasMore);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setHistoryError(errorMessage(error, "Не удалось загрузить историю карт."));
        }
      })
      .finally(() => {
        if (active) {
          setIsLoadingHistory(false);
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [historyRefresh]);

  const handleDraw = async () => {
    if (drawInFlight.current) {
      return;
    }
    drawInFlight.current = true;
    setIsDrawing(true);
    setActionError(null);
    try {
      const draw = await drawTarotCard();
      setCurrentDraw(draw);
      setHistory((current) => {
        if (current.some(({ id }) => id === draw.id)) {
          return current;
        }
        return [draw, ...current];
      });
      setNextOffset((current) => current + 1);
    } catch (error: unknown) {
      setActionError(errorMessage(error, "Не удалось вытянуть карту. Попробуй ещё раз."));
    } finally {
      drawInFlight.current = false;
      setIsDrawing(false);
    }
  };

  const handleLoadMore = async () => {
    if (isLoadingMore || !hasMore) {
      return;
    }
    setIsLoadingMore(true);
    setHistoryError(null);
    try {
      const page = await getTarotHistory(nextOffset);
      setHistory((current) => {
        const existingIds = new Set(current.map(({ id }) => id));
        return [...current, ...page.history.filter(({ id }) => !existingIds.has(id))];
      });
      setNextOffset(page.nextOffset);
      setHasMore(page.hasMore);
    } catch (error: unknown) {
      setHistoryError(errorMessage(error, "Не удалось загрузить более ранние результаты."));
    } finally {
      setIsLoadingMore(false);
    }
  };

  const handleRetryHistory = useCallback(() => {
    setHistoryRefresh((current) => current + 1);
  }, []);

  const handleClear = async () => {
    if (!window.confirm("Очистить историю Таро? История кубика и остальные данные останутся без изменений.")) {
      return;
    }
    setIsClearing(true);
    setHistoryError(null);
    setActionError(null);
    try {
      await clearTarotHistory();
      setHistory([]);
      setCurrentDraw(null);
      setNextOffset(0);
      setHasMore(false);
    } catch (error: unknown) {
      setHistoryError(errorMessage(error, "Не удалось очистить историю Таро."));
    } finally {
      setIsClearing(false);
    }
  };

  return (
    <Card className="tarot-tool-card" aria-labelledby="tarot-tool-title">
      <div className="tarot-tool-heading">
        <span className="tarot-tool-icon" aria-hidden="true"><Sparkles size={16} /></span>
        <div>
          <p className="section-kicker">КАРТА ДЛЯ РАЗМЫШЛЕНИЯ</p>
          <h2 id="tarot-tool-title">Таро</h2>
        </div>
      </div>
      <p className="tarot-tool-intro">
        Вытяни карту из виртуальной колоды из 78 карт.
      </p>
      <button
        className="tarot-draw-button"
        type="button"
        onClick={() => void handleDraw()}
        disabled={isDrawing || isLoadingHistory}
      >
        {isDrawing ? <RefreshCw size={14} className="tarot-spinning" /> : <Sparkles size={14} />}
        {isDrawing ? "Вытягиваем…" : currentDraw ? "Вытянуть ещё раз" : "Вытянуть карту"}
      </button>

      {actionError && <p className="tarot-action-error" role="alert">{actionError}</p>}
      {currentDraw && <TarotResult draw={currentDraw} />}

      <p className="tarot-tool-disclaimer">
        Таро — развлекательный инструмент для саморефлексии, а не научный прогноз или руководство
        для медицинских, финансовых и других важных решений.
      </p>

      <TarotHistory
        history={history}
        isLoading={isLoadingHistory}
        isLoadingMore={isLoadingMore}
        isClearing={isClearing}
        hasMore={hasMore}
        error={historyError}
        onLoadMore={() => void handleLoadMore()}
        onRetry={handleRetryHistory}
        onClear={() => void handleClear()}
      />
    </Card>
  );
}
