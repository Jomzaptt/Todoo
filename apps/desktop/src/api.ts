import type { Category, TaskWithCategory, SettlementData, SettlementSnapshot, ImportanceLevel } from './types';

// Thin typed wrapper over window.electronAPI
// Matches the interface of the mobile app's db.ts

const api = () => window.electronAPI;

export const getMeta = (key: string): Promise<string | null> => api().getMeta(key);
export const setMeta = (key: string, value: string): Promise<void> => api().setMeta(key, value);

export const getCategories = (): Promise<Category[]> => api().getCategories() as Promise<Category[]>;
export const createCategory = (name: string): Promise<void> => api().createCategory(name);
export const updateCategory = (categoryId: number, name: string): Promise<void> => api().updateCategory(categoryId, name);
export const deleteCategory = (categoryId: number): Promise<void> => api().deleteCategory(categoryId);
export const moveCategory = (categoryId: number, direction: 'up' | 'down'): Promise<void> => api().moveCategory(categoryId, direction);

export const createTask = (params: {
  categoryId: number;
  title: string;
  note?: string;
  deadline?: string | null;
  importanceLevel?: ImportanceLevel;
}): Promise<void> => api().createTask(params);

export const updateTask = (
  taskId: number,
  patch: Partial<{ title: string; note: string; deadline: string | null; importanceLevel: ImportanceLevel; progress: number }>
): Promise<void> => api().updateTask(taskId, patch);

export const strikeTask = (taskId: number, date: string): Promise<void> => api().strikeTask(taskId, date);
export const unstrikeTask = (taskId: number): Promise<void> => api().unstrikeTask(taskId);
export const unarchiveTask = (taskId: number): Promise<void> => api().unarchiveTask(taskId);
export const deleteTask = (taskId: number): Promise<void> => api().deleteTask(taskId);

export const getActiveTasks = (): Promise<TaskWithCategory[]> => api().getActiveTasks() as Promise<TaskWithCategory[]>;
export const getTodayVisibleTasks = (date: string): Promise<TaskWithCategory[]> => api().getTodayVisibleTasks(date) as Promise<TaskWithCategory[]>;
export const getArchivedTasks = (): Promise<TaskWithCategory[]> => api().getArchivedTasks() as Promise<TaskWithCategory[]>;

export const runDailyRollover = (date: string): Promise<void> => api().runDailyRollover(date);
export const updateSettlementSnapshots = (date: string): Promise<void> => api().updateSettlementSnapshots(date);
export const getSettlement = (periodType: 'day' | 'week' | 'month', periodKey: string): Promise<SettlementData> =>
  api().getSettlement(periodType, periodKey) as Promise<SettlementData>;
export const getSettlementHistory = (periodType: 'day' | 'week' | 'month', limit?: number): Promise<SettlementSnapshot[]> =>
  api().getSettlementHistory(periodType, limit ?? 30) as Promise<SettlementSnapshot[]>;

export const initDatabase = async (): Promise<void> => {
  // Database is initialized in the main process on app ready
  // This is a no-op in the renderer
};
