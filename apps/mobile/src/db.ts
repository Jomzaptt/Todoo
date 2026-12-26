import { Platform } from "react-native";
import * as SQLite from "expo-sqlite";
import { Category, ImportanceLevel, SettlementData, SettlementSnapshot, Task, TaskWithCategory } from "./types";
import { formatDateLocal, getMonthKey, getWeekKey, todayKey } from "./utils/date";

const isWeb = Platform.OS === "web";
const db = isWeb ? null : SQLite.openDatabaseSync("todoo.db");
const webStorageKey = "todoo-web-db";

type TaskDailyStateRow = {
  taskId: number;
  date: string;
  progressSnapshot: number;
  isCompletedToday: number;
  isVisibleToday: number;
};

type SettlementSnapshotRow = SettlementData & {
  periodType: "day" | "week" | "month";
  periodKey: string;
  createdAt: string;
};

type WebDBState = {
  appMeta: Record<string, string>;
  categories: Category[];
  tasks: Task[];
  taskDailyState: TaskDailyStateRow[];
  settlementSnapshots: SettlementSnapshotRow[];
  nextCategoryId: number;
  nextTaskId: number;
};

const defaultWebState = (): WebDBState => ({
  appMeta: {},
  categories: [],
  tasks: [],
  taskDailyState: [],
  settlementSnapshots: [],
  nextCategoryId: 1,
  nextTaskId: 1,
});

const loadWebState = (): WebDBState => {
  if (!isWeb || typeof localStorage === "undefined") {
    return defaultWebState();
  }
  const raw = localStorage.getItem(webStorageKey);
  if (!raw) {
    return defaultWebState();
  }
  try {
    return { ...defaultWebState(), ...JSON.parse(raw) };
  } catch {
    return defaultWebState();
  }
};

const saveWebState = (state: WebDBState): void => {
  if (!isWeb || typeof localStorage === "undefined") {
    return;
  }
  localStorage.setItem(webStorageKey, JSON.stringify(state));
};

const mapTask = (row: Record<string, unknown>): Task => ({
  id: Number(row.id),
  categoryId: Number(row.categoryId),
  title: String(row.title),
  note: String(row.note ?? ""),
  deadline: row.deadline ? String(row.deadline) : null,
  importanceLevel: String(row.importanceLevel) as ImportanceLevel,
  progress: Number(row.progress),
  isStriked: Boolean(row.isStriked),
  isArchived: Boolean(row.isArchived),
  strikedDate: row.strikedDate ? String(row.strikedDate) : null,
  createdAt: String(row.createdAt),
  updatedAt: String(row.updatedAt),
  lastActiveDate: String(row.lastActiveDate),
});

const getWeekDateRange = (date: string): { start: string; end: string } => {
  const base = new Date(`${date}T00:00:00`);
  const start = new Date(base);
  start.setDate(base.getDate() - base.getDay());
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  return { start: formatDateLocal(start), end: formatDateLocal(end) };
};

const getMonthDateRange = (date: string): { start: string; end: string } => {
  const [year, month] = date.split("-").map(Number);
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0);
  return { start: formatDateLocal(start), end: formatDateLocal(end) };
};

const attachCategoryName = (tasks: Task[], categories: Category[]): TaskWithCategory[] => {
  const categoryMap = new Map(categories.map((category) => [category.id, category.name]));
  return tasks.map((task) => ({
    ...task,
    categoryName: categoryMap.get(task.categoryId) ?? "未分类",
  }));
};

const syncTaskDailyStateWeb = (state: WebDBState, date: string): WebDBState => {
  const nextRows = state.tasks.map((task) => ({
    taskId: task.id,
    date,
    progressSnapshot: task.progress,
    isCompletedToday: task.isStriked && task.strikedDate === date ? 1 : 0,
    isVisibleToday: task.isArchived || (task.isStriked && task.strikedDate && task.strikedDate !== date) ? 0 : 1,
  }));
  const retainedRows = state.taskDailyState.filter((row) => row.date !== date);
  return { ...state, taskDailyState: [...retainedRows, ...nextRows] };
};

const upsertSnapshotWeb = (state: WebDBState, periodType: "day" | "week" | "month", periodKey: string, date: string): WebDBState => {
  let rows = state.taskDailyState.filter((row) => row.date === date);
  if (periodType === "week") {
    const range = getWeekDateRange(date);
    rows = state.taskDailyState.filter((row) => row.date >= range.start && row.date <= range.end);
  }
  if (periodType === "month") {
    const range = getMonthDateRange(date);
    rows = state.taskDailyState.filter((row) => row.date >= range.start && row.date <= range.end);
  }

  let total: number;
  let completed: number;
  if (periodType === "day") {
    total = rows.reduce((sum, row) => sum + (row.isVisibleToday ? 1 : 0), 0);
    completed = rows.reduce((sum, row) => sum + (row.isVisibleToday ? row.isCompletedToday : 0), 0);
  } else {
    // Week/Month: count unique tasks, not daily accumulations
    const visibleTaskIds = new Set(rows.filter((r) => r.isVisibleToday).map((r) => r.taskId));
    const completedTaskIds = new Set(rows.filter((r) => r.isVisibleToday && r.isCompletedToday === 1).map((r) => r.taskId));
    total = visibleTaskIds.size;
    completed = completedTaskIds.size;
  }
  const completionRate = total === 0 ? 0 : Number(((completed / total) * 100).toFixed(1));
  const snapshot: SettlementSnapshotRow = {
    periodType,
    periodKey,
    total,
    completed,
    completionRate,
    createdAt: new Date().toISOString(),
  };

  return {
    ...state,
    settlementSnapshots: [
      ...state.settlementSnapshots.filter((item) => !(item.periodType === periodType && item.periodKey === periodKey)),
      snapshot,
    ],
  };
};

export const initDatabase = async (): Promise<void> => {
  if (isWeb) {
    saveWebState(loadWebState());
    return;
  }

  await db!.execAsync(`
    PRAGMA journal_mode = WAL;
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
  `);
};

export const getMeta = async (key: string): Promise<string | null> => {
  if (isWeb) {
    return loadWebState().appMeta[key] ?? null;
  }
  const row = await db!.getFirstAsync<{ value: string }>("SELECT value FROM app_meta WHERE key = ?;", [key]);
  return row?.value ?? null;
};

export const setMeta = async (key: string, value: string): Promise<void> => {
  if (isWeb) {
    const state = loadWebState();
    state.appMeta[key] = value;
    saveWebState(state);
    return;
  }
  await db!.runAsync("INSERT OR REPLACE INTO app_meta(key, value) VALUES(?, ?);", [key, value]);
};

export const createCategory = async (name: string): Promise<void> => {
  if (isWeb) {
    const state = loadWebState();
    const now = new Date().toISOString();
    const sortOrder = state.categories.length === 0 ? 1 : Math.max(...state.categories.map((category) => category.sortOrder)) + 1;
    state.categories.push({
      id: state.nextCategoryId++,
      name,
      sortOrder,
      createdAt: now,
      updatedAt: now,
    });
    saveWebState(state);
    return;
  }

  const now = new Date().toISOString();
  const sortOrder = await db!.getFirstAsync<{ maxOrder: number }>(
    "SELECT COALESCE(MAX(sortOrder), 0) + 1 as maxOrder FROM categories;"
  );
  await db!.runAsync(
    "INSERT INTO categories(name, sortOrder, createdAt, updatedAt) VALUES(?, ?, ?, ?);",
    [name, sortOrder?.maxOrder ?? 1, now, now]
  );
};

export const updateCategory = async (categoryId: number, name: string): Promise<void> => {
  if (isWeb) {
    const state = loadWebState();
    state.categories = state.categories.map((category) =>
      category.id === categoryId ? { ...category, name, updatedAt: new Date().toISOString() } : category
    );
    saveWebState(state);
    return;
  }
  await db!.runAsync("UPDATE categories SET name = ?, updatedAt = ? WHERE id = ?;", [name, new Date().toISOString(), categoryId]);
};

export const deleteCategory = async (categoryId: number): Promise<void> => {
  if (isWeb) {
    const state = loadWebState();
    const taskIds = new Set(state.tasks.filter((task) => task.categoryId === categoryId).map((task) => task.id));
    state.categories = state.categories.filter((category) => category.id !== categoryId);
    state.tasks = state.tasks.filter((task) => task.categoryId !== categoryId);
    state.taskDailyState = state.taskDailyState.filter((row) => !taskIds.has(row.taskId));
    saveWebState(state);
    return;
  }
  await db!.runAsync("DELETE FROM tasks WHERE categoryId = ?;", [categoryId]);
  await db!.runAsync("DELETE FROM categories WHERE id = ?;", [categoryId]);
};

export const moveCategory = async (categoryId: number, direction: "up" | "down"): Promise<void> => {
  const categories = await getCategories();
  const currentIndex = categories.findIndex((category) => category.id === categoryId);
  if (currentIndex === -1) {
    return;
  }

  const targetIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
  if (targetIndex < 0 || targetIndex >= categories.length) {
    return;
  }

  const current = categories[currentIndex];
  const target = categories[targetIndex];

  if (isWeb) {
    const state = loadWebState();
    state.categories = state.categories.map((category) => {
      if (category.id === current.id) {
        return { ...category, sortOrder: target.sortOrder, updatedAt: new Date().toISOString() };
      }
      if (category.id === target.id) {
        return { ...category, sortOrder: current.sortOrder, updatedAt: new Date().toISOString() };
      }
      return category;
    });
    saveWebState(state);
    return;
  }

  const now = new Date().toISOString();
  await db!.runAsync("UPDATE categories SET sortOrder = ?, updatedAt = ? WHERE id = ?;", [target.sortOrder, now, current.id]);
  await db!.runAsync("UPDATE categories SET sortOrder = ?, updatedAt = ? WHERE id = ?;", [current.sortOrder, now, target.id]);
};

export const getCategories = async (): Promise<Category[]> => {
  if (isWeb) {
    return [...loadWebState().categories].sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);
  }
  const rows = await db!.getAllAsync<Record<string, unknown>>("SELECT * FROM categories ORDER BY sortOrder, id;");
  return rows.map((row) => ({
    id: Number(row.id),
    name: String(row.name),
    sortOrder: Number(row.sortOrder),
    createdAt: String(row.createdAt),
    updatedAt: String(row.updatedAt),
  }));
};

export const createTask = async (params: {
  categoryId: number;
  title: string;
  note?: string;
  deadline?: string | null;
  importanceLevel?: ImportanceLevel;
}): Promise<void> => {
  if (isWeb) {
    const state = loadWebState();
    const now = new Date().toISOString();
    state.tasks.push({
      id: state.nextTaskId++,
      categoryId: params.categoryId,
      title: params.title,
      note: params.note ?? "",
      deadline: params.deadline ?? null,
      importanceLevel: params.importanceLevel ?? "secondary",
      progress: 0,
      isStriked: false,
      isArchived: false,
      strikedDate: null,
      createdAt: now,
      updatedAt: now,
      lastActiveDate: todayKey(),
    });
    saveWebState(state);
    return;
  }

  const now = new Date().toISOString();
  const currentDate = todayKey();
  await db!.runAsync(
    `INSERT INTO tasks(
      categoryId, title, note, deadline, importanceLevel, progress, isStriked,
      isArchived, createdAt, updatedAt, lastActiveDate
    ) VALUES(?, ?, ?, ?, ?, 0, 0, 0, ?, ?, ?);`,
    [params.categoryId, params.title, params.note ?? "", params.deadline ?? null, params.importanceLevel ?? "secondary", now, now, currentDate]
  );
};

export const getActiveTasks = async (): Promise<TaskWithCategory[]> => {
  if (isWeb) {
    const state = loadWebState();
    const tasks = [...state.tasks].filter((task) => !task.isArchived).sort((a, b) => a.categoryId - b.categoryId || b.id - a.id);
    return attachCategoryName(tasks, state.categories);
  }
  const rows = await db!.getAllAsync<Record<string, unknown>>(
    `SELECT t.*, c.name as categoryName
     FROM tasks t
     JOIN categories c ON c.id = t.categoryId
     WHERE t.isArchived = 0
     ORDER BY t.categoryId, t.id DESC;`
  );
  return rows.map((row) => ({ ...mapTask(row), categoryName: String(row.categoryName) }));
};

export const getArchivedTasks = async (): Promise<TaskWithCategory[]> => {
  if (isWeb) {
    const state = loadWebState();
    const tasks = [...state.tasks]
      .filter((task) => task.isArchived)
      .sort((a, b) => (b.strikedDate ?? "").localeCompare(a.strikedDate ?? "") || b.id - a.id);
    return attachCategoryName(tasks, state.categories);
  }
  const rows = await db!.getAllAsync<Record<string, unknown>>(
    `SELECT t.*, c.name as categoryName
     FROM tasks t
     JOIN categories c ON c.id = t.categoryId
     WHERE t.isArchived = 1
     ORDER BY t.strikedDate DESC, t.id DESC;`
  );
  return rows.map((row) => ({ ...mapTask(row), categoryName: String(row.categoryName) }));
};

export const getTodayVisibleTasks = async (date: string): Promise<TaskWithCategory[]> => {
  if (isWeb) {
    const state = loadWebState();
    const tasks = [...state.tasks]
      .filter((task) => !task.isArchived && !(task.isStriked && task.strikedDate && task.strikedDate !== date))
      .sort((a, b) => b.id - a.id);
    return attachCategoryName(tasks, state.categories);
  }
  const rows = await db!.getAllAsync<Record<string, unknown>>(
    `SELECT t.*, c.name as categoryName
     FROM tasks t
     JOIN categories c ON c.id = t.categoryId
     WHERE t.isArchived = 0
       AND NOT (t.isStriked = 1 AND t.strikedDate <> ?)
     ORDER BY t.id DESC;`,
    [date]
  );
  return rows.map((row) => ({ ...mapTask(row), categoryName: String(row.categoryName) }));
};

export const updateTask = async (
  taskId: number,
  patch: Partial<Pick<Task, "title" | "note" | "deadline" | "importanceLevel" | "progress">>
): Promise<void> => {
  if (isWeb) {
    const state = loadWebState();
    state.tasks = state.tasks.map((task) => {
      if (task.id !== taskId) return task;
      const nextProgress = Math.max(0, Math.min(100, Math.round(patch.progress ?? task.progress)));
      const shouldUnstrike = patch.progress !== undefined && nextProgress < 100 && task.isStriked;
      return {
        ...task,
        ...patch,
        progress: nextProgress,
        isStriked: shouldUnstrike ? false : task.isStriked,
        strikedDate: shouldUnstrike ? null : task.strikedDate,
        updatedAt: new Date().toISOString(),
        lastActiveDate: todayKey(),
      };
    });
    saveWebState(state);
    return;
  }

  const existing = await db!.getFirstAsync<Record<string, unknown>>("SELECT * FROM tasks WHERE id = ?;", [taskId]);
  if (!existing) {
    return;
  }
  const now = new Date().toISOString();
  const existingTask = mapTask(existing);
  const nextProgress = Math.max(0, Math.min(100, Math.round(patch.progress ?? existingTask.progress)));
  const shouldUnstrike = patch.progress !== undefined && nextProgress < 100 && existingTask.isStriked;
  const merged = {
    ...existingTask,
    ...patch,
    progress: nextProgress,
    isStriked: shouldUnstrike ? false : existingTask.isStriked,
    strikedDate: shouldUnstrike ? null : existingTask.strikedDate,
  };
  await db!.runAsync(
    `UPDATE tasks SET
      title = ?,
      note = ?,
      deadline = ?,
      importanceLevel = ?,
      progress = ?,
      isStriked = ?,
      strikedDate = ?,
      updatedAt = ?,
      lastActiveDate = ?
     WHERE id = ?;`,
    [merged.title, merged.note, merged.deadline, merged.importanceLevel, merged.progress, merged.isStriked ? 1 : 0, merged.strikedDate, now, todayKey(), taskId]
  );
};

export const strikeTask = async (taskId: number, date: string): Promise<void> => {
  if (isWeb) {
    const state = loadWebState();
    state.tasks = state.tasks.map((task) =>
      task.id === taskId
        ? { ...task, isStriked: true, isArchived: true, progress: 100, strikedDate: date, updatedAt: new Date().toISOString() }
        : task
    );
    saveWebState(state);
    return;
  }
  await db!.runAsync("UPDATE tasks SET isStriked = 1, isArchived = 1, progress = 100, strikedDate = ?, updatedAt = ? WHERE id = ?;", [
    date,
    new Date().toISOString(),
    taskId,
  ]);
};

export const unstrikeTask = async (taskId: number): Promise<void> => {
  if (isWeb) {
    const state = loadWebState();
    state.tasks = state.tasks.map((task) =>
      task.id === taskId ? { ...task, isStriked: false, strikedDate: null, updatedAt: new Date().toISOString() } : task
    );
    saveWebState(state);
    return;
  }
  await db!.runAsync("UPDATE tasks SET isStriked = 0, strikedDate = NULL, updatedAt = ? WHERE id = ?;", [new Date().toISOString(), taskId]);
};

export const unarchiveTask = async (taskId: number): Promise<void> => {
  if (isWeb) {
    const state = loadWebState();
    state.tasks = state.tasks.map((task) =>
      task.id === taskId
        ? { ...task, isArchived: false, isStriked: false, strikedDate: null, updatedAt: new Date().toISOString(), lastActiveDate: todayKey() }
        : task
    );
    saveWebState(state);
    return;
  }
  const now = new Date().toISOString();
  await db!.runAsync(
    "UPDATE tasks SET isArchived = 0, isStriked = 0, strikedDate = NULL, updatedAt = ?, lastActiveDate = ? WHERE id = ?;",
    [now, todayKey(), taskId]
  );
};

export const deleteTask = async (taskId: number): Promise<void> => {
  if (isWeb) {
    const state = loadWebState();
    state.tasks = state.tasks.filter((t) => t.id !== taskId);
    state.taskDailyState = state.taskDailyState.filter((r) => r.taskId !== taskId);
    saveWebState(state);
    return;
  }
  await db!.runAsync("DELETE FROM task_daily_state WHERE taskId = ?;", [taskId]);
  await db!.runAsync("DELETE FROM tasks WHERE id = ?;", [taskId]);
};

const getRolloverCutoff = (date: string): string => {
  const d = new Date(`${date}T00:00:00`);
  d.setDate(d.getDate() - 7);
  return formatDateLocal(d);
};

export const runDailyRollover = async (currentDate: string): Promise<void> => {
  const cutoffDate = getRolloverCutoff(currentDate);

  if (isWeb) {
    let state = loadWebState();
    state.tasks = state.tasks.map((task) =>
      task.isStriked && task.strikedDate && task.strikedDate !== currentDate ? { ...task, isArchived: true } : task
    );
    const expiredIds = state.tasks
      .filter((task) => task.isArchived && task.strikedDate && task.strikedDate < cutoffDate)
      .map((task) => task.id);
    if (expiredIds.length > 0) {
      const expiredSet = new Set(expiredIds);
      state.tasks = state.tasks.filter((task) => !expiredSet.has(task.id));
      state.taskDailyState = state.taskDailyState.filter((row) => !expiredSet.has(row.taskId));
    }
    state = syncTaskDailyStateWeb(state, currentDate);
    saveWebState(state);
    return;
  }

  await db!.runAsync("UPDATE tasks SET isArchived = 1 WHERE isStriked = 1 AND strikedDate IS NOT NULL AND strikedDate <> ?;", [
    currentDate,
  ]);
  await db!.runAsync(
    `
      DELETE FROM task_daily_state WHERE taskId IN (
        SELECT id FROM tasks WHERE isArchived = 1 AND strikedDate < date(?, '-7 days')
      );
    `,
    [currentDate]
  );
  await db!.runAsync(
    "DELETE FROM tasks WHERE isArchived = 1 AND strikedDate < date(?, '-7 days');",
    [currentDate]
  );
  await db!.runAsync(
    `
      INSERT OR REPLACE INTO task_daily_state(taskId, date, progressSnapshot, isCompletedToday, isVisibleToday)
      SELECT
        id,
        ?,
        progress,
        CASE WHEN isStriked = 1 AND strikedDate = ? THEN 1 ELSE 0 END,
        CASE
          WHEN isArchived = 1 THEN 0
          WHEN isStriked = 1 AND strikedDate IS NOT NULL AND strikedDate <> ? THEN 0
          ELSE 1
        END
      FROM tasks;
    `,
    [currentDate, currentDate, currentDate]
  );
};

export const updateSettlementSnapshots = async (date: string): Promise<void> => {
  if (isWeb) {
    let state = loadWebState();
    state = syncTaskDailyStateWeb(state, date);
    state = upsertSnapshotWeb(state, "day", date, date);
    state = upsertSnapshotWeb(state, "week", getWeekKey(date), date);
    state = upsertSnapshotWeb(state, "month", getMonthKey(date), date);
    saveWebState(state);
    return;
  }

  await db!.runAsync(
    `
      INSERT OR REPLACE INTO task_daily_state(taskId, date, progressSnapshot, isCompletedToday, isVisibleToday)
      SELECT
        id,
        ?,
        progress,
        CASE WHEN isStriked = 1 AND strikedDate = ? THEN 1 ELSE 0 END,
        CASE
          WHEN isArchived = 1 THEN 0
          WHEN isStriked = 1 AND strikedDate IS NOT NULL AND strikedDate <> ? THEN 0
          ELSE 1
        END
      FROM tasks;
    `,
    [date, date, date]
  );

  const upsertSnapshotNative = async (periodType: "day" | "week" | "month", periodKey: string): Promise<void> => {
    let params: string[] = [];
    let whereClause = "date = ?";

    if (periodType === "week") {
      const range = getWeekDateRange(date);
      whereClause = "date BETWEEN ? AND ?";
      params = [range.start, range.end];
    } else if (periodType === "month") {
      const range = getMonthDateRange(date);
      whereClause = "date BETWEEN ? AND ?";
      params = [range.start, range.end];
    } else {
      params = [date];
    }

    let total: number;
    let completed: number;

    if (periodType === "day") {
      const result = await db!.getFirstAsync<{ total: number; completed: number }>(
        `
          SELECT
            COALESCE(SUM(CASE WHEN isVisibleToday = 1 THEN 1 ELSE 0 END), 0) as total,
            COALESCE(SUM(CASE WHEN isVisibleToday = 1 THEN isCompletedToday ELSE 0 END), 0) as completed
          FROM task_daily_state
          WHERE ${whereClause};
        `,
        params
      );
      total = result?.total ?? 0;
      completed = result?.completed ?? 0;
    } else {
      // Week/Month: count unique tasks, not daily accumulations
      const result = await db!.getFirstAsync<{ total: number; completed: number }>(
        `
          SELECT
            COUNT(DISTINCT CASE WHEN isVisibleToday = 1 THEN taskId END) as total,
            COUNT(DISTINCT CASE WHEN isCompletedToday = 1 AND isVisibleToday = 1 THEN taskId END) as completed
          FROM task_daily_state
          WHERE ${whereClause};
        `,
        params
      );
      total = result?.total ?? 0;
      completed = result?.completed ?? 0;
    }
    const completionRate = total === 0 ? 0 : Number(((completed / total) * 100).toFixed(1));

    await db!.runAsync(
      `INSERT OR REPLACE INTO settlement_snapshots(periodType, periodKey, total, completed, completionRate, createdAt)
       VALUES(?, ?, ?, ?, ?, ?);`,
      [periodType, periodKey, total, completed, completionRate, new Date().toISOString()]
    );
  };

  await upsertSnapshotNative("day", date);
  await upsertSnapshotNative("week", getWeekKey(date));
  await upsertSnapshotNative("month", getMonthKey(date));
};

export const getSettlement = async (periodType: "day" | "week" | "month", periodKey: string): Promise<SettlementData> => {
  if (isWeb) {
    const row = loadWebState().settlementSnapshots.find((item) => item.periodType === periodType && item.periodKey === periodKey);
    return row ?? { total: 0, completed: 0, completionRate: 0 };
  }
  const row = await db!.getFirstAsync<SettlementData>(
    "SELECT total, completed, completionRate FROM settlement_snapshots WHERE periodType = ? AND periodKey = ?;",
    [periodType, periodKey]
  );
  return row ?? { total: 0, completed: 0, completionRate: 0 };
};

export const getSettlementHistory = async (
  periodType: "day" | "week" | "month",
  limit: number = 30
): Promise<SettlementSnapshot[]> => {
  if (isWeb) {
    return loadWebState()
      .settlementSnapshots
      .filter((s) => s.periodType === periodType)
      .sort((a, b) => b.periodKey.localeCompare(a.periodKey))
      .slice(0, limit);
  }
  const rows = await db!.getAllAsync<SettlementSnapshot>(
    "SELECT periodType, periodKey, total, completed, completionRate, createdAt FROM settlement_snapshots WHERE periodType = ? ORDER BY periodKey DESC LIMIT ?;",
    [periodType, limit]
  );
  return rows;
};
