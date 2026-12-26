import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createStore } from "zustand/vanilla";
import { createTodoStoreSlice, deriveTaskViews, type TodoState } from "../store";
import type { Category, PeriodType, SettlementSnapshot, TaskWithCategory, TodoRepository } from "../types";

function createMockRepo(seed?: {
  categories?: Category[];
  tasks?: TaskWithCategory[];
  archivedTasks?: TaskWithCategory[];
  meta?: Record<string, string>;
}) {
  const meta = new Map<string, string>(Object.entries(seed?.meta ?? {}));
  let categories: Category[] = seed?.categories ? [...seed.categories] : [];
  let tasks: TaskWithCategory[] = seed?.tasks ? [...seed.tasks] : [];
  let archivedTasks: TaskWithCategory[] = seed?.archivedTasks ? [...seed.archivedTasks] : [];
  let nextCatId = 100;
  let nextTaskId = 100;

  const repo: TodoRepository = {
    initDatabase: vi.fn(async () => {}),
    getMeta: vi.fn(async (key) => meta.get(key) ?? null),
    setMeta: vi.fn(async (key, value) => {
      meta.set(key, value);
    }),
    getCategories: vi.fn(async () => [...categories]),
    createCategory: vi.fn(async (name) => {
      const now = new Date().toISOString();
      categories.push({
        id: nextCatId++,
        name,
        sortOrder: categories.length + 1,
        createdAt: now,
        updatedAt: now,
      });
    }),
    updateCategory: vi.fn(async (id, name) => {
      categories = categories.map((c) => (c.id === id ? { ...c, name } : c));
      tasks = tasks.map((t) => (t.categoryId === id ? { ...t, categoryName: name } : t));
    }),
    deleteCategory: vi.fn(async (id) => {
      categories = categories.filter((c) => c.id !== id);
      tasks = tasks.filter((t) => t.categoryId !== id);
      archivedTasks = archivedTasks.filter((t) => t.categoryId !== id);
    }),
    moveCategory: vi.fn(async () => {}),
    createTask: vi.fn(async (params) => {
      const cat = categories.find((c) => c.id === params.categoryId);
      const now = new Date().toISOString();
      tasks.unshift({
        id: nextTaskId++,
        categoryId: params.categoryId,
        categoryName: cat?.name ?? "未分类",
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
        lastActiveDate: "2026-05-10",
      });
    }),
    updateTask: vi.fn(async (id, patch) => {
      tasks = tasks.map((t) => (t.id === id ? { ...t, ...patch } : t));
    }),
    strikeTask: vi.fn(async (id, date) => {
      tasks = tasks.map((t) =>
        t.id === id ? { ...t, isStriked: true, progress: 100, strikedDate: date } : t
      );
    }),
    unstrikeTask: vi.fn(async (id) => {
      tasks = tasks.map((t) => (t.id === id ? { ...t, isStriked: false, strikedDate: null } : t));
    }),
    unarchiveTask: vi.fn(async (id) => {
      const target = archivedTasks.find((t) => t.id === id);
      if (target) {
        archivedTasks = archivedTasks.filter((t) => t.id !== id);
        tasks.unshift({ ...target, isArchived: false, isStriked: false, strikedDate: null });
      }
    }),
    deleteTask: vi.fn(async (id) => {
      tasks = tasks.filter((t) => t.id !== id);
      archivedTasks = archivedTasks.filter((t) => t.id !== id);
    }),
    getActiveTasks: vi.fn(async () => [...tasks]),
    getTodayVisibleTasks: vi.fn(async () => [...tasks]),
    getArchivedTasks: vi.fn(async () => [...archivedTasks]),
    runDailyRollover: vi.fn(async () => {}),
    updateSettlementSnapshots: vi.fn(async () => {}),
    getSettlement: vi.fn(async () => {
      const total = tasks.length;
      const completed = tasks.filter((t) => t.isStriked).length;
      return { total, completed, completionRate: total ? Number(((completed / total) * 100).toFixed(1)) : 0 };
    }),
    getSettlementHistory: vi.fn(
      async (periodType: PeriodType): Promise<SettlementSnapshot[]> => [
        { periodType, periodKey: "2026-05-10", total: 2, completed: 1, completionRate: 50, createdAt: "" },
      ]
    ),
  };

  return repo;
}

const sampleCategory: Category = {
  id: 1,
  name: "工作",
  sortOrder: 1,
  createdAt: "2026-05-01T00:00:00.000Z",
  updatedAt: "2026-05-01T00:00:00.000Z",
};

const sampleTask = (overrides: Partial<TaskWithCategory> = {}): TaskWithCategory => ({
  id: 10,
  categoryId: 1,
  categoryName: "工作",
  title: "完成接口联调",
  note: "",
  deadline: "2026-05-11",
  importanceLevel: "important",
  progress: 40,
  isStriked: false,
  isArchived: false,
  strikedDate: null,
  createdAt: "2026-05-01T00:00:00.000Z",
  updatedAt: "2026-05-01T00:00:00.000Z",
  lastActiveDate: "2026-05-10",
  ...overrides,
});

describe("todo store", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-10T10:00:00"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("derives todayTasks and suggestedTasks without extra queries", () => {
    const t1 = sampleTask({ id: 1, isStriked: false });
    const t2 = sampleTask({ id: 2, isStriked: true, strikedDate: "2026-05-10", progress: 100 });
    const t3 = sampleTask({ id: 3, isStriked: true, strikedDate: "2026-05-09", progress: 100 });
    const t4 = sampleTask({ id: 4, isArchived: true });

    const { todayTasks, suggestedTasks } = deriveTaskViews([t1, t2, t3, t4], "2026-05-10");
    expect(todayTasks.map((t) => t.id)).toEqual([2, 1]);
    expect(suggestedTasks.map((t) => t.id)).toEqual([1]);
  });

  it("optimistically saves title without touching settlements", async () => {
    const repo = createMockRepo({ categories: [sampleCategory], tasks: [sampleTask()] });
    const store = createStore<TodoState>(createTodoStoreSlice(repo));
    await store.getState().initialize();

    vi.mocked(repo.updateSettlementSnapshots).mockClear();
    vi.mocked(repo.getActiveTasks).mockClear();

    const promise = store.getState().saveTask(10, { title: "更新后的标题" });
    expect(store.getState().tasks[0].title).toBe("更新后的标题");
    expect(store.getState().todayTasks[0].title).toBe("更新后的标题");
    await promise;

    expect(repo.updateTask).toHaveBeenCalledWith(10, { title: "更新后的标题" });
    expect(repo.updateSettlementSnapshots).not.toHaveBeenCalled();
    expect(repo.getActiveTasks).not.toHaveBeenCalled();
  });

  it("debounces settlement snapshot writes for rapid progress updates", async () => {
    const repo = createMockRepo({ categories: [sampleCategory], tasks: [sampleTask()] });
    const store = createStore<TodoState>(createTodoStoreSlice(repo, { settlementDebounceMs: 300 }));
    await store.getState().initialize();
    vi.mocked(repo.updateSettlementSnapshots).mockClear();

    await store.getState().setTaskProgress(10, 60);
    await store.getState().setTaskProgress(10, 80);
    await store.getState().setTaskProgress(10, 100);

    expect(store.getState().tasks[0].progress).toBe(100);
    expect(repo.updateSettlementSnapshots).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(350);
    expect(repo.updateSettlementSnapshots).toHaveBeenCalledTimes(1);
  });

  it("rolls back optimistic update and triggers onError on persistence failure", async () => {
    const onError = vi.fn();
    const repo = createMockRepo({ categories: [sampleCategory], tasks: [sampleTask()] });
    const store = createStore<TodoState>(createTodoStoreSlice(repo, { onError }));
    await store.getState().initialize();

    vi.mocked(repo.updateTask).mockRejectedValueOnce(new Error("disk full"));
    await store.getState().saveTask(10, { title: "会失败的修改" });

    expect(store.getState().tasks[0].title).toBe("完成接口联调");
    expect(store.getState().todayTasks[0].title).toBe("完成接口联调");
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it("runs daily rollover automatically when date crosses midnight", async () => {
    const repo = createMockRepo({ categories: [sampleCategory], tasks: [sampleTask()] });
    const store = createStore<TodoState>(createTodoStoreSlice(repo));
    await store.getState().initialize();

    vi.mocked(repo.runDailyRollover).mockClear();
    await store.getState().checkDateRollover();
    expect(repo.runDailyRollover).not.toHaveBeenCalled();

    vi.setSystemTime(new Date("2026-05-11T00:01:00"));
    await store.getState().checkDateRollover();
    expect(repo.runDailyRollover).toHaveBeenCalledWith("2026-05-11");
    expect(store.getState().currentDate).toBe("2026-05-11");
  });
});
