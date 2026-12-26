export type ImportanceLevel = "important" | "secondary" | "minor" | "optional";

export type UrgencyLevel = "urgent" | "soon" | "normal" | "relaxed";

export type Quadrant = "Q1" | "Q2" | "Q3" | "Q4";

export type PeriodType = "day" | "week" | "month";

export interface Category {
  id: number;
  name: string;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: number;
  categoryId: number;
  title: string;
  note: string;
  deadline: string | null;
  importanceLevel: ImportanceLevel;
  progress: number;
  isStriked: boolean;
  isArchived: boolean;
  strikedDate: string | null;
  createdAt: string;
  updatedAt: string;
  lastActiveDate: string;
}

export interface TaskWithCategory extends Task {
  categoryName: string;
}

export interface SettlementData {
  total: number;
  completed: number;
  completionRate: number;
}

export interface SettlementSnapshot extends SettlementData {
  periodType: PeriodType;
  periodKey: string;
  createdAt: string;
}

export interface CreateTaskParams {
  categoryId: number;
  title: string;
  note?: string;
  deadline?: string | null;
  importanceLevel?: ImportanceLevel;
}

export type UpdateTaskPatch = Partial<
  Pick<Task, "title" | "note" | "deadline" | "importanceLevel" | "progress">
>;

export interface TodoRepository {
  initDatabase(): Promise<void>;
  getMeta(key: string): Promise<string | null>;
  setMeta(key: string, value: string): Promise<void>;
  getCategories(): Promise<Category[]>;
  createCategory(name: string): Promise<void>;
  updateCategory(categoryId: number, name: string): Promise<void>;
  deleteCategory(categoryId: number): Promise<void>;
  moveCategory(categoryId: number, direction: "up" | "down"): Promise<void>;
  createTask(params: CreateTaskParams): Promise<void>;
  updateTask(taskId: number, patch: UpdateTaskPatch): Promise<void>;
  strikeTask(taskId: number, date: string): Promise<void>;
  unstrikeTask(taskId: number): Promise<void>;
  unarchiveTask(taskId: number): Promise<void>;
  deleteTask(taskId: number): Promise<void>;
  getActiveTasks(): Promise<TaskWithCategory[]>;
  getTodayVisibleTasks(date: string): Promise<TaskWithCategory[]>;
  getArchivedTasks(): Promise<TaskWithCategory[]>;
  runDailyRollover(date: string): Promise<void>;
  updateSettlementSnapshots(date: string): Promise<void>;
  getSettlement(periodType: PeriodType, periodKey: string): Promise<SettlementData>;
  getSettlementHistory(periodType: PeriodType, limit?: number): Promise<SettlementSnapshot[]>;
}
