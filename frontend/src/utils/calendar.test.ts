import { describe, expect, it } from "vitest";
import {
  getCalendarDays,
  getDateKey,
  parseDateKey,
} from "./calendar";

describe("calendar date helpers", () => {
  it("builds a Monday-first grid and includes leap day", () => {
    const days = getCalendarDays(new Date(2024, 1, 1));
    const firstOfMonth = days.findIndex(({ dateKey }) => dateKey === "2024-02-01");

    expect(days).toHaveLength(42);
    expect(days[0].date.getDay()).toBe(1);
    expect(firstOfMonth).toBe(3);
    expect(days.some(({ dateKey }) => dateKey === "2024-02-29")).toBe(true);
    expect(days.some(({ dateKey, isCurrentMonth }) =>
      dateKey === "2024-02-29" && isCurrentMonth,
    )).toBe(true);
  });

  it("handles months beginning on Sunday and year boundaries", () => {
    const november = getCalendarDays(new Date(2020, 10, 1));
    const december = getCalendarDays(new Date(2026, 11, 1));

    expect(november[0].dateKey).toBe("2020-10-26");
    expect(november[6].dateKey).toBe("2020-11-01");
    expect(december.some(({ dateKey }) => dateKey === "2027-01-03")).toBe(true);
  });

  it("validates date-only strings without allowing rollover dates", () => {
    expect(getDateKey(new Date(2024, 1, 29))).toBe("2024-02-29");
    expect(parseDateKey("2024-02-29")?.getDate()).toBe(29);
    expect(parseDateKey("2023-02-29")).toBeNull();
    expect(parseDateKey("2024-13-01")).toBeNull();
  });
});
