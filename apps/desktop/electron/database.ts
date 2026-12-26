import initSqlJs, { Database as SqlJsDatabase } from 'sql.js';
import path from 'path';
import fs from 'fs';
import { app } from 'electron';
import {
  getMonthDateRange,
  getMonthKey,
  getWeekDateRange,
  getWeekKey,
  todayKey,
  type Category,
  type CreateTaskParams,
  type ImportanceLevel,
  type SettlementData,
  type SettlementSnapshot,
  type Task,
  type TaskWithCategory,
  type UpdateTaskPatch,
} from '@todoo/core';

export type { CreateTaskParams, UpdateTaskPatch };

let db: SqlJsDatabase | null = null;
let dbPath = '';

function getDbPath(): string {
  const userDataPath = app.getPath('userData');
  return path.join(userDataPath, 'todoo.db');
}

function saveDb(): void {
  if (!db) return;
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(dbPath, buffer);
}

function getDb(): SqlJsDatabase {
  if (!db) throw new Error('Database not initialized');
  return db;
}

// Prepares and runs a statement with params, returns all rows as objects
function queryAll<T>(sql: string, params: unknown[] = []): T[] {
  const conn = getDb();
  const stmt = conn.prepare(sql);
  stmt.bind(params);
  const rows: T[] = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject() as T);
  }
  stmt.free();
  return rows;
}

// Runs a query and returns the first row
function queryOne<T>(sql: string, params: unknown[] = []): T | undefined {
  const rows = queryAll<T>(sql, params);
  return rows[0];
}

// Executes a write statement
function execute(sql: string, params: unknown[] = []): void {
  const conn = getDb();
  conn.run(sql, params);
}



// Database initialization

export async function initDatabase(): Promise<void> {
  const SQL = await initSqlJs();
  dbPath = getDbPath();

  if (fs.existsSync(dbPath)) {
    const fileBuffer = fs.readFileSync(dbPath);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  db.run('PRAGMA journal_mode = WAL');

  db.run(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      sortOrder INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    )
  `);

  db.run(`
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
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS task_daily_state (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      taskId INTEGER NOT NULL,
      date TEXT NOT NULL,
      progressSnapshot INTEGER NOT NULL,
      isCompletedToday INTEGER NOT NULL DEFAULT 0,
      isVisibleToday INTEGER NOT NULL DEFAULT 1,
      UNIQUE(taskId, date)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS settlement_snapshots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      periodType TEXT NOT NULL,
      periodKey TEXT NOT NULL,
      total INTEGER NOT NULL,
      completed INTEGER NOT NULL,
      completionRate REAL NOT NULL,
      createdAt TEXT NOT NULL,
      UNIQUE(periodType, periodKey)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS app_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )
  `);

  saveDb();
}

// App Meta

export function getMeta(key: string): string | null {
  const row = queryOne<{ value: string }>('SELECT value FROM app_meta WHERE key = ?', [key]);
  return row?.value ?? null;
}

export function setMeta(key: string, value: string): void {
  execute('INSERT OR REPLACE INTO app_meta(key, value) VALUES(?, ?)', [key, value]);
  saveDb();
}

// Categories

export function getCategories(): Category[] {
  return queryAll<Category>('SELECT * FROM categories ORDER BY sortOrder, id');
}

export function createCategory(name: string): void {
  const conn = getDb();
  const now = new Date().toISOString();
  const maxOrder = conn.exec('SELECT COALESCE(MAX(sortOrder), 0) + 1 as maxOrder FROM categories');
  const maxVal = maxOrder[0]?.values?.[0]?.[0] ?? 1;
  execute('INSERT INTO categories(name, sortOrder, createdAt, updatedAt) VALUES(?, ?, ?, ?)', [name, maxVal, now, now]);
  saveDb();
}

export function updateCategory(categoryId: number, name: string): void {
  execute('UPDATE categories SET name = ?, updatedAt = ? WHERE id = ?', [name, new Date().toISOString(), categoryId]);
  saveDb();
}

export function deleteCategory(categoryId: number): void {
  execute('DELETE FROM tasks WHERE categoryId = ?', [categoryId]);
  execute('DELETE FROM categories WHERE id = ?', [categoryId]);
  saveDb();
}

export function moveCategory(categoryId: number, direction: 'up' | 'down'): void {
  const categories = getCategories();
  const currentIndex = categories.findIndex((c) => c.id === categoryId);
  if (currentIndex === -1) return;

  const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
  if (targetIndex < 0 || targetIndex >= categories.length) return;

  const current = categories[currentIndex];
  const target = categories[targetIndex];
  const now = new Date().toISOString();

  execute('UPDATE categories SET sortOrder = ?, updatedAt = ? WHERE id = ?', [target.sortOrder, now, current.id]);
  execute('UPDATE categories SET sortOrder = ?, updatedAt = ? WHERE id = ?', [current.sortOrder, now, target.id]);
  saveDb();
}

// Tasks

export function createTask(params: CreateTaskParams): void {
  const now = new Date().toISOString();
  const currentDate = todayKey();
  execute(
    `INSERT INTO tasks(categoryId, title, note, deadline, importanceLevel, progress, isStriked, isArchived, createdAt, updatedAt, lastActiveDate)
     VALUES(?, ?, ?, ?, ?, 0, 0, 0, ?, ?, ?)`,
    [params.categoryId, params.title, params.note ?? '', params.deadline ?? null, params.importanceLevel ?? 'secondary', now, now, currentDate]
  );
  saveDb();
}

export function updateTask(taskId: number, patch: UpdateTaskPatch): void {
  const existing = queryOne<Record<string, unknown>>('SELECT * FROM tasks WHERE id = ?', [taskId]);
  if (!existing) return;

  const now = new Date().toISOString();
  const existingProgress = Number(existing.progress);
  const nextProgress = patch.progress !== undefined
    ? Math.max(0, Math.min(100, Math.round(patch.progress)))
    : existingProgress;

  const shouldUnstrike = patch.progress !== undefined && nextProgress < 100 && Boolean(existing.isStriked);

  const title = patch.title ?? String(existing.title);
  const note = patch.note ?? String(existing.note ?? '');
  const deadline = patch.deadline !== undefined ? patch.deadline : (existing.deadline ? String(existing.deadline) : null);
  const importanceLevel = patch.importanceLevel ?? String(existing.importanceLevel);
  const isStriked = shouldUnstrike ? 0 : Number(existing.isStriked);
  const strikedDate = shouldUnstrike ? null : (existing.strikedDate ? String(existing.strikedDate) : null);
  const currentDate = todayKey();

  execute(
    `UPDATE tasks SET title=?, note=?, deadline=?, importanceLevel=?, progress=?, isStriked=?, strikedDate=?, updatedAt=?, lastActiveDate=? WHERE id=?`,
    [title, note, deadline, importanceLevel, nextProgress, isStriked, strikedDate, now, currentDate, taskId]
  );
  saveDb();
}

export function strikeTask(taskId: number, date: string): void {
  execute('UPDATE tasks SET isStriked=1, isArchived=1, progress=100, strikedDate=?, updatedAt=? WHERE id=?',
    [date, new Date().toISOString(), taskId]);
  saveDb();
}

export function unstrikeTask(taskId: number): void {
  execute('UPDATE tasks SET isStriked=0, strikedDate=NULL, updatedAt=? WHERE id=?',
    [new Date().toISOString(), taskId]);
  saveDb();
}

export function unarchiveTask(taskId: number): void {
  const now = new Date().toISOString();
  execute('UPDATE tasks SET isArchived=0, isStriked=0, strikedDate=NULL, updatedAt=?, lastActiveDate=? WHERE id=?',
    [now, todayKey(), taskId]);
  saveDb();
}

export function deleteTask(taskId: number): void {
  execute('DELETE FROM task_daily_state WHERE taskId = ?', [taskId]);
  execute('DELETE FROM tasks WHERE id = ?', [taskId]);
  saveDb();
}

// Queries

export function getActiveTasks(): TaskWithCategory[] {
  return queryAll<TaskWithCategory>(
    `SELECT t.*, c.name as categoryName
     FROM tasks t
     JOIN categories c ON c.id = t.categoryId
     WHERE t.isArchived = 0
     ORDER BY t.categoryId, t.id DESC`
  );
}

export function getTodayVisibleTasks(date: string): TaskWithCategory[] {
  return queryAll<TaskWithCategory>(
    `SELECT t.*, c.name as categoryName
     FROM tasks t
     JOIN categories c ON c.id = t.categoryId
     WHERE t.isArchived = 0
       AND NOT (t.isStriked = 1 AND t.strikedDate <> ?)
     ORDER BY t.id DESC`,
    [date]
  );
}

export function getArchivedTasks(): TaskWithCategory[] {
  return queryAll<TaskWithCategory>(
    `SELECT t.*, c.name as categoryName
     FROM tasks t
     JOIN categories c ON c.id = t.categoryId
     WHERE t.isArchived = 1
     ORDER BY t.strikedDate DESC, t.id DESC`
  );
}

// Daily rollover & settlement

function getRolloverCutoff(date: string): string {
  const d = new Date(`${date}T00:00:00`);
  d.setDate(d.getDate() - 7);
  return formatDateLocal(d);
}

export function runDailyRollover(currentDate: string): void {
  const cutoffDate = getRolloverCutoff(currentDate);

  execute(
    'UPDATE tasks SET isArchived = 1 WHERE isStriked = 1 AND strikedDate IS NOT NULL AND strikedDate <> ?',
    [currentDate]
  );

  // Get expired task IDs
  const expiredTasks = queryAll<{ id: number }>(
    'SELECT id FROM tasks WHERE isArchived = 1 AND strikedDate < ?',
    [cutoffDate]
  );
  const expiredIds = expiredTasks.map(t => t.id);

  for (const id of expiredIds) {
    execute('DELETE FROM task_daily_state WHERE taskId = ?', [id]);
    execute('DELETE FROM tasks WHERE id = ?', [id]);
  }

  execute(
    `INSERT OR REPLACE INTO task_daily_state(taskId, date, progressSnapshot, isCompletedToday, isVisibleToday)
     SELECT id, ?, progress,
       CASE WHEN isStriked = 1 AND strikedDate = ? THEN 1 ELSE 0 END,
       CASE
         WHEN isArchived = 1 THEN 0
         WHEN isStriked = 1 AND strikedDate IS NOT NULL AND strikedDate <> ? THEN 0
         ELSE 1
       END
     FROM tasks`,
    [currentDate, currentDate, currentDate]
  );
  saveDb();
}

function upsertSnapshot(periodType: 'day' | 'week' | 'month', periodKey: string, date: string): void {
  let whereClause: string;
  let params: unknown[];

  if (periodType === 'week') {
    const range = getWeekDateRange(date);
    whereClause = 'date BETWEEN ? AND ?';
    params = [range.start, range.end];
  } else if (periodType === 'month') {
    const range = getMonthDateRange(date);
    whereClause = 'date BETWEEN ? AND ?';
    params = [range.start, range.end];
  } else {
    whereClause = 'date = ?';
    params = [date];
  }

  let total: number;
  let completed: number;

  if (periodType === 'day') {
    const result = queryOne<{ total: number; completed: number }>(
      `SELECT
        COALESCE(SUM(CASE WHEN isVisibleToday = 1 THEN 1 ELSE 0 END), 0) as total,
        COALESCE(SUM(CASE WHEN isVisibleToday = 1 THEN isCompletedToday ELSE 0 END), 0) as completed
      FROM task_daily_state
      WHERE ${whereClause}`,
      params
    );
    total = result?.total ?? 0;
    completed = result?.completed ?? 0;
  } else {
    const result = queryOne<{ total: number; completed: number }>(
      `SELECT
        COUNT(DISTINCT CASE WHEN isVisibleToday = 1 THEN taskId END) as total,
        COUNT(DISTINCT CASE WHEN isCompletedToday = 1 AND isVisibleToday = 1 THEN taskId END) as completed
      FROM task_daily_state
      WHERE ${whereClause}`,
      params
    );
    total = result?.total ?? 0;
    completed = result?.completed ?? 0;
  }

  const completionRate = total === 0 ? 0 : Number(((completed / total) * 100).toFixed(1));

  execute(
    `INSERT OR REPLACE INTO settlement_snapshots(periodType, periodKey, total, completed, completionRate, createdAt)
     VALUES(?, ?, ?, ?, ?, ?)`,
    [periodType, periodKey, total, completed, completionRate, new Date().toISOString()]
  );
}

export function updateSettlementSnapshots(date: string): void {
  // Rebuild task_daily_state for the given date
  execute(
    `INSERT OR REPLACE INTO task_daily_state(taskId, date, progressSnapshot, isCompletedToday, isVisibleToday)
     SELECT id, ?, progress,
       CASE WHEN isStriked = 1 AND strikedDate = ? THEN 1 ELSE 0 END,
       CASE
         WHEN isArchived = 1 THEN 0
         WHEN isStriked = 1 AND strikedDate IS NOT NULL AND strikedDate <> ? THEN 0
         ELSE 1
       END
     FROM tasks`,
    [date, date, date]
  );

  upsertSnapshot('day', date, date);
  upsertSnapshot('week', getWeekKey(date), date);
  upsertSnapshot('month', getMonthKey(date), date);
  saveDb();
}

export function getSettlement(periodType: 'day' | 'week' | 'month', periodKey: string): SettlementData {
  const row = queryOne<SettlementData>(
    'SELECT total, completed, completionRate FROM settlement_snapshots WHERE periodType = ? AND periodKey = ?',
    [periodType, periodKey]
  );
  return row ?? { total: 0, completed: 0, completionRate: 0 };
}

export function getSettlementHistory(periodType: 'day' | 'week' | 'month', limit: number = 30): SettlementSnapshot[] {
  return queryAll<SettlementSnapshot>(
    'SELECT periodType, periodKey, total, completed, completionRate, createdAt FROM settlement_snapshots WHERE periodType = ? ORDER BY periodKey DESC LIMIT ?',
    [periodType, limit]
  );
}
