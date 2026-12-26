import { ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { TaskWithCategory } from "../core";
import styles from "./TaskCard.module.css";

interface Props {
  task: TaskWithCategory;
  editable: boolean;
  showCategory: boolean;
  titleDraft: string;
  isComplete: boolean;
  strikeDisabled: boolean;
  hasOverdue: boolean;
  overdueDays: number;
  expanded: boolean;
  onTitleChange: (value: string) => void;
  onTitleCommit: () => void;
  onStrike: () => void;
  onToggleExpand: () => void;
}

export default function TaskCardHeader({
  task,
  editable,
  showCategory,
  titleDraft,
  isComplete,
  strikeDisabled,
  hasOverdue,
  overdueDays,
  expanded,
  onTitleChange,
  onTitleCommit,
  onStrike,
  onToggleExpand,
}: Props) {
  const [editingTitle, setEditingTitle] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (editingTitle) {
      inputRef.current?.focus();
    }
  }, [editingTitle]);

  useEffect(() => {
    if (task.isStriked || !editable) {
      setEditingTitle(false);
    }
  }, [task.isStriked, editable]);

  const finishEdit = () => {
    setEditingTitle(false);
    onTitleCommit();
  };

  return (
    <div className={styles.header}>
      <button
        type="button"
        className={`${styles.strikeBtn} ${isComplete && !task.isStriked ? styles.ready : ""} ${task.isStriked ? styles.checked : ""} ${strikeDisabled ? styles.notReady : ""}`}
        onClick={onStrike}
        aria-disabled={strikeDisabled}
        aria-label={task.isStriked ? "取消划掉任务" : isComplete ? "划掉任务" : "进度未满 100%，暂不可划掉"}
      >
        <span className={styles.circle}>
          {task.isStriked && (
            <svg
              className={styles.checkSvg}
              width="12"
              height="12"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <polyline className={styles.checkPath} points="3 8.5 6.5 12 13 4.5" />
            </svg>
          )}
        </span>
      </button>

      <div className={styles.titleArea}>
        {editable && !task.isStriked ? (
          editingTitle ? (
            <input
              ref={inputRef}
              className={styles.titleInput}
              value={titleDraft}
              onChange={(e) => onTitleChange(e.target.value)}
              onBlur={finishEdit}
              onKeyDown={(e) => {
                if (e.key === "Enter") finishEdit();
                if (e.key === "Escape") {
                  onTitleChange(task.title);
                  setEditingTitle(false);
                }
              }}
              placeholder="任务标题"
              aria-label="任务标题"
            />
          ) : (
            <button
              type="button"
              className={styles.titleTrigger}
              onClick={() => setEditingTitle(true)}
              aria-label={`编辑任务标题：${task.title}`}
            >
              {task.title}
            </button>
          )
        ) : (
          <span className={`${styles.titleText} ${task.isStriked ? styles.titleStriked : ""}`}>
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
          type="button"
          className={`${styles.expandBtn} ${expanded ? styles.expandOpen : ""}`}
          onClick={onToggleExpand}
          aria-expanded={expanded}
          aria-label={expanded ? "收起任务详情" : "展开任务详情"}
        >
          <ChevronRight size={16} strokeWidth={1.5} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
