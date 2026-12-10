import type { RequestHandler } from "express";

type RateLimitOptions = {
  maxRequests?: number;
  windowMs?: number;
  maxTrackedClients?: number;
  now?: () => number;
};

type ClientBucket = {
  count: number;
  resetAt: number;
};

export function createApiRateLimiter(options: RateLimitOptions = {}): RequestHandler {
  const maxRequests = options.maxRequests ?? 180;
  const windowMs = options.windowMs ?? 60_000;
  const maxTrackedClients = options.maxTrackedClients ?? 2_048;
  const now = options.now ?? Date.now;
  const clients = new Map<string, ClientBucket>();

  return (request, response, next) => {
    const currentTime = now();
    const clientId = request.socket.remoteAddress ?? "unknown";
    let bucket = clients.get(clientId);

    if (!bucket || currentTime >= bucket.resetAt) {
      if (!bucket && clients.size >= maxTrackedClients) {
        for (const [id, entry] of clients) {
          if (currentTime >= entry.resetAt) clients.delete(id);
        }
        if (clients.size >= maxTrackedClients) {
          const oldestClient = clients.keys().next().value;
          if (oldestClient !== undefined) clients.delete(oldestClient);
        }
      }
      bucket = { count: 0, resetAt: currentTime + windowMs };
      clients.set(clientId, bucket);
    }

    response.set("RateLimit-Limit", String(maxRequests));
    response.set("RateLimit-Reset", String(Math.ceil((bucket.resetAt - currentTime) / 1000)));
    if (bucket.count >= maxRequests) {
      response
        .set("RateLimit-Remaining", "0")
        .set("Retry-After", String(Math.max(1, Math.ceil((bucket.resetAt - currentTime) / 1000))))
        .status(429)
        .json({ error: "Слишком много запросов. Попробуй позже." });
      return;
    }

    bucket.count += 1;
    response.set("RateLimit-Remaining", String(maxRequests - bucket.count));
    next();
  };
}
