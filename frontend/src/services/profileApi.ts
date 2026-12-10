import {
  INTEREST_CATEGORIES,
  type InterestCategory,
  type Profile,
  type ProfileInput,
} from "../types/profile";

const endpoint = "/api/profile";
const allowedInterests = new Set<string>(INTEREST_CATEGORIES);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isInterestCategory(value: unknown): value is InterestCategory {
  return typeof value === "string" && allowedInterests.has(value);
}

function parseProfileResponse(value: unknown): Profile | null {
  if (!isRecord(value) || !("profile" in value)) {
    throw new Error("Сервер вернул некорректные данные профиля.");
  }

  if (value.profile === null) {
    return null;
  }

  const profile = value.profile;
  if (
    !isRecord(profile) ||
    typeof profile.id !== "number" ||
    !Number.isInteger(profile.id) ||
    typeof profile.name !== "string" ||
    typeof profile.birthDate !== "string" ||
    !Array.isArray(profile.interests)
  ) {
    throw new Error("Сервер вернул некорректные данные профиля.");
  }

  const rawInterests: unknown[] = profile.interests;
  const interests: InterestCategory[] = [];
  for (const interest of rawInterests) {
    if (!isInterestCategory(interest)) {
      throw new Error("Сервер вернул некорректные данные профиля.");
    }
    interests.push(interest);
  }
  if (new Set(interests).size !== interests.length) {
    throw new Error("Сервер вернул некорректные данные профиля.");
  }

  return {
    id: profile.id,
    name: profile.name,
    birthDate: profile.birthDate,
    interests,
  };
}

async function requestProfile(
  method: "GET" | "PUT",
  input?: ProfileInput,
): Promise<Profile | null> {
  const response = await fetch(endpoint, {
    method,
    headers: input ? { "Content-Type": "application/json" } : undefined,
    body: input ? JSON.stringify(input) : undefined,
  });

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error("Сервер вернул некорректный ответ.");
  }

  if (!response.ok) {
    const message =
      isRecord(payload) && typeof payload.error === "string"
        ? payload.error
        : "Не удалось выполнить запрос к серверу.";
    throw new Error(message);
  }

  return parseProfileResponse(payload);
}

export function getProfile(): Promise<Profile | null> {
  return requestProfile("GET");
}

export async function saveProfile(input: ProfileInput): Promise<Profile> {
  const profile = await requestProfile("PUT", input);
  if (!profile) {
    throw new Error("Сервер не сохранил профиль.");
  }

  return profile;
}
