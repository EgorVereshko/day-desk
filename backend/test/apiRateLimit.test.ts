import express from "express";
import type { Server } from "node:http";
import { afterEach, describe, expect, it } from "vitest";
import { createApiRateLimiter } from "../src/middleware/apiRateLimit.js";

describe("API rate limiter", () => {
  let server: Server | undefined;

  afterEach(async () => {
    if (server?.listening) {
      await new Promise<void>((resolve, reject) => {
        server?.close((error) => error ? reject(error) : resolve());
      });
    }
    server = undefined;
  });

  it("limits requests per client and allows requests after the time window", async () => {
    let currentTime = 10_000;
    const app = express();
    app.use(createApiRateLimiter({
      maxRequests: 2,
      windowMs: 1_000,
      now: () => currentTime,
    }));
    app.get("/api/health", (_request, response) => response.json({ status: "ok" }));
    server = app.listen(0, "127.0.0.1");
    await new Promise<void>((resolve, reject) => {
      server?.once("listening", resolve);
      server?.once("error", reject);
    });
    const address = server.address();
    if (!address || typeof address === "string") {
      throw new Error("The rate limit test server did not bind to a TCP port.");
    }
    const url = `http://127.0.0.1:${address.port}/api/health`;

    expect((await fetch(url)).status).toBe(200);
    expect((await fetch(url)).status).toBe(200);
    const limited = await fetch(url);
    expect(limited.status).toBe(429);
    expect(limited.headers.get("retry-after")).toBe("1");
    currentTime += 1_001;
    expect((await fetch(url)).status).toBe(200);
  });
});
