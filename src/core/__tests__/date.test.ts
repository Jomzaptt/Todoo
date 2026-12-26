import { describe, expect, it } from "vitest";
import {
  daysUntil,
  formatDateLocal,
  getMonthDateRange,
  getMonthKey,
  getOverdueDays,
  getWeekDateRange,
  getWeekKey,
  isOverdue,
} from "../date";

describe("date utilities", () => {
  it("computes daysUntil and overdue metrics", () => {
    expect(daysUntil(null, "2026-05-10")).toBe(9999);
    expect(daysUntil("2026-05-10", "2026-05-10")).toBe(0);
    expect(daysUntil("2026-05-13", "2026-05-10")).toBe(3);
    expect(daysUntil("2026-05-07", "2026-05-10")).toBe(-3);

    expect(isOverdue(null, "2026-05-10")).toBe(false);
    expect(isOverdue("2026-05-10", "2026-05-10")).toBe(false);
    expect(isOverdue("2026-05-09", "2026-05-10")).toBe(true);

    expect(getOverdueDays(null, "2026-05-10")).toBe(0);
    expect(getOverdueDays("2026-05-12", "2026-05-10")).toBe(0);
    expect(getOverdueDays("2026-05-06", "2026-05-10")).toBe(4);
  });

  it("computes week and month keys and ranges", () => {
    expect(getMonthKey("2026-02-15")).toBe("2026-02");
    expect(getMonthDateRange("2026-02-15")).toEqual({ start: "2026-02-01", end: "2026-02-28" });
    expect(getMonthDateRange("2024-02-15")).toEqual({ start: "2024-02-01", end: "2024-02-29" });

    expect(getWeekKey("2026-05-13")).toBe("2026-W0510");
    expect(getWeekKey("2027-01-01")).toBe("2026-W1227");
    expect(getWeekDateRange("2026-05-13")).toEqual({ start: "2026-05-10", end: "2026-05-16" });
    expect(formatDateLocal(new Date(2026, 0, 5))).toBe("2026-01-05");
  });
});
