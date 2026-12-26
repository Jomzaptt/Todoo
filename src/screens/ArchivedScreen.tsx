import { RotateCcw, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import Chip from "../components/Chip";
import { useConfirm } from "../components/ConfirmDialog";
import { useTodoStore } from "../store/useTodoStore";
import styles from "./ArchivedScreen.module.css";

export default function ArchivedScreen() {
  const archivedTasks = useTodoStore((s) => s.archivedTasks);
  const categories = useTodoStore((s) => s.categories);
  const unarchiveTask = useTodoStore((s) => s.unarchiveTask);
  const deleteTask = useTodoStore((s) => s.deleteTask);
  const confirm = useConfirm();
  const [filterCategoryId, setFilterCategoryId] = useState<number | null>(null);

  const chipCategories = useMemo(() => {
    const usedIds = new Set<number>();
    for (const task of archivedTasks) usedIds.add(task.categoryId);
    return categories.filter((c) => usedIds.has(c.id));
  }, [archivedTasks, categories]);

  useEffect(() => {
    if (filterCategoryId !== null && !chipCategories.some((c) => c.id === filterCategoryId)) {
      setFilterCategoryId(null);
    }
  }, [chipCategories, filterCategoryId]);

  const filtered = useMemo(() => {
    if (filterCategoryId === null) return archivedTasks;
    return archivedTasks.filter((t) => t.categoryId === filterCategoryId);
  }, [archivedTasks, filterCategoryId]);

  const handleDelete = async (taskId: number, title: string) => {
    const confirmed = await confirm({
      title: "删除任务",
      message: `确定永久删除「${title}」？此操作不可恢复。`,
      confirmLabel: "删除",
      danger: true,
    });
    if (confirmed) {
      await deleteTask(taskId);
    }
  };

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <span className={styles.eyebrow}>ARCHIVE · 7-DAY RETENTION</span>
        <h1 className={styles.heading}>归档任务</h1>
        <div className="dna-dash" aria-hidden="true" />
        <p className={styles.subtitle}>已完成超过 7 天的任务自动清理</p>
      </header>

      {chipCategories.length > 0 && (
        <fieldset className={styles.chips} aria-label="按分类筛选归档任务">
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

      {filtered.length === 0 ? (
        <div className="dna-frame dna-cut-md">
          <div className={`dna-frame-inner dna-cut-md ${styles.empty}`}>暂无归档任务。</div>
        </div>
      ) : (
        <div className="dna-frame dna-cut-md">
          <div className={`dna-frame-inner dna-cut-md ${styles.list}`}>
            {filtered.map((task) => (
              <div key={task.id} className={styles.card}>
                <div className={styles.cardContent}>
                  <span className={styles.title}>{task.title}</span>
                  <div className={styles.meta}>
                    <span className={styles.category}>{task.categoryName}</span>
                    <span>100%</span>
                    {task.strikedDate && <span>划掉于 {task.strikedDate}</span>}
                  </div>
                </div>
                <div className={styles.actions}>
                  <button
                    type="button"
                    className={styles.restoreBtn}
                    onClick={() => void unarchiveTask(task.id)}
                    aria-label={`恢复任务 ${task.title}`}
                  >
                    <span className={styles.restoreInner}>
                      <RotateCcw size={13} strokeWidth={1.5} aria-hidden="true" />
                      恢复
                    </span>
                  </button>
                  <button
                    type="button"
                    className={styles.deleteBtn}
                    onClick={() => void handleDelete(task.id, task.title)}
                    aria-label={`永久删除任务 ${task.title}`}
                  >
                    <span className={styles.deleteInner}>
                      <Trash2 size={13} strokeWidth={1.5} aria-hidden="true" />
                      删除
                    </span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
