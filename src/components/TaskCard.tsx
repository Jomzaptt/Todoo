import { useCallback, useEffect, useState } from "react";
import { ChevronDown, ChevronRight, Trash2 } from "lucide-react";
import {
  getOverdueDays,
  getQuadrant,
  getUrgency,
  importanceColorMap,
  importanceLabelMap,
  quadrantColorMap,
  quadrantLabelMap,
  urgencyColorMap,
  urgencyLabelMap,
  type ImportanceLevel,
  type TaskWithCategory,
} from "../core";
import { useTodoStore } from "../store/useTodoStore";
import ConfirmDialog from "./ConfirmDialog";
import styles from "./TaskCard.module.css";

interface Props {
  task: TaskWithCategory;
  editable?: boolean;
  showCategory?: boolean;
}

const LEVELS: readonly ImportanceLevel[] = ["important", "secondary", "minor", "optional"];

export default function TaskCard({ task, editable = true, showCategory = false }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [titleDraft, setTitleDraft] = useState(task.title);
  const [noteDraft, setNoteDraft] = useState(task.note);
  const [progressDraft, setProgressDraft] = useState(task.progress);

  const currentDate = useTodoStore((s) => s.currentDate);
  const saveTask = useTodoStore((s) => s.saveTask);
  const setTaskProgress = useTodoStore((s) => s.setTaskProgress);
  const toggleStrike = useTodoStore((s) => s.toggleStrike);
  const deleteTask = useTodoStore((s) => s.deleteTask);

  useEffect(() => {
    setTitleDraft(task.title);
  }, [task.title]);

  useEffect(() => {
    setNoteDraft(task.note);
  }, [task.note]);

  useEffect(() => {
    setProgressDraft(task.progress);
  }, [task.progress]);

  const urgency = getUrgency(task, currentDate);
  const quadrant = getQuadrant(task, currentDate);
  const overdueDays = getOverdueDays(task.deadline, currentDate);
  const hasOverdue = overdueDays > 0 && !task.isStriked;
  const isComplete = progressDraft === 100;

  const commitTitle = useCallback(() => {
    const trimmed = titleDraft.trim();
    if (!trimmed) {
      setTitleDraft(task.title);
      return;
    }
    if (trimmed !== task.title) {
      saveTask(task.id, { title: trimmed });
    }
  }, [titleDraft, task.id, task.title, saveTask]);

  const commitNote = useCallback(() => {
    if (noteDraft !== task.note) {
      saveTask(task.id, { note: noteDraft });
    }
  }, [noteDraft, task.id, task.note, saveTask]);

  const commitProgress = useCallback(
    (nextValue: number) => {
      if (nextValue !== task.progress) {
        setTaskProgress(task.id, nextValue);
      }
    },
    [task.id, task.progress, setTaskProgress]
  );

  const handleStrike = useCallback(async () => {
    if (progressDraft === 100 && task.progress !== 100) {
      await setTaskProgress(task.id, 100);
    }
    if (progressDraft === 100) {
      await toggleStrike(task.id, task.isStriked);
    }
  }, [progressDraft, task.id, task.progress, task.isStriked, setTaskProgress, toggleStrike]);

  const handleDelete = useCallback(() => {
    deleteTask(task.id);
    setShowDeleteConfirm(false);
  }, [task.id, deleteTask]);

  const overdueClass = hasOverdue ? (overdueDays <= 3 ? styles.overdueSoon : styles.overdueCritical) : "";

  return (
    <>
      <div className={`${styles.card} ${overdueClass} ${task.isStriked ? styles.striked : ""}`}>
        <div className={styles.header}>
          <button
            className={`${styles.strikeBtn} ${isComplete ? styles.ready : ""} ${task.isStriked ? styles.checked : ""}`}
            onClick={handleStrike}
            title={isComplete ? (task.isStriked ? "取消划掉" : "划掉任务") : "进度未满 100%"}
          >
            {task.isStriked ? (
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            ) : (
              <div className={styles.circle} />
            )}
          </button>

          <div className={styles.titleArea}>
            {editable && !task.isStriked ? (
              <input
                className={`${styles.titleInput} ${isComplete ? styles.titleReady : ""}`}
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onBlur={commitTitle}
                onKeyDown={(e) => {
                  if (e.key === "Enter") e.currentTarget.blur();
                }}
                placeholder="任务标题"
              />
            ) : (
              <span
                className={`${styles.titleText} ${isComplete ? styles.titleReady : ""} ${task.isStriked ? styles.titleStriked : ""}`}
              >
                {task.title}
              </span>
            )}
            {showCategory && <span className={styles.categoryTag}>{task.categoryName}</span>}
          </div>

          <div className={styles.headerRight}>
            {hasOverdue && (
              <span className={`${styles.overdueBadge} ${overdueDays > 3 ? styles.overdueBadgeCritical : ""}`}>
                逾期 {overdueDays} 天
              </span>
            )}
            <button
              className={styles.expandBtn}
              onClick={() => setExpanded((v) => !v)}
              title={expanded ? "收起" : "展开"}
            >
              {expanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
            </button>
          </div>
        </div>

        <div className={styles.progressRow}>
          <input
            type="range"
            className={styles.slider}
            min="0"
            max="100"
            value={progressDraft}
            onChange={(e) => setProgressDraft(Number(e.target.value))}
            onPointerUp={(e) => commitProgress(Number(e.currentTarget.value))}
            onTouchEnd={(e) => commitProgress(Number(e.currentTarget.value))}
            onKeyUp={(e) => commitProgress(Number(e.currentTarget.value))}
            disabled={task.isStriked}
          />
          <span className={`${styles.progressText} ${isComplete ? styles.progressReady : ""}`}>{progressDraft}%</span>
        </div>

        {expanded && (
          <div className={styles.details}>
            <div className={styles.field}>
              <label className={styles.label}>备注</label>
              <textarea
                className={styles.textarea}
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                onBlur={commitNote}
                placeholder="添加备注..."
                rows={2}
                disabled={task.isStriked || !editable}
              />
            </div>

            <div className={styles.field}>
              <label className={styles.label}>截止日期</label>
              {editable && !task.isStriked ? (
                <div className={styles.deadlineRow}>
                  <input
                    type="date"
                    className={styles.dateInput}
                    value={task.deadline ?? ""}
                    onChange={(e) => saveTask(task.id, { deadline: e.target.value || null })}
                  />
                  {task.deadline && (
                    <button
                      type="button"
                      className={styles.clearBtn}
                      onClick={() => saveTask(task.id, { deadline: null })}
                    >
                      清除
                    </button>
                  )}
                </div>
              ) : (
                <span className={styles.value}>{task.deadline ?? "未设置"}</span>
              )}
            </div>

            <div className={styles.badges}>
              <span className={styles.badge} style={{ background: importanceColorMap[task.importanceLevel], color: "#fff" }}>
                {importanceLabelMap[task.importanceLevel]}
              </span>
              <span className={styles.badge} style={{ background: urgencyColorMap[urgency], color: "#fff" }}>
                {urgencyLabelMap[urgency]}
              </span>
              <span className={styles.badge} style={{ background: quadrantColorMap[quadrant], color: "#fff" }}>
                {quadrantLabelMap[quadrant]}
              </span>
            </div>

            <div className={styles.field}>
              <label className={styles.label}>重要性</label>
              <div className={styles.chipRow}>
                {LEVELS.map((level) => (
                  <button
                    key={level}
                    className={`${styles.chip} ${task.importanceLevel === level ? styles.chipActive : ""}`}
                    style={{
                      borderColor: importanceColorMap[level],
                      ...(task.importanceLevel === level
                        ? { background: importanceColorMap[level], color: "#fff" }
                        : { color: importanceColorMap[level] }),
                    }}
                    onClick={() => saveTask(task.id, { importanceLevel: level })}
                    disabled={task.isStriked || !editable}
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
