import { describe, expect, it, vi } from "vitest";
import type { SqlDriver, SqlStatement, SqlValue } from "../driver";
import { createSqlRepository } from "../sqlRepository";

function createInMemoryTaskDriver() {
  const taskRow: Record<string, unknown> = {
    id: 1,
    categoryId: 1,
    title: "初始标题",
    note: "初始备注",
    deadline: null,
    importanceLevel: "secondary",
    progress: 0,
    isStriked: 0,
    isArchived: 0,
    strikedDate: null,
    createdAt: "2026-05-01T00:00:00.000Z",
    updatedAt: "2026-05-01T00:00:00.000Z",
    lastActiveDate: "2026-05-10",
  };
  let inFlightWrites = 0;
  let maxConcurrentWrites = 0;
  const batches: SqlStatement[][] = [];

  const driver: SqlDriver = {
    init: vi.fn(async () => {}),
    exec: vi.fn(async () => {}),
    run: vi.fn(async (sql: string, params: SqlValue[] = []) => {
      inFlightWrites++;
      maxConcurrentWrites = Math.max(maxConcurrentWrites, inFlightWrites);
      await new Promise((r) => setTimeout(r, 15));
      if (sql.startsWith("UPDATE tasks")) {
        taskRow.title = params[0];
        taskRow.note = params[1];
        taskRow.deadline = params[2];
        taskRow.importanceLevel = params[3];
        taskRow.progress = params[4];
        taskRow.isStriked = params[5];
        taskRow.strikedDate = params[6];
      }
      inFlightWrites--;
    }),
    batch: vi.fn(async (stmts: SqlStatement[]) => {
      inFlightWrites++;
      maxConcurrentWrites = Math.max(maxConcurrentWrites, inFlightWrites);
      await new Promise((r) => setTimeout(r, 10));
      batches.push(stmts);
      inFlightWrites--;
    }),
    query: async <T>(sql: string) => {
      if (sql.includes("FROM tasks WHERE id = ?")) {
        return [{ ...taskRow }] as T[];
      }
      return [] as T[];
    },
  };

  return {
    driver,
    taskRow,
    batches,
    getMaxConcurrentWrites: () => maxConcurrentWrites,
  };
}

describe("sqlRepository write serialization and batching", () => {
  it("serializes concurrent updateTask calls without lost updates", async () => {
    const { driver, taskRow, getMaxConcurrentWrites } = createInMemoryTaskDriver();
    const repo = createSqlRepository(driver);

    await Promise.all([
      repo.updateTask(1, { title: "新标题" }),
      repo.updateTask(1, { note: "新备注" }),
      repo.updateTask(1, { importanceLevel: "important", progress: 80 }),
    ]);

    expect(getMaxConcurrentWrites()).toBe(1);
    expect(taskRow.title).toBe("新标题");
    expect(taskRow.note).toBe("新备注");
    expect(taskRow.importanceLevel).toBe("important");
    expect(taskRow.progress).toBe(80);
  });

  it("recovers write queue after a rejected write", async () => {
    const { driver, taskRow } = createInMemoryTaskDriver();
    vi.mocked(driver.run).mockRejectedValueOnce(new Error("transient io error"));
    const repo = createSqlRepository(driver);

    await expect(repo.updateTask(1, { title: "失败标题" })).rejects.toThrow("transient io error");
    await repo.updateTask(1, { title: "恢复后的标题" });
    expect(taskRow.title).toBe("恢复后的标题");
  });

  it("issues atomic batch statements for deleteCategory and runDailyRollover", async () => {
    const { driver, batches } = createInMemoryTaskDriver();
    const repo = createSqlRepository(driver);

    await repo.deleteCategory(7);
    await repo.runDailyRollover("2026-05-10");

    expect(batches).toHaveLength(2);
    expect(batches[0]).toHaveLength(3);
    expect(batches[0][0][0]).toContain("DELETE FROM task_daily_state");
    expect(batches[0][2][0]).toContain("DELETE FROM categories");
    expect(batches[1]).toHaveLength(4);
    expect(batches[1][3][0]).toContain("INSERT OR REPLACE INTO task_daily_state");
  });
});
