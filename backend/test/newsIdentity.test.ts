import { describe, expect, it } from "vitest";
import { createNewsId, normalizeNewsUrl } from "../src/utils/newsIdentity";

describe("stable news identity", () => {
  it("ignores tracking parameters but preserves meaningful query parameters", () => {
    const first = normalizeNewsUrl(
      "https://example.com/story?id=42&utm_source=feed&mc_cid=abc#top",
      "https://example.com/feed.xml",
    );
    const second = normalizeNewsUrl(
      "https://example.com/story?mc_cid=def&id=42&utm_medium=rss",
      "https://example.com/feed.xml",
    );

    expect(first).toBe("https://example.com/story?id=42");
    expect(second).toBe(first);
    expect(createNewsId(first ?? "")).toBe(createNewsId(second ?? ""));
  });
});
