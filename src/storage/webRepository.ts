import {
  type Category,
  formatDateLocal,
  getMonthDateRange,
  getMonthKey,
  getWeekDateRange,
  getWeekKey,
  type PeriodType,
  type SettlementSnapshot,
  type Task,
  type TaskWithCategory,
  type TodoRepository,
  todayKey,
} from "../core";

const STORAGE_KEY = "todoo-web-db";

interface DailyStateRow {
  taskId: number;
  date: string;
  progressSnapshot: number;
  isCompletedToday: number;
  isVisibleToday: number;
}

interface WebState {
  appMeta: Record<string, string>;
  categories: Category[];
  tasks: Task[];
  taskDailyState: DailyStateRow[];
  settlementSnapshots: SettlementSnapshot[];
  nextCategoryId: number;
  nextTaskId: number;
}

const emptyState = (): WebState => ({
  appMeta: {},
  categories: [],
  tasks: [],
  taskDailyState: [],
  settlementSnapshots: [],
  nextCategoryId: 1,
  nextTaskId: 1,
});

const load = (): WebState => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...emptyState(), ...JSON.parse(raw) } : emptyState();
  } catch {
    return emptyState();
  }
};

const save = (state: WebState): void => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
};

const attachCategories = (tasks: Task[], categories: Category[]): TaskWithCategory[] => {
  const map = new Map(categories.map((c) => [c.id, c.name]));
  return tasks.map((t) => ({ ...t, categoryName: map.get(t.categoryId) ?? "未分类" }));
};

const syncDaily = (state: WebState, date: string): void => {
  const rows = state.tasks.map((t) => ({
    taskId: t.id,
    date,
    progressSnapshot: t.progress,
    isCompletedToday: t.isStriked && t.strikedDate === date ? 1 : 0,
    isVisibleToday: t.isArchived || (t.isStriked && t.strikedDate && t.strikedDate !== date) ? 0 : 1,
  }));
  state.taskDailyState = [...state.taskDailyState.filter((r) => r.date !== date), ...rows];
};

const upsertSnapshot = (state: WebState, periodType: PeriodType, periodKey: string, date: string): void => {
  const range =
    periodType === "week" ? getWeekDateRange(date) : periodType === "month" ? getMonthDateRange(date) : null;
  const rows = range
    ? state.taskDailyState.filter((r) => r.date >= range.start && r.date <= range.end)
    : state.taskDailyState.filter((r) => r.date === date);

  let total = 0;
  let completed = 0;
  if (periodType === "day") {
    for (const r of rows) {
      if (r.isVisibleToday) {
        total++;
        completed += r.isCompletedToday;
      }
    }
  } else {
    const visible = new Set<number>();
    const done = new Set<number>();
    for (const r of rows) {
      if (r.isVisibleToday) {
        visible.add(r.taskId);
        if (r.isCompletedToday) done.add(r.taskId);
      }
    }
    total = visible.size;
    completed = done.size;
  }

  const completionRate = total === 0 ? 0 : Number(((completed / total) * 100).toFixed(1));
  state.settlementSnapshots = [
    ...state.settlementSnapshots.filter((s) => !(s.periodType === periodType && s.periodKey === periodKey)),
    { periodType, periodKey, total, completed, completionRate, createdAt: new Date().toISOString() },
  ];
};

export const createWebRepository = (): TodoRepository => ({
  initDatabase: async () => {},
  getMeta: async (key) => load().appMeta[key] ?? null,
  setMeta: async (key, value) => {
    const s = load();
    s.appMeta[key] = value;
    save(s);
  },
  getCategories: async () => [...load().categories].sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id),
  createCategory: async (name) => {
    const s = load();
    const now = new Date().toISOString();
    const maxOrder = s.categories.reduce((m, c) => Math.max(m, c.sortOrder), 0);
    s.categories.push({
      id: s.nextCategoryId++,
      name,
      sortOrder: maxOrder + 1,
      createdAt: now,
      updatedAt: now,
    });
    save(s);
  },
  updateCategory: async (categoryId, name) => {
    const s = load();
    const cat = s.categories.find((c) => c.id === categoryId);
    if (cat) {
      cat.name = name;
      cat.updatedAt = new Date().toISOString();
      save(s);
    }
  },
  deleteCategory: async (categoryId) => {
    const s = load();
    const deletedIds = new Set(s.tasks.filter((t) => t.categoryId === categoryId).map((t) => t.id));
    s.categories = s.categories.filter((c) => c.id !== categoryId);
    s.tasks = s.tasks.filter((t) => t.categoryId !== categoryId);
    s.taskDailyState = s.taskDailyState.filter((r) => !deletedIds.has(r.taskId));
    save(s);
  },
  moveCategory: async (categoryId, direction) => {
    const s = load();
    s.categories.sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);
    const idx = s.categories.findIndex((c) => c.id === categoryId);
    const targetIdx = direction === "up" ? idx - 1 : idx + 1;
    if (idx === -1 || targetIdx < 0 || targetIdx >= s.categories.length) return;
    const tmp = s.categories[idx].sortOrder;
    s.categories[idx].sortOrder = s.categories[targetIdx].sortOrder;
    s.categories[targetIdx].sortOrder = tmp;
    save(s);
  },
  createTask: async (params) => {
    const s = load();
    const now = new Date().toISOString();
    s.tasks.push({
      id: s.nextTaskId++,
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
    save(s);
  },
  updateTask: async (taskId, patch) => {
    const s = load();
    const t = s.tasks.find((item) => item.id === taskId);
    if (!t) return;
    const nextProgress =
      patch.progress !== undefined ? Math.max(0, Math.min(100, Math.round(patch.progress))) : t.progress;
    const shouldUnstrike = patch.progress !== undefined && nextProgress < 100 && t.isStriked;
    Object.assign(t, patch, {
      progress: nextProgress,
      isStriked: shouldUnstrike ? false : t.isStriked,
      strikedDate: shouldUnstrike ? null : t.strikedDate,
      updatedAt: new Date().toISOString(),
      lastActiveDate: todayKey(),
    });
    save(s);
  },
  strikeTask: async (taskId, date) => {
    const s = load();
    const t = s.tasks.find((item) => item.id === taskId);
    if (t) {
      Object.assign(t, {
        isStriked: true,
        isArchived: false,
        progress: 100,
        strikedDate: date,
        updatedAt: new Date().toISOString(),
      });
      save(s);
    }
  },
  unstrikeTask: async (taskId) => {
    const s = load();
    const t = s.tasks.find((item) => item.id === taskId);
    if (t) {
      Object.assign(t, { isStriked: false, strikedDate: null, updatedAt: new Date().toISOString() });
      save(s);
    }
  },
  unarchiveTask: async (taskId) => {
    const s = load();
    const t = s.tasks.find((item) => item.id === taskId);
    if (t) {
      Object.assign(t, {
        isArchived: false,
        isStriked: false,
        strikedDate: null,
        updatedAt: new Date().toISOString(),
        lastActiveDate: todayKey(),
      });
      save(s);
    }
  },
  deleteTask: async (taskId) => {
    const s = load();
    s.tasks = s.tasks.filter((t) => t.id !== taskId);
    s.taskDailyState = s.taskDailyState.filter((r) => r.taskId !== taskId);
    save(s);
  },
  getActiveTasks: async () => {
    const s = load();
    return attachCategories(
      s.tasks.filter((t) => !t.isArchived).sort((a, b) => a.categoryId - b.categoryId || b.id - a.id),
      s.categories
    );
  },
  getTodayVisibleTasks: async (date) => {
    const s = load();
    return attachCategories(
      s.tasks
        .filter((t) => !t.isArchived && !(t.isStriked && t.strikedDate && t.strikedDate !== date))
        .sort((a, b) => b.id - a.id),
      s.categories
    );
  },
  getArchivedTasks: async () => {
    const s = load();
    return attachCategories(
      s.tasks
        .filter((t) => t.isArchived)
        .sort((a, b) => (b.strikedDate ?? "").localeCompare(a.strikedDate ?? "") || b.id - a.id),
      s.categories
    );
  },
  runDailyRollover: async (currentDate) => {
    const s = load();
    const d = new Date(`${currentDate}T00:00:00`);
    d.setDate(d.getDate() - 7);
    const cutoff = formatDateLocal(d);
    const weekStart = getWeekDateRange(currentDate).start;
    const monthStart = getMonthDateRange(currentDate).start;
    const stateCutoff = weekStart < monthStart ? weekStart : monthStart;
    for (const t of s.tasks) {
      if (t.isStriked && t.strikedDate && t.strikedDate !== currentDate) t.isArchived = true;
    }
    s.tasks = s.tasks.filter((t) => !(t.isArchived && t.strikedDate && t.strikedDate < cutoff));
    s.taskDailyState = s.taskDailyState.filter((r) => r.date >= stateCutoff);
    syncDaily(s, currentDate);
    save(s);
  },
  updateSettlementSnapshots: async (date) => {
    const s = load();
    syncDaily(s, date);
    upsertSnapshot(s, "day", date, date);
    upsertSnapshot(s, "week", getWeekKey(date), date);
    upsertSnapshot(s, "month", getMonthKey(date), date);
    save(s);
  },
  getSettlement: async (periodType, periodKey) => {
    const found = load().settlementSnapshots.find(
      (s) => s.periodType === periodType && s.periodKey === periodKey
    );
    return found
      ? { total: found.total, completed: found.completed, completionRate: found.completionRate }
      : { total: 0, completed: 0, completionRate: 0 };
  },
  getSettlementHistory: async (periodType, limit = 30) =>
    load()
      .settlementSnapshots.filter((s) => s.periodType === periodType)
      .sort((a, b) => b.periodKey.localeCompare(a.periodKey))
      .slice(0, limit),
});
