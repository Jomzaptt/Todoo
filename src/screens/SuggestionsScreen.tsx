import { useMemo, useState } from "react";
import Chip from "../components/Chip";
import { getOverdueDays, getQuadrant, type Quadrant, quadrantLabelMap } from "../core";
import { useTodoStore } from "../store/useTodoStore";
import styles from "./SuggestionsScreen.module.css";

const QUADRANTS: readonly Quadrant[] = ["Q1", "Q2", "Q3", "Q4"];

export default function SuggestionsScreen() {
  const suggestedTasks = useTodoStore((s) => s.suggestedTasks);
  const currentDate = useTodoStore((s) => s.currentDate);
  const [filterQuadrant, setFilterQuadrant] = useState<Quadrant | null>(null);

  const filtered = useMemo(() => {
    if (!filterQuadrant) return suggestedTasks;
    return suggestedTasks.filter((t) => getQuadrant(t, currentDate) === filterQuadrant);
  }, [suggestedTasks, filterQuadrant, currentDate]);

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <span className={styles.eyebrow}>PRIORITY · MATRIX</span>
        <h1 className={styles.heading}>每日建议</h1>
        <div className="dna-dash" aria-hidden="true" />
        <p className={styles.subtitle}>按四象限排序，优先推进 Q1 事项</p>
      </header>

      <fieldset className={styles.chips} aria-label="按象限筛选任务">
        <Chip active={filterQuadrant === null} onClick={() => setFilterQuadrant(null)}>
          全部
        </Chip>
        {QUADRANTS.map((q) => (
          <Chip key={q} tone={q} active={filterQuadrant === q} onClick={() => setFilterQuadrant(q)}>
            <span className={styles.chipCode}>{q}</span>
            <span>{quadrantLabelMap[q]}</span>
          </Chip>
        ))}
      </fieldset>

      {filtered.length === 0 ? (
        <div className="dna-frame dna-cut-md">
          <div className={`dna-frame-inner dna-cut-md ${styles.empty}`}>
            {suggestedTasks.length === 0 ? "暂无待完成任务。" : "该象限暂无任务。"}
          </div>
        </div>
      ) : (
        <div className="dna-frame dna-cut-md">
          <div className={`dna-frame-inner dna-cut-md ${styles.list}`}>
            {filtered.map((task, index) => {
              const quadrant = getQuadrant(task, currentDate);
              const overdueDays = getOverdueDays(task.deadline, currentDate);

              return (
                <div key={task.id} className={styles.item}>
                  <span className={styles.index}>{String(index + 1).padStart(2, "0")}</span>
                  <div className={styles.itemContent}>
                    <div className={styles.itemTitle}>
                      <span>{task.title}</span>
                      {overdueDays > 0 && (
                        <span
                          className={`${styles.overdueTag} ${overdueDays > 3 ? styles.overdueCritical : ""}`}
                        >
                          逾期 {overdueDays} 天
                        </span>
                      )}
                    </div>
                    <div className={styles.itemMeta}>
                      <span className={styles.categoryTag}>{task.categoryName}</span>
                      <span className={styles.miniBar} aria-hidden="true">
                        <span
                          className={styles.miniFill}
                          style={{ transform: `scaleX(${task.progress / 100})` }}
                        />
                      </span>
                      <span className={styles.progress}>{task.progress}%</span>
                    </div>
                  </div>
                  <span className={styles.quadrantBadge} data-tone={quadrant}>
                    {quadrant}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
