export type ImportanceLevel = "important" | "secondary" | "minor" | "optional";

export type UrgencyLevel = "urgent" | "soon" | "normal" | "relaxed";

export type Quadrant = "Q1" | "Q2" | "Q3" | "Q4";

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
  periodType: "day" | "week" | "month";
  periodKey: string;
  createdAt: string;
}
