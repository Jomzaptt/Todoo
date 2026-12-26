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

type SetTodoState = (partial: Partial<TodoState> | ((state: TodoState) => Partial<TodoState>)) => void;
type GetTodoState = () => TodoState;

const emptySettlement: SettlementData = { total: 0, completed: 0, completionRate: 0 };

export const createTodoStoreSlice =
  (repo: TodoRepository) =>
  (set: SetTodoState, get: GetTodoState): TodoState => {
    const sync = async (withSettlement = true) => {
      if (withSettlement) {
        await repo.updateSettlementSnapshots(get().currentDate);
      }
      await get().refresh({ silent: true });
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

      refresh: async (options) => {
        if (!options?.silent) {
          set({ loading: true });
        }
        const currentDate = todayKey();
        const [
          categories,
          tasks,
          todayTasks,
          archivedTasks,
          dailySettlement,
          weeklySettlement,
          monthlySettlement,
        ] = await Promise.all([
          repo.getCategories(),
          repo.getActiveTasks(),
          repo.getTodayVisibleTasks(currentDate),
          repo.getArchivedTasks(),
          repo.getSettlement("day", currentDate),
          repo.getSettlement("week", getWeekKey(currentDate)),
          repo.getSettlement("month", getMonthKey(currentDate)),
        ]);
        const suggestedTasks = sortBySuggestion(
          todayTasks.filter((t) => !t.isStriked),
          currentDate
        );
        set({
          loading: false,
          currentDate,
          categories,
          tasks,
          todayTasks,
          suggestedTasks,
          archivedTasks,
          dailySettlement,
          weeklySettlement,
          monthlySettlement,
        });
      },

      addCategory: async (name) => {
        await repo.createCategory(name);
        await sync(false);
      },

      renameCategory: async (categoryId, name) => {
        await repo.updateCategory(categoryId, name);
        await sync(false);
      },

      removeCategory: async (categoryId) => {
        await repo.deleteCategory(categoryId);
        await sync();
      },

      reorderCategory: async (categoryId, direction) => {
        await repo.moveCategory(categoryId, direction);
        await sync(false);
      },

      addTask: async (payload) => {
        await repo.createTask(payload);
        await sync();
      },

      saveTask: async (taskId, patch) => {
        await repo.updateTask(taskId, patch);
        await sync();
      },

      setTaskProgress: async (taskId, progress) => {
        await repo.updateTask(taskId, { progress });
        await sync();
      },

      toggleStrike: async (taskId, isStriked) => {
        if (isStriked) {
          await repo.unstrikeTask(taskId);
        } else {
          await repo.strikeTask(taskId, get().currentDate);
        }
        await sync();
      },

      deleteTask: async (taskId) => {
        await repo.deleteTask(taskId);
        await sync();
      },

      unarchiveTask: async (taskId) => {
        await repo.unarchiveTask(taskId);
        await sync();
      },

      loadSettlementHistory: async (periodType, limit = 30) => {
        const settlementHistory = await repo.getSettlementHistory(periodType, limit);
        set({ settlementHistory });
      },
    };
  };
