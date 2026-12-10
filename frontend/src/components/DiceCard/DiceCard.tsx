import { Dices, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  clearDiceHistory,
  getDiceHistory,
  rollDice,
} from "../../services/entertainmentApi";
import type { DiceRoll } from "../../types/entertainment";
import { Card } from "../Card/Card";
import { DiceHistory } from "../DiceHistory/DiceHistory";
import { DiceResult } from "../DiceResult/DiceResult";
import "./DiceCard.css";

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export function DiceCard() {
  const [history, setHistory] = useState<DiceRoll[]>([]);
  const [currentRoll, setCurrentRoll] = useState<DiceRoll | null>(null);
  const [nextOffset, setNextOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isRolling, setIsRolling] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [historyRefresh, setHistoryRefresh] = useState(0);
  const rollInFlight = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setIsLoadingHistory(true);
    setHistoryError(null);
    void getDiceHistory(0, controller.signal)
      .then((page) => {
        if (active) {
          setHistory(page.history);
          setCurrentRoll(page.history[0] ?? null);
          setNextOffset(page.nextOffset);
          setHasMore(page.hasMore);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setHistoryError(errorMessage(error, "Не удалось загрузить историю бросков."));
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

  const handleRoll = async () => {
    if (rollInFlight.current) {
      return;
    }
    rollInFlight.current = true;
    setIsRolling(true);
    setActionError(null);
    try {
      const roll = await rollDice();
      setCurrentRoll(roll);
      setHistory((current) => {
        if (current.some(({ id }) => id === roll.id)) {
          return current;
        }
        return [roll, ...current];
      });
      setNextOffset((current) => current + 1);
    } catch (error: unknown) {
      setActionError(errorMessage(error, "Не удалось бросить кубик. Попробуй ещё раз."));
    } finally {
      rollInFlight.current = false;
      setIsRolling(false);
    }
  };

  const handleLoadMore = async () => {
    if (isLoadingMore || !hasMore) {
      return;
    }
    setIsLoadingMore(true);
    setHistoryError(null);
    try {
      const page = await getDiceHistory(nextOffset);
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
    if (!window.confirm("Очистить историю бросков? История Таро и остальные данные останутся без изменений.")) {
      return;
    }
    setIsClearing(true);
    setHistoryError(null);
    setActionError(null);
    try {
      await clearDiceHistory();
      setHistory([]);
      setCurrentRoll(null);
      setNextOffset(0);
      setHasMore(false);
    } catch (error: unknown) {
      setHistoryError(errorMessage(error, "Не удалось очистить историю бросков."));
    } finally {
      setIsClearing(false);
    }
  };

  return (
    <Card className="dice-tool-card" aria-labelledby="dice-tool-title">
      <div className="dice-tool-heading">
        <span className="dice-tool-icon" aria-hidden="true"><Dices size={16} /></span>
        <div>
          <p className="section-kicker">СЛУЧАЙНЫЙ РЕЗУЛЬТАТ</p>
          <h2 id="dice-tool-title">Виртуальный кубик</h2>
        </div>
      </div>
      <p className="dice-tool-intro">Обычный шестигранный кубик: от одного до шести.</p>
      <div className="dice-tool-action">
        <DiceResult roll={currentRoll} isRolling={isRolling} />
        <button
          className="dice-roll-button"
          type="button"
          onClick={() => void handleRoll()}
          disabled={isRolling || isLoadingHistory}
        >
          {isRolling ? <RefreshCw size={14} className="dice-spinning" /> : <Dices size={14} />}
          {isRolling ? "Бросаем…" : currentRoll ? "Бросить ещё раз" : "Бросить кубик"}
        </button>
      </div>

      {actionError && <p className="dice-action-error" role="alert">{actionError}</p>}

      <DiceHistory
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
