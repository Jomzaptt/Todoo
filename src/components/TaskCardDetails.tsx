import { Trash2 } from "lucide-react";
import { useId } from "react";
import {
  type ImportanceLevel,
  importanceLabelMap,
  type Quadrant,
  quadrantLabelMap,
  type TaskWithCategory,
  type UrgencyLevel,
  urgencyLabelMap,
} from "../core";
import Chip from "./Chip";
import styles from "./TaskCard.module.css";

const LEVELS: readonly ImportanceLevel[] = ["important", "secondary", "minor", "optional"];

interface Props {
  task: TaskWithCategory;
  editable: boolean;
  noteDraft: string;
  urgency: UrgencyLevel;
  quadrant: Quadrant;
  onNoteChange: (value: string) => void;
  onNoteCommit: () => void;
  onDeadlineChange: (deadline: string | null) => void;
  onImportanceChange: (level: ImportanceLevel) => void;
  onDeleteRequest: () => void;
}

export default function TaskCardDetails({
  task,
  editable,
  noteDraft,
  urgency,
  quadrant,
  onNoteChange,
  onNoteCommit,
  onDeadlineChange,
  onImportanceChange,
  onDeleteRequest,
}: Props) {
  const noteId = useId();
  const deadlineId = useId();
  const importanceLabelId = useId();
  const disabled = task.isStriked || !editable;

  return (
    <div className={styles.details}>
      <div className={styles.field}>
        <label htmlFor={noteId} className={styles.label}>
          备注
        </label>
        <div className="dna-frame dna-frame-input dna-cut-xs">
          <textarea
            id={noteId}
            className={`dna-frame-inner dna-cut-xs ${styles.textarea}`}
            value={noteDraft}
            onChange={(e) => onNoteChange(e.target.value)}
            onBlur={onNoteCommit}
            placeholder="添加备注..."
            rows={2}
            disabled={disabled}
          />
        </div>
      </div>

      <div className={styles.field}>
        <label htmlFor={deadlineId} className={styles.label}>
          截止日期
        </label>
        {!disabled ? (
          <div className={styles.deadlineRow}>
            <div className={`dna-frame dna-frame-input dna-cut-xs ${styles.dateFrame}`}>
              <input
                id={deadlineId}
                type="date"
                className={`dna-frame-inner dna-cut-xs ${styles.dateInput}`}
                value={task.deadline ?? ""}
                onChange={(e) => onDeadlineChange(e.target.value || null)}
              />
            </div>
            {task.deadline && (
              <button type="button" className={styles.clearBtn} onClick={() => onDeadlineChange(null)}>
                <span className={styles.clearInner}>清除</span>
              </button>
            )}
          </div>
        ) : (
          <span className={styles.value}>{task.deadline ?? "未设置"}</span>
        )}
      </div>

      <div className={styles.badges}>
        <span className={styles.badge} data-tone={task.importanceLevel}>
          {importanceLabelMap[task.importanceLevel]}
        </span>
        <span className={styles.badge} data-tone={urgency}>
          {urgencyLabelMap[urgency]}
        </span>
        <span className={styles.badge} data-tone={quadrant}>
          {quadrantLabelMap[quadrant]}
        </span>
      </div>

      <div className={styles.field}>
        <span id={importanceLabelId} className={styles.label}>
          重要性
        </span>
        <fieldset className={styles.chipRow} aria-labelledby={importanceLabelId}>
          {LEVELS.map((level) => (
            <Chip
              key={level}
              tone={level}
              active={task.importanceLevel === level}
              disabled={disabled}
              onClick={() => onImportanceChange(level)}
            >
              {importanceLabelMap[level]}
            </Chip>
          ))}
        </fieldset>
      </div>

      {editable && (
        <div className={styles.dangerZone}>
          <button type="button" className={styles.deleteBtn} onClick={onDeleteRequest}>
            <span className={styles.deleteInner}>
              <Trash2 size={14} strokeWidth={1.5} aria-hidden="true" />
              删除任务
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
