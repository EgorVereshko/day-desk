import { randomInt } from "node:crypto";
import Database from "better-sqlite3";
import { TAROT_DECK } from "../config/tarotDeck.js";
import type {
  DiceRoll,
  HistoryPage,
  TarotCard,
  TarotDraw,
} from "../types/entertainment.js";

type SqliteDatabase = InstanceType<typeof Database>;
type TarotHistoryRow = {
  id: number;
  request_id: string;
  card_id: string;
  created_at: string;
};
type DiceHistoryRow = {
  id: number;
  request_id: string;
  result: number;
  created_at: string;
};
type EntertainmentServiceOptions = {
  tarotIndex?: (deckSize: number) => number;
  diceResult?: () => number;
};

function getTarotCard(cardId: string): TarotCard {
  const card = TAROT_DECK.find(({ id }) => id === cardId);
  if (!card) {
    throw new Error(`Unknown tarot card id in history: ${cardId}`);
  }
  return card;
}

function toTarotDraw(row: TarotHistoryRow): TarotDraw {
  return {
    id: row.id,
    requestId: row.request_id,
    createdAt: row.created_at,
    card: getTarotCard(row.card_id),
  };
}

function toDiceRoll(row: DiceHistoryRow): DiceRoll {
  return {
    id: row.id,
    requestId: row.request_id,
    createdAt: row.created_at,
    result: row.result,
  };
}

export function createEntertainmentService(
  database: SqliteDatabase,
  options: EntertainmentServiceOptions = {},
) {
  const tarotIndex = options.tarotIndex ?? ((deckSize) => randomInt(0, deckSize));
  const diceResult = options.diceResult ?? (() => randomInt(1, 7));
  const insertTarot = database.prepare(`
    INSERT INTO tarot_history (request_id, card_id)
    VALUES (?, ?)
    ON CONFLICT(request_id) DO NOTHING
  `);
  const selectTarotByRequest = database.prepare(`
    SELECT id, request_id, card_id, created_at
    FROM tarot_history
    WHERE request_id = ?
  `);
  const insertDice = database.prepare(`
    INSERT INTO dice_history (request_id, result)
    VALUES (?, ?)
    ON CONFLICT(request_id) DO NOTHING
  `);
  const selectDiceByRequest = database.prepare(`
    SELECT id, request_id, result, created_at
    FROM dice_history
    WHERE request_id = ?
  `);

  function drawTarot(requestId: string): { draw: TarotDraw; created: boolean } {
    const existing = selectTarotByRequest.get(requestId) as TarotHistoryRow | undefined;
    if (existing) {
      return { draw: toTarotDraw(existing), created: false };
    }

    const index = tarotIndex(TAROT_DECK.length);
    if (!Number.isInteger(index) || index < 0 || index >= TAROT_DECK.length) {
      throw new RangeError("Tarot random selection returned an invalid deck index.");
    }

    const card = TAROT_DECK[index];
    if (!card) {
      throw new Error("Tarot deck did not contain the selected card.");
    }

    const result = insertTarot.run(requestId, card.id);
    const row = selectTarotByRequest.get(requestId) as TarotHistoryRow | undefined;
    if (!row) {
      throw new Error("Could not read the saved tarot draw.");
    }
    return { draw: toTarotDraw(row), created: result.changes > 0 };
  }

  function rollDice(requestId: string): { roll: DiceRoll; created: boolean } {
    const existing = selectDiceByRequest.get(requestId) as DiceHistoryRow | undefined;
    if (existing) {
      return { roll: toDiceRoll(existing), created: false };
    }

    const resultValue = diceResult();
    if (!Number.isInteger(resultValue) || resultValue < 1 || resultValue > 6) {
      throw new RangeError("Dice random selection returned an invalid value.");
    }

    const result = insertDice.run(requestId, resultValue);
    const row = selectDiceByRequest.get(requestId) as DiceHistoryRow | undefined;
    if (!row) {
      throw new Error("Could not read the saved dice roll.");
    }
    return { roll: toDiceRoll(row), created: result.changes > 0 };
  }

  function getTarotHistory(limit: number, offset: number): HistoryPage<TarotDraw> {
    const rows = database.prepare(`
      SELECT id, request_id, card_id, created_at
      FROM tarot_history
      ORDER BY id DESC
      LIMIT ? OFFSET ?
    `).all(limit + 1, offset) as TarotHistoryRow[];
    const hasMore = rows.length > limit;
    const history = rows.slice(0, limit).map(toTarotDraw);
    return { history, hasMore, nextOffset: offset + history.length };
  }

  function getDiceHistory(limit: number, offset: number): HistoryPage<DiceRoll> {
    const rows = database.prepare(`
      SELECT id, request_id, result, created_at
      FROM dice_history
      ORDER BY id DESC
      LIMIT ? OFFSET ?
    `).all(limit + 1, offset) as DiceHistoryRow[];
    const hasMore = rows.length > limit;
    const history = rows.slice(0, limit).map(toDiceRoll);
    return { history, hasMore, nextOffset: offset + history.length };
  }

  function clearTarotHistory(): void {
    database.prepare("DELETE FROM tarot_history").run();
  }

  function clearDiceHistory(): void {
    database.prepare("DELETE FROM dice_history").run();
  }

  return {
    drawTarot,
    rollDice,
    getTarotHistory,
    getDiceHistory,
    clearTarotHistory,
    clearDiceHistory,
  };
}

export type EntertainmentService = ReturnType<typeof createEntertainmentService>;
