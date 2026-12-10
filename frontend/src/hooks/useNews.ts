import { useCallback, useEffect, useState } from "react";
import { getNews, refreshNews } from "../services/newsApi";
import type { NewsPayload } from "../types/news";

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

export function useNews() {
  const [payload, setPayload] = useState<NewsPayload | null>(null);
  const [limit, setLimit] = useState(INITIAL_LIMIT);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (requestedLimit: number) => {
    setError(null);
    try {
      setPayload(await getNews(requestedLimit));
      setLimit(requestedLimit);
      return true;
    } catch (requestError: unknown) {
      setError(getErrorMessage(requestError));
      return false;
    }
  }, []);

  useEffect(() => {
    let active = true;
    void getNews(INITIAL_LIMIT)
      .then((result) => {
        if (active) {
          setPayload(result);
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
  }, []);

  const retry = useCallback(async () => {
    setIsLoading(true);
    await load(limit);
    setIsLoading(false);
  }, [limit, load]);

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    setError(null);
    try {
      setPayload(await refreshNews());
      setLimit(INITIAL_LIMIT);
    } catch (requestError: unknown) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsRefreshing(false);
    }
  }, []);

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
    isLoading,
    isLoadingMore,
    isRefreshing,
    error,
    canLoadMore: Boolean(payload && payload.news.length >= limit && limit < MAX_NEWS),
    retry,
    refresh,
    loadMore,
  };
}
