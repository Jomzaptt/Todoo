import { colors } from "../theme";
import { ImportanceLevel, Quadrant, Task, UrgencyLevel } from "../types";
import { daysUntil, isOverdue } from "./date";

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

export const getUrgency = (task: Task, currentDate: string): UrgencyLevel => {
  const dueIn = daysUntil(task.deadline, currentDate);
  if (dueIn <= 1) {
    return "urgent";
  }
  if (dueIn <= 3) {
    return "soon";
  }
  if (dueIn <= 7) {
    return "normal";
  }
  return "relaxed";
};

export const getQuadrant = (task: Task, currentDate: string): Quadrant => {
  const urgency = getUrgency(task, currentDate);
  const isImportant = task.importanceLevel === "important" || task.importanceLevel === "secondary";
  const isUrgent = urgency === "urgent" || urgency === "soon";

  if (isImportant && isUrgent) {
    return "Q1";
  }
  if (isImportant && !isUrgent) {
    return "Q2";
  }
  if (!isImportant && isUrgent) {
    return "Q3";
  }
  return "Q4";
};

export const sortBySuggestion = <T extends Task>(tasks: T[], currentDate: string): T[] => {
  const quadrantPriority: Record<Quadrant, number> = { Q1: 1, Q2: 2, Q3: 3, Q4: 4 };
  return [...tasks].sort((a, b) => {
    const qA = quadrantPriority[getQuadrant(a, currentDate)];
    const qB = quadrantPriority[getQuadrant(b, currentDate)];
    if (qA !== qB) {
      return qA - qB;
    }
    const overdueA = isOverdue(a.deadline, currentDate) ? 1 : 0;
    const overdueB = isOverdue(b.deadline, currentDate) ? 1 : 0;
    if (overdueA !== overdueB) {
      return overdueB - overdueA;
    }
    const dueA = daysUntil(a.deadline, currentDate);
    const dueB = daysUntil(b.deadline, currentDate);
    if (dueA !== dueB) {
      return dueA - dueB;
    }
    return a.progress - b.progress;
  });
};
