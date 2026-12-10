import Database from "better-sqlite3";
import { parseStoredInterests } from "../utils/profileValidation.js";
import type {
  NewsCategory,
  NewsFeedback,
  NewsFeedbackSignal,
  NewsPreferences,
} from "../types/news.js";
import type { InterestCategory } from "../types/profile.js";

type SqliteDatabase = InstanceType<typeof Database>;
type StoredFeedback = {
  id: number;
  news_id: string;
  feedback: Exclude<NewsFeedback, "neutral">;
  category: NewsCategory;
  topics_json: string;
  created_at: string;
  updated_at: string;
};

const interestSet = new Set<string>([
  "Технологии",
  "Наука",
  "Спорт",
  "Бизнес",
  "Культура",
  "Игры",
  "Здоровье",
  "Образование",
  "Политика",
  "Кино",
  "Музыка",
  "Путешествия",
]);

function isInterestCategory(value: unknown): value is InterestCategory {
  return typeof value === "string" && interestSet.has(value);
}

function parseTopics(value: string): InterestCategory[] {
  const parsed: unknown = JSON.parse(value);
  if (!Array.isArray(parsed)) {
    throw new Error("Stored news feedback topics are invalid.");
  }
  const topics: InterestCategory[] = [];
  for (const topic of parsed) {
    if (!isInterestCategory(topic)) {
      throw new Error("Stored news feedback topics are invalid.");
    }
    if (!topics.includes(topic)) {
      topics.push(topic);
    }
  }
  return topics;
}

function toSignal(row: StoredFeedback): NewsFeedbackSignal {
  return {
    newsId: row.news_id,
    feedback: row.feedback,
    category: row.category,
    topics: parseTopics(row.topics_json),
  };
}

export function createNewsFeedbackService(database: SqliteDatabase) {
  const selectProfile = database.prepare("SELECT interests FROM profile WHERE id = 1");
  const selectFeedback = database.prepare(`
    SELECT id, news_id, feedback, category, topics_json, created_at, updated_at
    FROM news_feedback
    ORDER BY updated_at DESC, id DESC
  `);
  const deleteFeedback = database.prepare("DELETE FROM news_feedback WHERE news_id = ?");
  const upsertFeedback = database.prepare(`
    INSERT INTO news_feedback (news_id, feedback, category, topics_json)
    VALUES (@newsId, @feedback, @category, @topics)
    ON CONFLICT(news_id) DO UPDATE SET
      feedback = excluded.feedback,
      category = excluded.category,
      topics_json = excluded.topics_json,
      updated_at = CURRENT_TIMESTAMP
  `);

  function getState() {
    const profile = selectProfile.get() as { interests: string } | undefined;
    const rows = selectFeedback.all() as StoredFeedback[];
    const interests = profile ? parseStoredInterests(profile.interests) : [];
    const feedback: NewsFeedbackSignal[] = rows.map(toSignal);
    const feedbackByNewsId = new Map<string, NewsFeedback>();
    for (const row of rows) {
      feedbackByNewsId.set(row.news_id, row.feedback);
    }

    const preferences: NewsPreferences = {
      interests,
      positiveFeedbackCount: rows.filter(({ feedback: value }) => value === "interested").length,
      negativeFeedbackCount: rows.filter(({ feedback: value }) => value === "not_interested").length,
    };

    return { interests, feedback, feedbackByNewsId, preferences, rows };
  }

  function setFeedback(input: {
    newsId: string;
    feedback: NewsFeedback;
    category: NewsCategory;
    topics: readonly InterestCategory[];
  }): { feedback: NewsFeedback; preferences: NewsPreferences } {
    const current = database
      .prepare("SELECT feedback FROM news_feedback WHERE news_id = ?")
      .get(input.newsId) as { feedback: NewsFeedback } | undefined;

    let nextFeedback = input.feedback;
    if (input.feedback === "neutral" || current?.feedback === input.feedback) {
      deleteFeedback.run(input.newsId);
      nextFeedback = "neutral";
    } else {
      upsertFeedback.run({
        newsId: input.newsId,
        feedback: input.feedback,
        category: input.category,
        topics: JSON.stringify(input.topics),
      });
    }

    return { feedback: nextFeedback, preferences: getState().preferences };
  }

  function reset(): NewsPreferences {
    database.prepare("DELETE FROM news_feedback").run();
    return getState().preferences;
  }

  return {
    getState,
    setFeedback,
    reset,
    list: () => getState().rows.map((row) => ({
      newsId: row.news_id,
      feedback: row.feedback,
      category: row.category,
      topics: parseTopics(row.topics_json),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    })),
  };
}
