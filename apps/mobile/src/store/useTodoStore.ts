import { create } from "zustand";
import {
  createCategory,
  createTask,
  deleteCategory,
  deleteTask as deleteTaskFromDB,
  getActiveTasks,
  getArchivedTasks,
  getCategories,
  getMeta,
  getSettlement,
  getSettlementHistory,
  getTodayVisibleTasks,
  initDatabase,
  moveCategory,
  runDailyRollover,
  setMeta,
  strikeTask,
  unarchiveTask as unarchiveTaskFromDB,
  unstrikeTask,
  updateCategory,
  updateSettlementSnapshots,
  updateTask,
} from "../db";
import { Category, ImportanceLevel, SettlementData, SettlementSnapshot, TaskWithCategory } from "../types";
import { getMonthKey, getWeekKey, todayKey } from "../utils/date";
import { sortBySuggestion } from "../utils/priorities";

interface TodoState {
  loading: boolean;
  currentDate: string;
  categories: Category[];
  tasks: TaskWithCategory[];
  todayTasks: TaskWithCategory[];
  suggestedTasks: TaskWithCategory[];
  archivedTasks: TaskWithCategory[];
  dailySettlement: SettlementData;
  weeklySettlement: SettlementData;
  monthlySettlement: SettlementData;
  settlementHistory: SettlementSnapshot[];
  initialize: () => Promise<void>;
  refresh: (options?: { silent?: boolean }) => Promise<void>;
  addCategory: (name: string) => Promise<void>;
  renameCategory: (categoryId: number, name: string) => Promise<void>;
  removeCategory: (categoryId: number) => Promise<void>;
  reorderCategory: (categoryId: number, direction: "up" | "down") => Promise<void>;
  addTask: (payload: {
    categoryId: number;
    title: string;
    note?: string;
    deadline?: string | null;
    importanceLevel?: ImportanceLevel;
  }) => Promise<void>;
  saveTask: (taskId: number, patch: Partial<Pick<TaskWithCategory, "title" | "note" | "deadline" | "importanceLevel" | "progress">>) => Promise<void>;
  setTaskProgress: (taskId: number, progress: number) => Promise<void>;
  toggleStrike: (taskId: number, isStriked: boolean) => Promise<void>;
  deleteTask: (taskId: number) => Promise<void>;
  unarchiveTask: (taskId: number) => Promise<void>;
  loadSettlementHistory: (periodType: "day" | "week" | "month", limit?: number) => Promise<void>;
}

const emptySettlement: SettlementData = { total: 0, completed: 0, completionRate: 0 };

export const useTodoStore = create<TodoState>((set, get) => ({
  loading: true,
  currentDate: todayKey(),
  categories: [],
  tasks: [],
  todayTasks: [],
  suggestedTasks: [],
  archivedTasks: [],
  dailySettlement: emptySettlement,
  weeklySettlement: emptySettlement,
  monthlySettlement: emptySettlement,
  settlementHistory: [],

  initialize: async () => {
    await initDatabase();
    const currentDate = todayKey();
    const lastOpenDate = await getMeta("lastOpenDate");
    if (lastOpenDate !== currentDate) {
      await runDailyRollover(currentDate);
      await setMeta("lastOpenDate", currentDate);
    }
    await updateSettlementSnapshots(currentDate);
    set({ currentDate });
    await get().refresh({ silent: true });
  },

  refresh: async (options) => {
    if (!options?.silent) {
      set({ loading: true });
    }
    const currentDate = todayKey();
    const [categories, tasks, todayRaw, archivedRaw, dailySettlement, weeklySettlement, monthlySettlement] = await Promise.all([
      getCategories(),
      getActiveTasks(),
      getTodayVisibleTasks(currentDate),
      getArchivedTasks(),
      getSettlement("day", currentDate),
      getSettlement("week", getWeekKey(currentDate)),
      getSettlement("month", getMonthKey(currentDate)),
    ]);
    const suggestedTasks = sortBySuggestion(todayRaw.filter((t) => !t.isStriked), currentDate);
    set({
      loading: false,
      currentDate,
      categories,
      tasks,
      todayTasks: todayRaw,
      suggestedTasks,
      archivedTasks: archivedRaw,
      dailySettlement,
      weeklySettlement,
      monthlySettlement,
    });
  },

  addCategory: async (name: string) => {
    await createCategory(name);
    await get().refresh({ silent: true });
  },

  renameCategory: async (categoryId, name) => {
    await updateCategory(categoryId, name);
    await get().refresh({ silent: true });
  },

  removeCategory: async (categoryId) => {
    await deleteCategory(categoryId);
    await updateSettlementSnapshots(get().currentDate);
    await get().refresh({ silent: true });
  },

  reorderCategory: async (categoryId, direction) => {
    await moveCategory(categoryId, direction);
    await get().refresh({ silent: true });
  },

  addTask: async (payload) => {
    await createTask(payload);
    await updateSettlementSnapshots(get().currentDate);
    await get().refresh({ silent: true });
  },

  saveTask: async (taskId, patch) => {
    await updateTask(taskId, patch);
    await updateSettlementSnapshots(get().currentDate);
    await get().refresh({ silent: true });
  },

  setTaskProgress: async (taskId, progress) => {
    await updateTask(taskId, { progress });
    await updateSettlementSnapshots(get().currentDate);
    await get().refresh({ silent: true });
  },

  toggleStrike: async (taskId, isStriked) => {
    if (isStriked) {
      await unstrikeTask(taskId);
    } else {
      await strikeTask(taskId, get().currentDate);
    }
    await updateSettlementSnapshots(get().currentDate);
    await get().refresh({ silent: true });
  },

  deleteTask: async (taskId) => {
    await deleteTaskFromDB(taskId);
    await updateSettlementSnapshots(get().currentDate);
    await get().refresh({ silent: true });
  },

  unarchiveTask: async (taskId) => {
    await unarchiveTaskFromDB(taskId);
    await updateSettlementSnapshots(get().currentDate);
    await get().refresh({ silent: true });
  },

  loadSettlementHistory: async (periodType, limit = 30) => {
    const history = await getSettlementHistory(periodType, limit);
    set({ settlementHistory: history });
  },
}));
