import { describe, expect, it } from "vitest";
import { getQuadrant, getUrgency, sortBySuggestion } from "../priorities";
import type { Task } from "../types";

const makeTask = (overrides: Partial<Task> = {}): Task => ({
  id: 1,
  categoryId: 1,
  title: "测试任务",
  note: "",
  deadline: null,
  importanceLevel: "secondary",
  progress: 0,
  isStriked: false,
  isArchived: false,
  strikedDate: null,
  createdAt: "2026-05-01T00:00:00.000Z",
  updatedAt: "2026-05-01T00:00:00.000Z",
  lastActiveDate: "2026-05-10",
  ...overrides,
});

describe("priorities", () => {
  const today = "2026-05-10";

  it("classifies urgency by days until deadline", () => {
    expect(getUrgency(makeTask({ deadline: "2026-05-09" }), today)).toBe("urgent");
    expect(getUrgency(makeTask({ deadline: "2026-05-11" }), today)).toBe("urgent");
    expect(getUrgency(makeTask({ deadline: "2026-05-13" }), today)).toBe("soon");
    expect(getUrgency(makeTask({ deadline: "2026-05-17" }), today)).toBe("normal");
    expect(getUrgency(makeTask({ deadline: "2026-05-20" }), today)).toBe("relaxed");
    expect(getUrgency(makeTask({ deadline: null }), today)).toBe("relaxed");
  });

  it("maps importance and deadline into Eisenhower quadrants", () => {
    expect(getQuadrant(makeTask({ importanceLevel: "important", deadline: "2026-05-12" }), today)).toBe("Q1");
    expect(getQuadrant(makeTask({ importanceLevel: "secondary", deadline: "2026-05-13" }), today)).toBe("Q1");
    expect(getQuadrant(makeTask({ importanceLevel: "important", deadline: "2026-05-20" }), today)).toBe("Q2");
    expect(getQuadrant(makeTask({ importanceLevel: "minor", deadline: "2026-05-11" }), today)).toBe("Q3");
    expect(getQuadrant(makeTask({ importanceLevel: "optional", deadline: null }), today)).toBe("Q4");
  });

  it("sorts suggestions by quadrant, deadline, then lower progress", () => {
    const tasks = [
      makeTask({ id: 1, importanceLevel: "optional", deadline: null, progress: 10 }),
      makeTask({ id: 2, importanceLevel: "important", deadline: "2026-05-12", progress: 80 }),
      makeTask({ id: 3, importanceLevel: "important", deadline: "2026-05-12", progress: 20 }),
      makeTask({ id: 4, importanceLevel: "important", deadline: "2026-05-11", progress: 90 }),
      makeTask({ id: 5, importanceLevel: "minor", deadline: "2026-05-10", progress: 0 }),
      makeTask({ id: 6, importanceLevel: "secondary", deadline: "2026-05-20", progress: 0 }),
    ];

    expect(sortBySuggestion(tasks, today).map((t) => t.id)).toEqual([4, 3, 2, 6, 5, 1]);
  });
});
