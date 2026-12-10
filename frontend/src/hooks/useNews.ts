import { useCallback, useEffect, useRef, useState } from "react";
import {
  getNews,
  refreshNews,
  resetNewsPersonalization,
  setNewsFeedback,
} from "../services/newsApi";
import type {
  NewsFeedback,
  NewsItem,
  NewsPayload,
  NewsPreferences,
} from "../types/news";
import type { InterestCategory } from "../types/profile";

const INITIAL_LIMIT = 12;
const MAX_NEWS = 60;
const PAGE_SIZE = 12;

function getErrorMessage(error: unknown): string {
  if (error instanceof TypeError) {
    return "Не удалось связаться с сервером. Проверь соединение и попробуй снова.";
  }
  return error instanceof Error
    ? error.message
    : "Не удалось загрузить новости. Попробуй ещё раз.";
}

export function useNews(interests: readonly InterestCategory[]) {
  const [payload, setPayload] = useState<NewsPayload | null>(null);
  const [preferences, setPreferences] = useState<NewsPreferences>({
    interests: [...interests],
    positiveFeedbackCount: 0,
    negativeFeedbackCount: 0,
  });
  const [limit, setLimit] = useState(INITIAL_LIMIT);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [pendingFeedbackIds, setPendingFeedbackIds] = useState<Set<string>>(new Set());
  const pendingFeedbackRef = useRef(new Set<string>());
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const interestKey = JSON.stringify(interests);

  const load = useCallback(async (requestedLimit: number) => {
    setError(null);
    try {
      const result = await getNews(requestedLimit);
      setPayload(result);
      setPreferences(result.preferences);
      setLimit(requestedLimit);
      return true;
    } catch (requestError: unknown) {
      setError(getErrorMessage(requestError));
      return false;
    }
  }, []);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError(null);
    void getNews(INITIAL_LIMIT)
      .then((result) => {
        if (active) {
          setPayload(result);
          setPreferences(result.preferences);
          setLimit(INITIAL_LIMIT);
          setError(null);
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(getErrorMessage(requestError));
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
  }, [interestKey]);

  const retry = useCallback(async () => {
    setIsLoading(true);
    await load(limit);
    setIsLoading(false);
  }, [limit, load]);

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    setError(null);
    setNotice(null);
    try {
      const result = await refreshNews();
      setPayload(result);
      setPreferences(result.preferences);
      setLimit(INITIAL_LIMIT);
    } catch (requestError: unknown) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  const submitFeedback = useCallback(async (item: NewsItem, feedback: NewsFeedback) => {
    if (pendingFeedbackRef.current.has(item.id)) {
      return;
    }
    pendingFeedbackRef.current.add(item.id);
    setPendingFeedbackIds((current) => new Set(current).add(item.id));
    setError(null);
    setNotice(null);
    try {
      const result = await setNewsFeedback(item, feedback);
      setPayload((current) => current && ({
        ...current,
        news: current.news.map((newsItem) =>
          newsItem.id === item.id ? { ...newsItem, feedback: result.feedback } : newsItem,
        ),
      }));
      setPreferences(result.preferences);
      setNotice(result.feedback === "neutral" ? "Оценка отменена." : "Оценка сохранена.");
    } catch (requestError: unknown) {
      setError(getErrorMessage(requestError));
    } finally {
      pendingFeedbackRef.current.delete(item.id);
      setPendingFeedbackIds((current) => {
        const next = new Set(current);
        next.delete(item.id);
        return next;
      });
    }
  }, []);

  const reset = useCallback(async () => {
    setIsResetting(true);
    setError(null);
    setNotice(null);
    try {
      const nextPreferences = await resetNewsPersonalization();
      setPreferences(nextPreferences);
      const refreshed = await getNews(limit);
      setPayload(refreshed);
      setPreferences(refreshed.preferences);
      setNotice("Оценки сброшены. Подборка обновлена по интересам.");
    } catch (requestError: unknown) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsResetting(false);
    }
  }, [limit]);

  const loadMore = useCallback(async () => {
    if (!payload || isLoadingMore || limit >= MAX_NEWS || payload.news.length < limit) {
      return;
    }
    setIsLoadingMore(true);
    const nextLimit = Math.min(MAX_NEWS, limit + PAGE_SIZE);
    await load(nextLimit);
    setIsLoadingMore(false);
  }, [isLoadingMore, limit, load, payload]);

  return {
    payload,
    preferences,
    isLoading,
    isLoadingMore,
    isRefreshing,
    isResetting,
    pendingFeedbackIds,
    error,
    notice,
    canLoadMore: Boolean(payload && payload.news.length >= limit && limit < MAX_NEWS),
    retry,
    refresh,
    loadMore,
    submitFeedback,
    reset,
  };
}
