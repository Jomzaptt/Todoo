import { useState, useMemo } from 'react';
import { RotateCcw, Trash2 } from 'lucide-react';
import { useTodoStore } from '../store/useTodoStore';
import ConfirmDialog from '../components/ConfirmDialog';
import styles from './ArchivedScreen.module.css';

export default function ArchivedScreen() {
  const archivedTasks = useTodoStore((s) => s.archivedTasks);
  const categories = useTodoStore((s) => s.categories);
  const unarchiveTask = useTodoStore((s) => s.unarchiveTask);
  const deleteTask = useTodoStore((s) => s.deleteTask);
  const [filterCategoryId, setFilterCategoryId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<number | null>(null);

  const filtered = useMemo(() => {
    if (filterCategoryId === null) return archivedTasks;
    return archivedTasks.filter((t) => t.categoryId === filterCategoryId);
  }, [archivedTasks, filterCategoryId]);

  const usedCategoryIds = new Set(archivedTasks.map((t) => t.categoryId));
  const chipCategories = categories.filter((c) => usedCategoryIds.has(c.id));

  const handleDelete = async () => {
    if (deleteTarget === null) return;
    await deleteTask(deleteTarget);
    setDeleteTarget(null);
  };

  const deleteTargetTask = deleteTarget !== null ? archivedTasks.find((t) => t.id === deleteTarget) : null;

  return (
    <div className={styles.container}>
      <h1 className={styles.heading}>归档任务</h1>
      <p className={styles.subtitle}>已完成 7 天以上的任务将自动清理</p>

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

      {filtered.length === 0 ? (
        <div className={styles.empty}>暂无归档任务</div>
      ) : (
        <div className={styles.list}>
          {filtered.map((task) => (
            <div key={task.id} className={styles.card}>
              <div className={styles.cardContent}>
                <span className={styles.title}>{task.title}</span>
                <div className={styles.meta}>
                  <span className={styles.category}>{task.categoryName}</span>
                  <span>进度 100%</span>
                  {task.strikedDate && <span>划掉于 {task.strikedDate}</span>}
                </div>
              </div>
              <div className={styles.actions}>
                <button
                  className={styles.restoreBtn}
                  onClick={() => unarchiveTask(task.id)}
                  title="恢复"
                >
                  <RotateCcw size={14} />
                  恢复
                </button>
                <button
                  className={styles.deleteBtn}
                  onClick={() => setDeleteTarget(task.id)}
                  title="删除"
                >
                  <Trash2 size={14} />
                  删除
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="删除任务"
        message={`确定要永久删除「${deleteTargetTask?.title ?? ''}」吗？此操作不可恢复。`}
        confirmLabel="删除"
        danger
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
