import dayjs from "dayjs";

export const dateFormat = "YYYY-MM-DD";

export const todayKey = (): string => dayjs().format(dateFormat);

export const getWeekKey = (inputDate: string): string => {
  const d = dayjs(inputDate);
  return `${d.year()}-W${d.startOf("week").format("MMDD")}`;
};

export const getMonthKey = (inputDate: string): string =>
  dayjs(inputDate).format("YYYY-MM");

export const daysUntil = (deadline: string | null, fromDate: string): number => {
  if (!deadline) {
    return 9999;
  }
  return dayjs(deadline).startOf("day").diff(dayjs(fromDate).startOf("day"), "day");
};

export const formatDateLocal = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const isOverdue = (deadline: string | null, currentDate: string): boolean => {
  if (!deadline) return false;
  return daysUntil(deadline, currentDate) < 0;
};

export const getOverdueDays = (deadline: string | null, currentDate: string): number => {
  if (!deadline) return 0;
  const days = daysUntil(deadline, currentDate);
  return days < 0 ? Math.abs(days) : 0;
};
