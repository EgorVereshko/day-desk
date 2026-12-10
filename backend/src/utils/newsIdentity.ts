import { createHash } from "node:crypto";

export function normalizeNewsUrl(
  value: unknown,
  baseUrl: string,
  image = false,
): string | null {
  if (typeof value !== "string" || value.trim().length === 0 || value.length > 2048) {
    return null;
  }

  try {
    const url = new URL(value.trim(), baseUrl);
    if (
      (url.protocol !== "https:" && (image || url.protocol !== "http:")) ||
      url.username.length > 0 ||
      url.password.length > 0
    ) {
      return null;
    }

    url.hash = "";
    if (!image) {
      for (const key of [...url.searchParams.keys()]) {
        if (
          /^utm_/i.test(key) ||
          /^mc_[ce]id$/i.test(key) ||
          key === "at_medium" ||
          key === "at_campaign"
        ) {
          url.searchParams.delete(key);
        }
      }
    } else if (/(?:pixel|tracking|spacer)/i.test(url.pathname)) {
      return null;
    }

    return url.toString();
  } catch {
    return null;
  }
}

export function createNewsId(normalizedUrl: string): string {
  return createHash("sha256").update(normalizedUrl).digest("hex");
}
