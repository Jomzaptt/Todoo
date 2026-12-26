import { useState, useMemo } from 'react';
import { useTodoStore } from '../store/useTodoStore';
import TaskCard from '../components/TaskCard';
import { getOverdueDays } from '../utils/date';
import styles from './TodayScreen.module.css';

export default function TodayScreen() {
  const todayTasks = useTodoStore((s) => s.todayTasks);
  const categories = useTodoStore((s) => s.categories);
  const currentDate = useTodoStore((s) => s.currentDate);
  const [filterCategoryId, setFilterCategoryId] = useState<number | null>(null);

  const filteredTasks = useMemo(() => {
    if (filterCategoryId === null) return todayTasks;
    return todayTasks.filter((t) => t.categoryId === filterCategoryId);
  }, [todayTasks, filterCategoryId]);

  // Group by category
  const grouped = useMemo(() => {
    const map = new Map<number, { name: string; tasks: typeof filteredTasks; sortOrder: number }>();
    for (const task of filteredTasks) {
      if (!map.has(task.categoryId)) {
        const cat = categories.find((c) => c.id === task.categoryId);
        map.set(task.categoryId, { name: cat?.name ?? '未分类', tasks: [], sortOrder: cat?.sortOrder ?? 9999 });
      }
      map.get(task.categoryId)!.tasks.push(task);
    }
    // Sort groups by category sortOrder, with overdue groups first
    return Array.from(map.entries())
      .sort(([, a], [, b]) => {
        const aHasOverdue = a.tasks.some((t) => getOverdueDays(t.deadline, currentDate) > 0);
        const bHasOverdue = b.tasks.some((t) => getOverdueDays(t.deadline, currentDate) > 0);
        if (aHasOverdue && !bHasOverdue) return -1;
        if (!aHasOverdue && bHasOverdue) return 1;
        return a.sortOrder - b.sortOrder;
      });
  }, [filteredTasks, categories, currentDate]);

  const completedCount = todayTasks.filter((t) => t.isStriked).length;
  const overdueCount = todayTasks.filter((t) => !t.isStriked && getOverdueDays(t.deadline, currentDate) > 0).length;

  // Generate category chips from tasks
  const usedCategoryIds = new Set(todayTasks.map((t) => t.categoryId));
  const chipCategories = categories.filter((c) => usedCategoryIds.has(c.id));

  return (
    <div className={styles.container}>
      <h1 className={styles.heading}>今日任务</h1>

      {/* Stats bar */}
      <div className={styles.stats}>
        <span>已完成 {completedCount} / {todayTasks.length} 个任务</span>
        {overdueCount > 0 && <span className={styles.overdue}> — 逾期 {overdueCount} 个</span>}
      </div>

      {/* Category filter chips */}
      {chipCategories.length > 0 && (
        <div className={styles.chips}>
          <button
            className={`${styles.chip} ${filterCategoryId === null ? styles.chipActive : ''}`}
            onClick={() => setFilterCategoryId(null)}
          >
            全部
          </button>
          {chipCategories.map((cat) => (
            <button
              key={cat.id}
              className={`${styles.chip} ${filterCategoryId === cat.id ? styles.chipActive : ''}`}
              onClick={() => setFilterCategoryId(cat.id)}
            >
              {cat.name}
            </button>
          ))}
        </div>
      )}

      {/* Task list */}
      {filteredTasks.length === 0 ? (
        <div className={styles.empty}>暂无今日任务，去「任务」页创建吧</div>
      ) : (
        grouped.map(([categoryId, group]) => (
          <div key={categoryId} className={styles.group}>
            <div className={styles.groupHeader}>
              <span className={styles.groupName}>{group.name}</span>
              <span className={styles.groupCount}>{group.tasks.length}</span>
            </div>
            {group.tasks.map((task) => (
              <TaskCard key={task.id} task={task} />
            ))}
          </div>
        ))
      )}
    </div>
  );
}
