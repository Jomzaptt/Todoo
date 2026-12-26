import dayjs from "dayjs";
import { ClipboardList } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import Chip from "../components/Chip";
import TaskCard from "../components/TaskCard";
import { getOverdueDays, type TaskWithCategory } from "../core";
import type { ScreenKey } from "../hooks/useHashRoute";
import { useTodoStore } from "../store/useTodoStore";
import styles from "./TodayScreen.module.css";

interface Props {
  onNavigate: (screen: ScreenKey) => void;
}

const WEEKDAYS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"] as const;
const RING_RADIUS = 24;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export default function TodayScreen({ onNavigate }: Props) {
  const todayTasks = useTodoStore((s) => s.todayTasks);
  const categories = useTodoStore((s) => s.categories);
  const currentDate = useTodoStore((s) => s.currentDate);
  const [filterCategoryId, setFilterCategoryId] = useState<number | null>(null);

  const dateInfo = useMemo(() => {
    const d = dayjs(currentDate);
    return {
      year: d.year(),
      dateLabel: `${d.month() + 1}月${d.date()}日`,
      weekday: WEEKDAYS[d.day()],
    };
  }, [currentDate]);

  const chipCategories = useMemo(() => {
    const usedIds = new Set<number>();
    for (const task of todayTasks) usedIds.add(task.categoryId);
    return categories.filter((c) => usedIds.has(c.id));
  }, [todayTasks, categories]);

  useEffect(() => {
    if (filterCategoryId !== null && !chipCategories.some((c) => c.id === filterCategoryId)) {
      setFilterCategoryId(null);
    }
  }, [chipCategories, filterCategoryId]);

  const { completedCount, overdueCount } = useMemo(() => {
    let completed = 0;
    let overdue = 0;
    for (const task of todayTasks) {
      if (task.isStriked) {
        completed++;
      } else if (getOverdueDays(task.deadline, currentDate) > 0) {
        overdue++;
      }
    }
    return { completedCount: completed, overdueCount: overdue };
  }, [todayTasks, currentDate]);

  const grouped = useMemo(() => {
    const categoryById = new Map(categories.map((c) => [c.id, c]));
    const groups = new Map<
      number,
      { name: string; tasks: TaskWithCategory[]; sortOrder: number; hasOverdue: boolean }
    >();
    for (const task of todayTasks) {
      if (filterCategoryId !== null && task.categoryId !== filterCategoryId) continue;
      let group = groups.get(task.categoryId);
      if (!group) {
        const cat = categoryById.get(task.categoryId);
        group = {
          name: cat?.name ?? "未分类",
          tasks: [],
          sortOrder: cat?.sortOrder ?? 9999,
          hasOverdue: false,
        };
        groups.set(task.categoryId, group);
      }
      group.tasks.push(task);
      if (!task.isStriked && getOverdueDays(task.deadline, currentDate) > 0) {
        group.hasOverdue = true;
      }
    }
    for (const group of groups.values()) {
      group.tasks.sort((a, b) => Number(a.isStriked) - Number(b.isStriked));
    }
    return Array.from(groups.entries()).sort(([, a], [, b]) => {
      if (a.hasOverdue !== b.hasOverdue) return a.hasOverdue ? -1 : 1;
      return a.sortOrder - b.sortOrder;
    });
  }, [todayTasks, filterCategoryId, categories, currentDate]);

  const totalCount = todayTasks.length;
  const ratio = totalCount > 0 ? completedCount / totalCount : 0;
  const allDone = totalCount > 0 && completedCount === totalCount;
  const ringOffset = RING_CIRCUMFERENCE * (1 - ratio);

  return (
    <div className={styles.container}>
      <header className={styles.hero}>
        <div className={styles.heroLeft}>
          <span className={styles.eyebrow}>{dateInfo.year} · TODAY</span>
          <div className={styles.dateRow}>
            <h1 className={styles.heading}>{dateInfo.dateLabel}</h1>
            <span className={styles.weekday}>{dateInfo.weekday}</span>
          </div>
          <div className="dna-dash" aria-hidden="true" />
          {overdueCount > 0 && <p className={styles.overdueNote}>逾期 {overdueCount} 项待处理</p>}
        </div>

        <div
          className={styles.ringWrap}
          role="progressbar"
          aria-label="今日完成进度"
          aria-valuenow={completedCount}
          aria-valuemin={0}
          aria-valuemax={totalCount}
        >
          <svg className={styles.ringSvg} width="58" height="58" viewBox="0 0 58 58" aria-hidden="true">
            <circle className={styles.ringTrack} cx="29" cy="29" r={RING_RADIUS} />
            <circle
              className={`${styles.ringProgress} ${allDone ? styles.ringDone : ""}`}
              cx="29"
              cy="29"
              r={RING_RADIUS}
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={ringOffset}
            />
          </svg>
          <span className={`${styles.ringText} ${allDone ? styles.ringTextDone : ""}`}>
            {completedCount}/{totalCount}
          </span>
        </div>
      </header>

      {chipCategories.length > 0 && (
        <fieldset className={styles.chips} aria-label="按分类筛选今日任务">
          <Chip active={filterCategoryId === null} onClick={() => setFilterCategoryId(null)}>
            全部
          </Chip>
          {chipCategories.map((cat) => (
            <Chip
              key={cat.id}
              active={filterCategoryId === cat.id}
              onClick={() => setFilterCategoryId(cat.id)}
            >
              {cat.name}
            </Chip>
          ))}
        </fieldset>
      )}

      {grouped.length === 0 ? (
        <div className={`dna-frame dna-cut-md ${styles.emptyFrame}`}>
          <div className={`dna-frame-inner dna-cut-md ${styles.empty}`}>
            <ClipboardList size={30} strokeWidth={1.5} className={styles.emptyIcon} aria-hidden="true" />
            <span className={styles.emptyText}>今日无待办。</span>
            <button type="button" className={styles.emptyAction} onClick={() => onNavigate("categories")}>
              新建任务
            </button>
          </div>
        </div>
      ) : (
        grouped.map(([categoryId, group]) => (
          <section key={categoryId} className={styles.group}>
            <div className={styles.groupHeader}>
              <span className={styles.groupName}>{group.name}</span>
              <span className={styles.groupCount}>{String(group.tasks.length).padStart(2, "0")}</span>
              {group.hasOverdue && <span className={styles.overdueDot} aria-hidden="true" />}
            </div>
            <div className="dna-frame dna-cut-md">
              <div className={`dna-frame-inner dna-cut-md ${styles.slabInner}`}>
                {group.tasks.map((task) => (
                  <TaskCard key={task.id} task={task} />
                ))}
              </div>
            </div>
          </section>
        ))
      )}
    </div>
  );
}
