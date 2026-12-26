import {
  type Category,
  formatDateLocal,
  getMonthDateRange,
  getMonthKey,
  getWeekDateRange,
  getWeekKey,
  type ImportanceLevel,
  type PeriodType,
  type TaskWithCategory,
  type TodoRepository,
  todayKey,
} from "../core";
import type { SqlDriver, SqlValue } from "./driver";

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  sortOrder INTEGER NOT NULL DEFAULT 0,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  categoryId INTEGER NOT NULL,
  title TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  deadline TEXT,
  importanceLevel TEXT NOT NULL DEFAULT 'secondary',
  progress INTEGER NOT NULL DEFAULT 0,
  isStriked INTEGER NOT NULL DEFAULT 0,
  isArchived INTEGER NOT NULL DEFAULT 0,
  strikedDate TEXT,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL,
  lastActiveDate TEXT NOT NULL,
  FOREIGN KEY (categoryId) REFERENCES categories(id)
);
CREATE TABLE IF NOT EXISTS task_daily_state (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  taskId INTEGER NOT NULL,
  date TEXT NOT NULL,
  progressSnapshot INTEGER NOT NULL,
  isCompletedToday INTEGER NOT NULL DEFAULT 0,
  isVisibleToday INTEGER NOT NULL DEFAULT 1,
  UNIQUE(taskId, date)
);
CREATE TABLE IF NOT EXISTS settlement_snapshots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  periodType TEXT NOT NULL,
  periodKey TEXT NOT NULL,
  total INTEGER NOT NULL,
  completed INTEGER NOT NULL,
  completionRate REAL NOT NULL,
  createdAt TEXT NOT NULL,
  UNIQUE(periodType, periodKey)
);
CREATE TABLE IF NOT EXISTS app_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
`;

const SYNC_DAILY_STATE_SQL = `
INSERT OR REPLACE INTO task_daily_state(taskId, date, progressSnapshot, isCompletedToday, isVisibleToday)
SELECT id, ?, progress,
  CASE WHEN isStriked = 1 AND strikedDate = ? THEN 1 ELSE 0 END,
  CASE
    WHEN isArchived = 1 THEN 0
    WHEN isStriked = 1 AND strikedDate IS NOT NULL AND strikedDate <> ? THEN 0
    ELSE 1
  END
FROM tasks
`;

const mapCategory = (row: Record<string, unknown>): Category => ({
  id: Number(row.id),
  name: String(row.name),
  sortOrder: Number(row.sortOrder),
  createdAt: String(row.createdAt),
  updatedAt: String(row.updatedAt),
});

const mapTaskWithCategory = (row: Record<string, unknown>): TaskWithCategory => ({
  id: Number(row.id),
  categoryId: Number(row.categoryId),
  title: String(row.title),
  note: String(row.note ?? ""),
  deadline: row.deadline != null ? String(row.deadline) : null,
  importanceLevel: String(row.importanceLevel) as ImportanceLevel,
  progress: Number(row.progress),
  isStriked: Boolean(Number(row.isStriked)),
  isArchived: Boolean(Number(row.isArchived)),
  strikedDate: row.strikedDate != null ? String(row.strikedDate) : null,
  createdAt: String(row.createdAt),
  updatedAt: String(row.updatedAt),
  lastActiveDate: String(row.lastActiveDate),
  categoryName: String(row.categoryName ?? "未分类"),
});

const stateRetentionCutoff = (date: string): string => {
  const weekStart = getWeekDateRange(date).start;
  const monthStart = getMonthDateRange(date).start;
  return weekStart < monthStart ? weekStart : monthStart;
};

const rolloverCutoff = (date: string): string => {
  const d = new Date(`${date}T00:00:00`);
  d.setDate(d.getDate() - 7);
  return formatDateLocal(d);
};

export const createSqlRepository = (driver: SqlDriver): TodoRepository => {
  let writeChain: Promise<unknown> = Promise.resolve();
  const enqueueWrite = <T>(fn: () => Promise<T>): Promise<T> => {
    const next = writeChain.then(fn, fn);
    writeChain = next.catch(() => {});
    return next;
  };

  const queryOne = async <T>(sql: string, params?: SqlValue[]): Promise<T | undefined> =>
    (await driver.query<T>(sql, params))[0];

  const upsertSnapshot = async (periodType: PeriodType, periodKey: string, date: string): Promise<void> => {
    const range =
      periodType === "week"
        ? getWeekDateRange(date)
        : periodType === "month"
          ? getMonthDateRange(date)
          : null;
    const whereClause = range ? "date BETWEEN ? AND ?" : "date = ?";
    const params: SqlValue[] = range ? [range.start, range.end] : [date];
    const aggregateSql =
      periodType === "day"
        ? `SELECT
             COALESCE(SUM(CASE WHEN isVisibleToday = 1 THEN 1 ELSE 0 END), 0) as total,
             COALESCE(SUM(CASE WHEN isVisibleToday = 1 THEN isCompletedToday ELSE 0 END), 0) as completed
           FROM task_daily_state WHERE ${whereClause}`
        : `SELECT
             COUNT(DISTINCT CASE WHEN isVisibleToday = 1 THEN taskId END) as total,
             COUNT(DISTINCT CASE WHEN isCompletedToday = 1 AND isVisibleToday = 1 THEN taskId END) as completed
           FROM task_daily_state WHERE ${whereClause}`;

    const row = await queryOne<{ total: number; completed: number }>(aggregateSql, params);
    const total = Number(row?.total ?? 0);
    const completed = Number(row?.completed ?? 0);
    const completionRate = total === 0 ? 0 : Number(((completed / total) * 100).toFixed(1));

    await driver.run(
      `INSERT OR REPLACE INTO settlement_snapshots(periodType, periodKey, total, completed, completionRate, createdAt)
       VALUES(?, ?, ?, ?, ?, ?)`,
      [periodType, periodKey, total, completed, completionRate, new Date().toISOString()]
    );
  };

  return {
    initDatabase: async () => {
      await driver.init();
      await driver.exec(SCHEMA_SQL);
    },

    getMeta: async (key) => {
      const row = await queryOne<{ value: string }>("SELECT value FROM app_meta WHERE key = ?", [key]);
      return row?.value ?? null;
    },

    setMeta: (key, value) =>
      enqueueWrite(() =>
        driver.run("INSERT OR REPLACE INTO app_meta(key, value) VALUES(?, ?)", [key, value])
      ),

    getCategories: async () =>
      (await driver.query("SELECT * FROM categories ORDER BY sortOrder, id")).map(mapCategory),

    createCategory: (name) =>
      enqueueWrite(async () => {
        const now = new Date().toISOString();
        const row = await queryOne<{ nextOrder: number }>(
          "SELECT COALESCE(MAX(sortOrder), 0) + 1 as nextOrder FROM categories"
        );
        await driver.run("INSERT INTO categories(name, sortOrder, createdAt, updatedAt) VALUES(?, ?, ?, ?)", [
          name,
          Number(row?.nextOrder ?? 1),
          now,
          now,
        ]);
      }),

    updateCategory: (categoryId, name) =>
      enqueueWrite(() =>
        driver.run("UPDATE categories SET name = ?, updatedAt = ? WHERE id = ?", [
          name,
          new Date().toISOString(),
          categoryId,
        ])
      ),

    deleteCategory: (categoryId) =>
      enqueueWrite(() =>
        driver.batch([
          [
            "DELETE FROM task_daily_state WHERE taskId IN (SELECT id FROM tasks WHERE categoryId = ?)",
            [categoryId],
          ],
          ["DELETE FROM tasks WHERE categoryId = ?", [categoryId]],
          ["DELETE FROM categories WHERE id = ?", [categoryId]],
        ])
      ),

    moveCategory: (categoryId, direction) =>
      enqueueWrite(async () => {
        const categories = (await driver.query("SELECT * FROM categories ORDER BY sortOrder, id")).map(
          mapCategory
        );
        const idx = categories.findIndex((c) => c.id === categoryId);
        const targetIdx = direction === "up" ? idx - 1 : idx + 1;
        if (idx === -1 || targetIdx < 0 || targetIdx >= categories.length) return;
        const current = categories[idx];
        const target = categories[targetIdx];
        const now = new Date().toISOString();
        await driver.batch([
          [
            "UPDATE categories SET sortOrder = ?, updatedAt = ? WHERE id = ?",
            [target.sortOrder, now, current.id],
          ],
          [
            "UPDATE categories SET sortOrder = ?, updatedAt = ? WHERE id = ?",
            [current.sortOrder, now, target.id],
          ],
        ]);
      }),

    createTask: (params) =>
      enqueueWrite(() => {
        const now = new Date().toISOString();
        return driver.run(
          `INSERT INTO tasks(categoryId, title, note, deadline, importanceLevel, progress, isStriked, isArchived, createdAt, updatedAt, lastActiveDate)
           VALUES(?, ?, ?, ?, ?, 0, 0, 0, ?, ?, ?)`,
          [
            params.categoryId,
            params.title,
            params.note ?? "",
            params.deadline ?? null,
            params.importanceLevel ?? "secondary",
            now,
            now,
            todayKey(),
          ]
        );
      }),

    updateTask: (taskId, patch) =>
      enqueueWrite(async () => {
        const existing = await queryOne<Record<string, unknown>>("SELECT * FROM tasks WHERE id = ?", [
          taskId,
        ]);
        if (!existing) return;
        const nextProgress =
          patch.progress !== undefined
            ? Math.max(0, Math.min(100, Math.round(patch.progress)))
            : Number(existing.progress);
        const wasStriked = Boolean(Number(existing.isStriked));
        const shouldUnstrike = patch.progress !== undefined && nextProgress < 100 && wasStriked;
        const deadline =
          patch.deadline !== undefined
            ? patch.deadline
            : existing.deadline != null
              ? String(existing.deadline)
              : null;
        const strikedDate = shouldUnstrike
          ? null
          : existing.strikedDate != null
            ? String(existing.strikedDate)
            : null;

        await driver.run(
          `UPDATE tasks
           SET title = ?, note = ?, deadline = ?, importanceLevel = ?, progress = ?, isStriked = ?, strikedDate = ?, updatedAt = ?, lastActiveDate = ?
           WHERE id = ?`,
          [
            patch.title ?? String(existing.title),
            patch.note ?? String(existing.note ?? ""),
            deadline,
            patch.importanceLevel ?? String(existing.importanceLevel),
            nextProgress,
            shouldUnstrike ? 0 : wasStriked ? 1 : 0,
            strikedDate,
            new Date().toISOString(),
            todayKey(),
            taskId,
          ]
        );
      }),

    strikeTask: (taskId, date) =>
      enqueueWrite(() =>
        driver.run(
          "UPDATE tasks SET isStriked = 1, isArchived = 0, progress = 100, strikedDate = ?, updatedAt = ? WHERE id = ?",
          [date, new Date().toISOString(), taskId]
        )
      ),

    unstrikeTask: (taskId) =>
      enqueueWrite(() =>
        driver.run("UPDATE tasks SET isStriked = 0, strikedDate = NULL, updatedAt = ? WHERE id = ?", [
          new Date().toISOString(),
          taskId,
        ])
      ),

    unarchiveTask: (taskId) =>
      enqueueWrite(() =>
        driver.run(
          "UPDATE tasks SET isArchived = 0, isStriked = 0, strikedDate = NULL, updatedAt = ?, lastActiveDate = ? WHERE id = ?",
          [new Date().toISOString(), todayKey(), taskId]
        )
      ),

    deleteTask: (taskId) =>
      enqueueWrite(() =>
        driver.batch([
          ["DELETE FROM task_daily_state WHERE taskId = ?", [taskId]],
          ["DELETE FROM tasks WHERE id = ?", [taskId]],
        ])
      ),

    getActiveTasks: async () =>
      (
        await driver.query(
          `SELECT t.*, c.name as categoryName
           FROM tasks t JOIN categories c ON c.id = t.categoryId
           WHERE t.isArchived = 0
           ORDER BY t.categoryId, t.id DESC`
        )
      ).map(mapTaskWithCategory),

    getTodayVisibleTasks: async (date) =>
      (
        await driver.query(
          `SELECT t.*, c.name as categoryName
           FROM tasks t JOIN categories c ON c.id = t.categoryId
           WHERE t.isArchived = 0
             AND NOT (t.isStriked = 1 AND t.strikedDate <> ?)
           ORDER BY t.id DESC`,
          [date]
        )
      ).map(mapTaskWithCategory),

    getArchivedTasks: async () =>
      (
        await driver.query(
          `SELECT t.*, c.name as categoryName
           FROM tasks t JOIN categories c ON c.id = t.categoryId
           WHERE t.isArchived = 1
           ORDER BY t.strikedDate DESC, t.id DESC`
        )
      ).map(mapTaskWithCategory),

    runDailyRollover: (currentDate) =>
      enqueueWrite(() =>
        driver.batch([
          [
            "UPDATE tasks SET isArchived = 1 WHERE isStriked = 1 AND strikedDate IS NOT NULL AND strikedDate <> ?",
            [currentDate],
          ],
          ["DELETE FROM tasks WHERE isArchived = 1 AND strikedDate < ?", [rolloverCutoff(currentDate)]],
          ["DELETE FROM task_daily_state WHERE date < ?", [stateRetentionCutoff(currentDate)]],
          [SYNC_DAILY_STATE_SQL, [currentDate, currentDate, currentDate]],
        ])
      ),

    updateSettlementSnapshots: (date) =>
      enqueueWrite(async () => {
        await driver.run(SYNC_DAILY_STATE_SQL, [date, date, date]);
        await upsertSnapshot("day", date, date);
        await upsertSnapshot("week", getWeekKey(date), date);
        await upsertSnapshot("month", getMonthKey(date), date);
      }),

    getSettlement: async (periodType, periodKey) => {
      const row = await queryOne<Record<string, unknown>>(
        "SELECT total, completed, completionRate FROM settlement_snapshots WHERE periodType = ? AND periodKey = ?",
        [periodType, periodKey]
      );
      return row
        ? {
            total: Number(row.total),
            completed: Number(row.completed),
            completionRate: Number(row.completionRate),
          }
        : { total: 0, completed: 0, completionRate: 0 };
    },

    getSettlementHistory: async (periodType, limit = 30) =>
      (
        await driver.query<Record<string, unknown>>(
          "SELECT periodType, periodKey, total, completed, completionRate, createdAt FROM settlement_snapshots WHERE periodType = ? ORDER BY periodKey DESC LIMIT ?",
          [periodType, limit]
        )
      ).map((row) => ({
        periodType: String(row.periodType) as PeriodType,
        periodKey: String(row.periodKey),
        total: Number(row.total),
        completed: Number(row.completed),
        completionRate: Number(row.completionRate),
        createdAt: String(row.createdAt),
      })),
  };
};
