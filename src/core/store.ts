import { getMonthKey, getWeekKey, todayKey } from "./date";
import { sortBySuggestion } from "./priorities";
import type {
  Category,
  CreateTaskParams,
  PeriodType,
  SettlementData,
  SettlementSnapshot,
  TaskWithCategory,
  TodoRepository,
  UpdateTaskPatch,
} from "./types";

export interface TodoState {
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
  checkDateRollover: () => Promise<void>;
  refresh: (options?: { silent?: boolean }) => Promise<void>;
  addCategory: (name: string) => Promise<void>;
  renameCategory: (categoryId: number, name: string) => Promise<void>;
  removeCategory: (categoryId: number) => Promise<void>;
  reorderCategory: (categoryId: number, direction: "up" | "down") => Promise<void>;
  addTask: (payload: CreateTaskParams) => Promise<void>;
  saveTask: (taskId: number, patch: UpdateTaskPatch) => Promise<void>;
  setTaskProgress: (taskId: number, progress: number) => Promise<void>;
  toggleStrike: (taskId: number, isStriked: boolean) => Promise<void>;
  deleteTask: (taskId: number) => Promise<void>;
  unarchiveTask: (taskId: number) => Promise<void>;
  loadSettlementHistory: (periodType: PeriodType, limit?: number) => Promise<void>;
}

export interface TodoStoreOptions {
  onError?: (error: unknown, message: string) => void;
  settlementDebounceMs?: number;
}

type SetTodoState = (partial: Partial<TodoState> | ((state: TodoState) => Partial<TodoState>)) => void;
type GetTodoState = () => TodoState;

const emptySettlement: SettlementData = { total: 0, completed: 0, completionRate: 0 };

export const deriveTaskViews = (tasks: TaskWithCategory[], currentDate: string) => {
  const todayTasks: TaskWithCategory[] = [];
  const pending: TaskWithCategory[] = [];
  for (const task of tasks) {
    if (task.isArchived) continue;
    if (task.isStriked && task.strikedDate && task.strikedDate !== currentDate) continue;
    todayTasks.push(task);
    if (!task.isStriked) pending.push(task);
  }
  todayTasks.sort((a, b) => b.id - a.id);
  return {
    todayTasks,
    suggestedTasks: sortBySuggestion(pending, currentDate),
  };
};

export const createTodoStoreSlice =
  (repo: TodoRepository, options: TodoStoreOptions = {}) =>
  (set: SetTodoState, get: GetTodoState): TodoState => {
    const { onError, settlementDebounceMs = 400 } = options;
    let settlementTimer: ReturnType<typeof setTimeout> | null = null;
    let rolloverInFlight: Promise<void> | null = null;

    const clearSettlementTimer = () => {
      if (settlementTimer !== null) {
        clearTimeout(settlementTimer);
        settlementTimer = null;
      }
    };

    const refreshSettlements = async () => {
      clearSettlementTimer();
      const date = get().currentDate;
      await repo.updateSettlementSnapshots(date);
      const [dailySettlement, weeklySettlement, monthlySettlement] = await Promise.all([
        repo.getSettlement("day", date),
        repo.getSettlement("week", getWeekKey(date)),
        repo.getSettlement("month", getMonthKey(date)),
      ]);
      set({ dailySettlement, weeklySettlement, monthlySettlement });
    };

    const scheduleSettlementSync = () => {
      clearSettlementTimer();
      settlementTimer = setTimeout(() => {
        settlementTimer = null;
        refreshSettlements().catch((err) => onError?.(err, "更新统计快照失败"));
      }, settlementDebounceMs);
    };

    const runWithRollback = async (
      rollback: () => void,
      action: () => Promise<void>,
      errorMessage: string
    ) => {
      try {
        await action();
      } catch (err) {
        rollback();
        onError?.(err, errorMessage);
      }
    };

    return {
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
        await repo.initDatabase();
        const currentDate = todayKey();
        const lastOpenDate = await repo.getMeta("lastOpenDate");
        if (lastOpenDate !== currentDate) {
          await repo.runDailyRollover(currentDate);
          await repo.setMeta("lastOpenDate", currentDate);
        }
        await repo.updateSettlementSnapshots(currentDate);
        set({ currentDate });
        await get().refresh({ silent: true });
      },

      checkDateRollover: async () => {
        const nextDate = todayKey();
        if (nextDate === get().currentDate) return;
        if (rolloverInFlight) return rolloverInFlight;
        rolloverInFlight = (async () => {
          try {
            clearSettlementTimer();
            await repo.runDailyRollover(nextDate);
            await repo.setMeta("lastOpenDate", nextDate);
            await repo.updateSettlementSnapshots(nextDate);
            set({ currentDate: nextDate });
            await get().refresh({ silent: true });
          } catch (err) {
            onError?.(err, "跨天数据同步失败");
          } finally {
            rolloverInFlight = null;
          }
        })();
        return rolloverInFlight;
      },

      refresh: async (refreshOptions) => {
        if (!refreshOptions?.silent) {
          set({ loading: true });
        }
        const currentDate = todayKey();
        const [categories, tasks, archivedTasks, dailySettlement, weeklySettlement, monthlySettlement] =
          await Promise.all([
            repo.getCategories(),
            repo.getActiveTasks(),
            repo.getArchivedTasks(),
            repo.getSettlement("day", currentDate),
            repo.getSettlement("week", getWeekKey(currentDate)),
            repo.getSettlement("month", getMonthKey(currentDate)),
          ]);
        set({
          loading: false,
          currentDate,
          categories,
          tasks,
          archivedTasks,
          dailySettlement,
          weeklySettlement,
          monthlySettlement,
          ...deriveTaskViews(tasks, currentDate),
        });
      },

      addCategory: async (name) => {
        try {
          await repo.createCategory(name);
          const categories = await repo.getCategories();
          set({ categories });
        } catch (err) {
          onError?.(err, "创建分类失败");
        }
      },

      renameCategory: async (categoryId, name) => {
        const prev = get();
        const now = new Date().toISOString();
        const categories = prev.categories.map((c) =>
          c.id === categoryId ? { ...c, name, updatedAt: now } : c
        );
        const tasks = prev.tasks.map((t) => (t.categoryId === categoryId ? { ...t, categoryName: name } : t));
        const archivedTasks = prev.archivedTasks.map((t) =>
          t.categoryId === categoryId ? { ...t, categoryName: name } : t
        );
        set({ categories, tasks, archivedTasks, ...deriveTaskViews(tasks, prev.currentDate) });

        await runWithRollback(
          () =>
            set({
              categories: prev.categories,
              tasks: prev.tasks,
              archivedTasks: prev.archivedTasks,
              todayTasks: prev.todayTasks,
              suggestedTasks: prev.suggestedTasks,
            }),
          () => repo.updateCategory(categoryId, name),
          "重命名分类失败，已恢复"
        );
      },

      removeCategory: async (categoryId) => {
        const prev = get();
        const categories = prev.categories.filter((c) => c.id !== categoryId);
        const tasks = prev.tasks.filter((t) => t.categoryId !== categoryId);
        const archivedTasks = prev.archivedTasks.filter((t) => t.categoryId !== categoryId);
        set({ categories, tasks, archivedTasks, ...deriveTaskViews(tasks, prev.currentDate) });

        await runWithRollback(
          () =>
            set({
              categories: prev.categories,
              tasks: prev.tasks,
              archivedTasks: prev.archivedTasks,
              todayTasks: prev.todayTasks,
              suggestedTasks: prev.suggestedTasks,
            }),
          async () => {
            await repo.deleteCategory(categoryId);
            await refreshSettlements();
          },
          "删除分类失败，已恢复"
        );
      },

      reorderCategory: async (categoryId, direction) => {
        const prev = get();
        const idx = prev.categories.findIndex((c) => c.id === categoryId);
        const targetIdx = direction === "up" ? idx - 1 : idx + 1;
        if (idx === -1 || targetIdx < 0 || targetIdx >= prev.categories.length) return;

        const categories = prev.categories.map((c) => ({ ...c }));
        const swapOrder = categories[idx].sortOrder;
        categories[idx].sortOrder = categories[targetIdx].sortOrder;
        categories[targetIdx].sortOrder = swapOrder;
        categories.sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);
        set({ categories });

        await runWithRollback(
          () => set({ categories: prev.categories }),
          () => repo.moveCategory(categoryId, direction),
          "调整分类顺序失败，已恢复"
        );
      },

      addTask: async (payload) => {
        try {
          await repo.createTask(payload);
          const tasks = await repo.getActiveTasks();
          set({ tasks, ...deriveTaskViews(tasks, get().currentDate) });
          await refreshSettlements();
        } catch (err) {
          onError?.(err, "创建任务失败");
        }
      },

      saveTask: async (taskId, patch) => {
        const prev = get();
        const target = prev.tasks.find((t) => t.id === taskId);
        if (!target) return;

        const nextProgress =
          patch.progress !== undefined
            ? Math.max(0, Math.min(100, Math.round(patch.progress)))
            : target.progress;
        const shouldUnstrike = patch.progress !== undefined && nextProgress < 100 && target.isStriked;
        const now = new Date().toISOString();
        const updatedTask: TaskWithCategory = {
          ...target,
          ...patch,
          progress: nextProgress,
          isStriked: shouldUnstrike ? false : target.isStriked,
          strikedDate: shouldUnstrike ? null : target.strikedDate,
          updatedAt: now,
          lastActiveDate: prev.currentDate,
        };
        const tasks = prev.tasks.map((t) => (t.id === taskId ? updatedTask : t));
        set({ tasks, ...deriveTaskViews(tasks, prev.currentDate) });

        await runWithRollback(
          () =>
            set({
              tasks: prev.tasks,
              todayTasks: prev.todayTasks,
              suggestedTasks: prev.suggestedTasks,
            }),
          async () => {
            await repo.updateTask(taskId, patch);
            if (shouldUnstrike) {
              await refreshSettlements();
            } else if (patch.progress !== undefined) {
              scheduleSettlementSync();
            }
          },
          "保存任务失败，已恢复"
        );
      },

      setTaskProgress: (taskId, progress) => get().saveTask(taskId, { progress }),

      toggleStrike: async (taskId, isStriked) => {
        const prev = get();
        const nextStriked = !isStriked;
        const now = new Date().toISOString();
        const tasks = prev.tasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                isStriked: nextStriked,
                isArchived: false,
                progress: nextStriked ? 100 : t.progress,
                strikedDate: nextStriked ? prev.currentDate : null,
                updatedAt: now,
              }
            : t
        );
        set({ tasks, ...deriveTaskViews(tasks, prev.currentDate) });

        await runWithRollback(
          () =>
            set({
              tasks: prev.tasks,
              todayTasks: prev.todayTasks,
              suggestedTasks: prev.suggestedTasks,
            }),
          async () => {
            if (isStriked) {
              await repo.unstrikeTask(taskId);
            } else {
              await repo.strikeTask(taskId, prev.currentDate);
            }
            await refreshSettlements();
          },
          "更新任务状态失败，已恢复"
        );
      },

      deleteTask: async (taskId) => {
        const prev = get();
        const tasks = prev.tasks.filter((t) => t.id !== taskId);
        const archivedTasks = prev.archivedTasks.filter((t) => t.id !== taskId);
        set({ tasks, archivedTasks, ...deriveTaskViews(tasks, prev.currentDate) });

        await runWithRollback(
          () =>
            set({
              tasks: prev.tasks,
              archivedTasks: prev.archivedTasks,
              todayTasks: prev.todayTasks,
              suggestedTasks: prev.suggestedTasks,
            }),
          async () => {
            await repo.deleteTask(taskId);
            await refreshSettlements();
          },
          "删除任务失败，已恢复"
        );
      },

      unarchiveTask: async (taskId) => {
        const prev = get();
        const target = prev.archivedTasks.find((t) => t.id === taskId);
        if (!target) return;
        const restored: TaskWithCategory = {
          ...target,
          isArchived: false,
          isStriked: false,
          strikedDate: null,
          updatedAt: new Date().toISOString(),
          lastActiveDate: prev.currentDate,
        };
        const archivedTasks = prev.archivedTasks.filter((t) => t.id !== taskId);
        const tasks = [restored, ...prev.tasks].sort((a, b) => a.categoryId - b.categoryId || b.id - a.id);
        set({ tasks, archivedTasks, ...deriveTaskViews(tasks, prev.currentDate) });

        await runWithRollback(
          () =>
            set({
              tasks: prev.tasks,
              archivedTasks: prev.archivedTasks,
              todayTasks: prev.todayTasks,
              suggestedTasks: prev.suggestedTasks,
            }),
          async () => {
            await repo.unarchiveTask(taskId);
            await refreshSettlements();
          },
          "恢复任务失败，已恢复"
        );
      },

      loadSettlementHistory: async (periodType, limit = 30) => {
        if (settlementTimer !== null) {
          await refreshSettlements();
        }
        const settlementHistory = await repo.getSettlementHistory(periodType, limit);
        set({ settlementHistory });
      },
    };
  };
