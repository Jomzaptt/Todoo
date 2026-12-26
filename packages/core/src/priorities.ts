import { colors } from "./theme";
import type { ImportanceLevel, Quadrant, Task, UrgencyLevel } from "./types";
import { daysUntil } from "./date";

export const importanceLabelMap: Record<ImportanceLevel, string> = {
  important: "重要任务",
  secondary: "次要任务",
  minor: "不重要任务",
  optional: "可选任务",
};

export const importanceColorMap: Record<ImportanceLevel, string> = {
  important: colors.important,
  secondary: colors.secondary,
  minor: colors.minor,
  optional: colors.optional,
};

export const urgencyColorMap: Record<UrgencyLevel, string> = {
  urgent: colors.urgent,
  soon: colors.soon,
  normal: colors.normal,
  relaxed: colors.relaxed,
};

export const urgencyLabelMap: Record<UrgencyLevel, string> = {
  urgent: "紧急",
  soon: "较急",
  normal: "正常",
  relaxed: "宽松",
};

export const quadrantColorMap: Record<Quadrant, string> = {
  Q1: colors.q1,
  Q2: colors.q2,
  Q3: colors.q3,
  Q4: colors.q4,
};

export const quadrantLabelMap: Record<Quadrant, string> = {
  Q1: "重要且紧急",
  Q2: "重要不紧急",
  Q3: "不重要但紧急",
  Q4: "不重要不紧急",
};

const quadrantPriority: Record<Quadrant, number> = { Q1: 1, Q2: 2, Q3: 3, Q4: 4 };

const urgencyFromDays = (dueIn: number): UrgencyLevel =>
  dueIn <= 1 ? "urgent" : dueIn <= 3 ? "soon" : dueIn <= 7 ? "normal" : "relaxed";

const quadrantFrom = (importanceLevel: ImportanceLevel, dueIn: number): Quadrant => {
  const isImportant = importanceLevel === "important" || importanceLevel === "secondary";
  const isUrgent = dueIn <= 3;
  if (isImportant) return isUrgent ? "Q1" : "Q2";
  return isUrgent ? "Q3" : "Q4";
};

export const getUrgency = (task: Task, currentDate: string): UrgencyLevel =>
  urgencyFromDays(daysUntil(task.deadline, currentDate));

export const getQuadrant = (task: Task, currentDate: string): Quadrant =>
  quadrantFrom(task.importanceLevel, daysUntil(task.deadline, currentDate));

export const sortBySuggestion = <T extends Task>(tasks: T[], currentDate: string): T[] =>
  tasks
    .map((task) => {
      const dueIn = daysUntil(task.deadline, currentDate);
      return { task, q: quadrantPriority[quadrantFrom(task.importanceLevel, dueIn)], dueIn };
    })
    .sort((a, b) => a.q - b.q || a.dueIn - b.dueIn || a.task.progress - b.task.progress)
    .map((entry) => entry.task);
