import dayjs from "dayjs";

export const dateFormat = "YYYY-MM-DD";

export const todayKey = (): string => dayjs().format(dateFormat);

export const getWeekKey = (inputDate: string): string => {
  const start = dayjs(inputDate).startOf("week");
  return `${start.year()}-W${start.format("MMDD")}`;
};

export const getMonthKey = (inputDate: string): string => dayjs(inputDate).format("YYYY-MM");

export const daysUntil = (deadline: string | null, fromDate: string): number =>
  deadline ? dayjs(deadline).startOf("day").diff(dayjs(fromDate).startOf("day"), "day") : 9999;

export const formatDateLocal = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

export const isOverdue = (deadline: string | null, currentDate: string): boolean =>
  deadline !== null && daysUntil(deadline, currentDate) < 0;

export const getOverdueDays = (deadline: string | null, currentDate: string): number => {
  if (!deadline) return 0;
  const days = daysUntil(deadline, currentDate);
  return days < 0 ? -days : 0;
};

export const getWeekDateRange = (date: string): { start: string; end: string } => {
  const base = new Date(`${date}T00:00:00`);
  const start = new Date(base);
  start.setDate(base.getDate() - base.getDay());
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  return { start: formatDateLocal(start), end: formatDateLocal(end) };
};

export const getMonthDateRange = (date: string): { start: string; end: string } => {
  const [year, month] = date.split("-").map(Number);
  return {
    start: formatDateLocal(new Date(year, month - 1, 1)),
    end: formatDateLocal(new Date(year, month, 0)),
  };
};
