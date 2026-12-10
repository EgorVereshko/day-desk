import Database from "better-sqlite3";
import { describe, expect, it } from "vitest";
import { TAROT_DECK } from "../src/config/tarotDeck.js";
import { ensureEntertainmentSchema } from "../src/db/entertainmentSchema.js";
import { createEntertainmentService } from "../src/services/entertainmentService.js";

describe("tarot deck", () => {
  it("contains 22 major and 56 complete minor arcana with unique ids", () => {
    expect(TAROT_DECK).toHaveLength(78);
    expect(new Set(TAROT_DECK.map(({ id }) => id)).size).toBe(78);
    expect(new Set(TAROT_DECK.map(({ title }) => title)).size).toBe(78);
    expect(TAROT_DECK.filter(({ arcana }) => arcana === "major")).toHaveLength(22);
    expect(TAROT_DECK.filter(({ arcana }) => arcana === "minor")).toHaveLength(56);
    expect(TAROT_DECK.every((card) =>
      card.id.length > 0 &&
      card.title.length > 0 &&
      card.symbol.length > 0 &&
      card.description.length > 0 &&
      card.meaning.length > 0 &&
      card.reflection.length > 0
    )).toBe(true);
    expect(TAROT_DECK.filter(({ arcana }) => arcana === "minor").every((card) =>
      card.suit !== null && card.number >= 1 && card.number <= 14
    )).toBe(true);
  });
});

describe("entertainment service", () => {
  it("is idempotent for a request id, paginates history, and validates dice values", () => {
    const database = new Database(":memory:");
    ensureEntertainmentSchema(database);
    const diceResults = [1, 2, 3, 4, 5, 6];
    let diceIndex = 0;
    const service = createEntertainmentService(database, {
      tarotIndex: () => 0,
      diceResult: () => diceResults[diceIndex++ % diceResults.length],
    });

    try {
      const firstDraw = service.drawTarot("tarot-request-1");
      const duplicateDraw = service.drawTarot("tarot-request-1");
      expect(firstDraw.created).toBe(true);
      expect(duplicateDraw.created).toBe(false);
      expect(duplicateDraw.draw).toEqual(firstDraw.draw);
      expect(database.prepare("SELECT COUNT(*) AS count FROM tarot_history").get())
        .toEqual({ count: 1 });

      const firstRoll = service.rollDice("dice-request-0");
      const duplicateRoll = service.rollDice("dice-request-0");
      expect(firstRoll.created).toBe(true);
      expect(duplicateRoll.created).toBe(false);
      expect(duplicateRoll.roll).toEqual(firstRoll.roll);
      const rolls = [
        firstRoll,
        ...diceResults.slice(1).map((_, index) =>
          service.rollDice(`dice-request-${index + 1}`),
        ),
      ];
      expect(rolls.map(({ roll }) => roll.result)).toEqual(diceResults);
      expect(rolls.every(({ roll }) => roll.result >= 1 && roll.result <= 6)).toBe(true);

      const firstPage = service.getDiceHistory(2, 0);
      expect(firstPage.history.map(({ result }) => result)).toEqual([6, 5]);
      expect(firstPage.hasMore).toBe(true);
      expect(firstPage.nextOffset).toBe(2);
      expect(service.getDiceHistory(2, firstPage.nextOffset).history)
        .toHaveLength(2);

      service.clearTarotHistory();
      expect(service.getTarotHistory(10, 0).history).toHaveLength(0);
      expect(service.getDiceHistory(10, 0).history).toHaveLength(6);
    } finally {
      database.close();
    }
  });

  it("uses cryptographic random values that stay within the die range", () => {
    const database = new Database(":memory:");
    ensureEntertainmentSchema(database);
    const service = createEntertainmentService(database);

    try {
      const rolls = Array.from({ length: 30 }, (_, index) =>
        service.rollDice(`secure-dice-${index}`).roll.result,
      );
      expect(rolls.every((result) => Number.isInteger(result) && result >= 1 && result <= 6))
        .toBe(true);
    } finally {
      database.close();
    }
  });
});
