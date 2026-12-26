import { useState, useCallback } from 'react';
import { ChevronDown, ChevronRight, Trash2 } from 'lucide-react';
import type { TaskWithCategory } from '../types';
import { useTodoStore } from '../store/useTodoStore';
import { importanceLabelMap, importanceColorMap, urgencyLabelMap, urgencyColorMap, quadrantLabelMap, quadrantColorMap, getUrgency, getQuadrant } from '../utils/priorities';
import { getOverdueDays } from '../utils/date';
import ConfirmDialog from './ConfirmDialog';
import styles from './TaskCard.module.css';

interface Props {
  task: TaskWithCategory;
  editable?: boolean;
  showCategory?: boolean;
}

export default function TaskCard({ task, editable = true, showCategory = false }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const currentDate = useTodoStore((s) => s.currentDate);
  const saveTask = useTodoStore((s) => s.saveTask);
  const setTaskProgress = useTodoStore((s) => s.setTaskProgress);
  const toggleStrike = useTodoStore((s) => s.toggleStrike);
  const deleteTask = useTodoStore((s) => s.deleteTask);

  const urgency = getUrgency(task, currentDate);
  const quadrant = getQuadrant(task, currentDate);
  const overdueDays = getOverdueDays(task.deadline, currentDate);
  const isOverdue = overdueDays > 0;
  const isComplete = task.progress === 100;

  const handleProgressChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setTaskProgress(task.id, Number(e.target.value));
  }, [task.id, setTaskProgress]);

  const handleStrike = useCallback(() => {
    if (isComplete) {
      toggleStrike(task.id, task.isStriked);
    }
  }, [task.id, task.isStriked, isComplete, toggleStrike]);

  const handleDelete = useCallback(() => {
    deleteTask(task.id);
    setShowDeleteConfirm(false);
  }, [task.id, deleteTask]);

  const handleTitleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    saveTask(task.id, { title: e.target.value });
  }, [task.id, saveTask]);

  const handleNoteChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    saveTask(task.id, { note: e.target.value });
  }, [task.id, saveTask]);

  const handleImportanceChange = useCallback((level: typeof task.importanceLevel) => {
    saveTask(task.id, { importanceLevel: level });
  }, [task.id, saveTask]);

  const overdueClass = isOverdue
    ? overdueDays <= 3 ? styles.overdueSoon : styles.overdueCritical
    : '';

  return (
    <>
      <div className={`${styles.card} ${overdueClass} ${task.isStriked ? styles.striked : ''}`}>
        {/* Header row */}
        <div className={styles.header}>
          <button
            className={`${styles.strikeBtn} ${isComplete ? styles.ready : ''} ${task.isStriked ? styles.checked : ''}`}
            onClick={handleStrike}
            title={isComplete ? (task.isStriked ? '取消划掉' : '划掉任务') : '进度未满 100%'}
          >
            {task.isStriked ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            ) : (
              <div className={styles.circle} />
            )}
          </button>

          <div className={styles.titleArea}>
            {editable && !task.isStriked ? (
              <input
                className={`${styles.titleInput} ${isComplete ? styles.titleReady : ''}`}
                value={task.title}
                onChange={handleTitleChange}
                placeholder="任务标题"
              />
            ) : (
              <span className={`${styles.titleText} ${isComplete ? styles.titleReady : ''} ${task.isStriked ? styles.titleStriked : ''}`}>
                {task.title}
              </span>
            )}
            {showCategory && (
              <span className={styles.categoryTag}>{task.categoryName}</span>
            )}
          </div>

          <div className={styles.headerRight}>
            {isOverdue && (
              <span className={`${styles.overdueBadge} ${overdueDays > 3 ? styles.overdueBadgeCritical : ''}`}>
                逾期 {overdueDays} 天
              </span>
            )}
            <button
              className={styles.expandBtn}
              onClick={() => setExpanded(!expanded)}
              title={expanded ? '收起' : '展开'}
            >
              {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            </button>
          </div>
        </div>

        {/* Progress slider */}
        <div className={styles.progressRow}>
          <input
            type="range"
            className={styles.slider}
            min="0"
            max="100"
            value={task.progress}
            onChange={handleProgressChange}
            disabled={task.isStriked}
          />
          <span className={`${styles.progressText} ${isComplete ? styles.progressReady : ''}`}>
            {task.progress}%
          </span>
        </div>

        {/* Expanded details */}
        {expanded && (
          <div className={styles.details}>
            <div className={styles.field}>
              <label className={styles.label}>备注</label>
              <textarea
                className={styles.textarea}
                value={task.note}
                onChange={handleNoteChange}
                placeholder="添加备注..."
                rows={2}
                disabled={task.isStriked}
              />
            </div>

            <div className={styles.field}>
              <label className={styles.label}>截止日期</label>
              <span className={styles.value}>
                {task.deadline ? task.deadline : '未设置'}
              </span>
            </div>

            <div className={styles.badges}>
              <span className={styles.badge} style={{ background: importanceColorMap[task.importanceLevel], color: '#fff' }}>
                {importanceLabelMap[task.importanceLevel]}
              </span>
              <span className={styles.badge} style={{ background: urgencyColorMap[urgency], color: '#fff' }}>
                {urgencyLabelMap[urgency]}
              </span>
              <span className={styles.badge} style={{ background: quadrantColorMap[quadrant], color: '#fff' }}>
                {quadrantLabelMap[quadrant]}
              </span>
            </div>

            <div className={styles.field}>
              <label className={styles.label}>重要性</label>
              <div className={styles.chipRow}>
                {(['important', 'secondary', 'minor', 'optional'] as const).map((level) => (
                  <button
                    key={level}
                    className={`${styles.chip} ${task.importanceLevel === level ? styles.chipActive : ''}`}
                    style={{
                      borderColor: importanceColorMap[level],
                      ...(task.importanceLevel === level ? { background: importanceColorMap[level], color: '#fff' } : { color: importanceColorMap[level] }),
                    }}
                    onClick={() => handleImportanceChange(level)}
                    disabled={task.isStriked}
                  >
                    {importanceLabelMap[level]}
                  </button>
                ))}
              </div>
            </div>

            {editable && (
              <div className={styles.dangerZone}>
                <button className={styles.deleteBtn} onClick={() => setShowDeleteConfirm(true)}>
                  <Trash2 size={14} />
                  删除任务
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={showDeleteConfirm}
        title="删除任务"
        message={`确定要删除「${task.title}」吗？此操作不可恢复。`}
        confirmLabel="删除"
        danger
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteConfirm(false)}
      />
    </>
  );
}
