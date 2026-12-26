import { useState, useMemo } from 'react';
import { useTodoStore } from '../store/useTodoStore';
import { getQuadrant, quadrantLabelMap, quadrantColorMap } from '../utils/priorities';
import { getOverdueDays } from '../utils/date';
import styles from './SuggestionsScreen.module.css';

export default function SuggestionsScreen() {
  const suggestedTasks = useTodoStore((s) => s.suggestedTasks);
  const currentDate = useTodoStore((s) => s.currentDate);
  const [filterQuadrant, setFilterQuadrant] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (!filterQuadrant) return suggestedTasks;
    return suggestedTasks.filter((t) => getQuadrant(t, currentDate) === filterQuadrant);
  }, [suggestedTasks, filterQuadrant, currentDate]);

  const quadrants = ['Q1', 'Q2', 'Q3', 'Q4'];

  return (
    <div className={styles.container}>
      <h1 className={styles.heading}>每日建议</h1>
      <p className={styles.subtitle}>按艾森豪威尔四象限排序，建议优先完成 Q1 任务</p>

      {/* Quadrant filter chips */}
      <div className={styles.chips}>
        <button
          className={`${styles.chip} ${filterQuadrant === null ? styles.chipActive : ''}`}
          onClick={() => setFilterQuadrant(null)}
        >
          全部
        </button>
        {quadrants.map((q) => (
          <button
            key={q}
            className={`${styles.chip} ${filterQuadrant === q ? styles.chipActive : ''}`}
            style={{
              borderColor: quadrantColorMap[q as keyof typeof quadrantColorMap],
              ...(filterQuadrant === q
                ? { background: quadrantColorMap[q as keyof typeof quadrantColorMap], color: '#fff' }
                : { color: quadrantColorMap[q as keyof typeof quadrantColorMap] }),
            }}
            onClick={() => setFilterQuadrant(q)}
          >
            {q} {quadrantLabelMap[q as keyof typeof quadrantLabelMap]}
          </button>
        ))}
      </div>

      {/* Task list */}
      {filtered.length === 0 ? (
        <div className={styles.empty}>
          {suggestedTasks.length === 0 ? '暂无待完成任务' : '该象限暂无任务'}
        </div>
      ) : (
        <div className={styles.list}>
          {filtered.map((task, index) => {
            const quadrant = getQuadrant(task, currentDate);
            const overdueDays = getOverdueDays(task.deadline, currentDate);

            return (
              <div key={task.id} className={styles.item}>
                <span className={styles.index}>建议 {index + 1}</span>
                <div className={styles.itemContent}>
                  <div className={styles.itemTitle}>
                    {task.title}
                    {overdueDays > 0 && (
                      <span className={`${styles.overdueTag} ${overdueDays > 3 ? styles.overdueCritical : ''}`}>
                        逾期 {overdueDays} 天
                      </span>
                    )}
                  </div>
                  <div className={styles.itemMeta}>
                    <span className={styles.categoryTag}>{task.categoryName}</span>
                    <span className={styles.progress}>进度 {task.progress}%</span>
                  </div>
                </div>
                <span
                  className={styles.quadrantBadge}
                  style={{ background: quadrantColorMap[quadrant], color: '#fff' }}
                >
                  {quadrant}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
