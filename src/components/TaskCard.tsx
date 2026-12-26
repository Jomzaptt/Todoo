import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { getOverdueDays, getQuadrant, getUrgency, type TaskWithCategory } from "../core";
import { useTodoStore } from "../store/useTodoStore";
import { useConfirm } from "./ConfirmDialog";
import styles from "./TaskCard.module.css";
import TaskCardDetails from "./TaskCardDetails";
import TaskCardHeader from "./TaskCardHeader";
import { showToast } from "./Toast";

interface Props {
  task: TaskWithCategory;
  editable?: boolean;
  showCategory?: boolean;
}

function runWithViewTransition(update: () => void) {
  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if (!reduced && typeof document.startViewTransition === "function") {
    document.startViewTransition(() => {
      flushSync(update);
    });
    return;
  }
  update();
}

export default function TaskCard({ task, editable = true, showCategory = false }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [titleDraft, setTitleDraft] = useState(task.title);
  const [noteDraft, setNoteDraft] = useState(task.note);
  const [progressDraft, setProgressDraft] = useState(task.progress);

  const lastCommittedProgressRef = useRef(task.progress);
  const pendingProgressRef = useRef(task.progress);
  const taskIdRef = useRef(task.id);
  taskIdRef.current = task.id;

  const currentDate = useTodoStore((s) => s.currentDate);
  const saveTask = useTodoStore((s) => s.saveTask);
  const setTaskProgress = useTodoStore((s) => s.setTaskProgress);
  const toggleStrike = useTodoStore((s) => s.toggleStrike);
  const deleteTask = useTodoStore((s) => s.deleteTask);
  const confirm = useConfirm();

  useEffect(() => {
    setTitleDraft(task.title);
  }, [task.title]);

  useEffect(() => {
    setNoteDraft(task.note);
  }, [task.note]);

  useEffect(() => {
    setProgressDraft(task.progress);
    lastCommittedProgressRef.current = task.progress;
    pendingProgressRef.current = task.progress;
  }, [task.progress]);

  useEffect(() => {
    return () => {
      const pending = pendingProgressRef.current;
      if (pending !== lastCommittedProgressRef.current) {
        lastCommittedProgressRef.current = pending;
        void setTaskProgress(taskIdRef.current, pending);
      }
    };
  }, [setTaskProgress]);

  const urgency = getUrgency(task, currentDate);
  const quadrant = getQuadrant(task, currentDate);
  const overdueDays = getOverdueDays(task.deadline, currentDate);
  const hasOverdue = overdueDays > 0 && !task.isStriked;
  const isComplete = progressDraft === 100;
  const strikeDisabled = !isComplete && !task.isStriked;

  const commitTitle = useCallback(() => {
    const trimmed = titleDraft.trim();
    if (!trimmed) {
      setTitleDraft(task.title);
      return;
    }
    if (trimmed !== task.title) {
      void saveTask(task.id, { title: trimmed });
    }
  }, [titleDraft, task.id, task.title, saveTask]);

  const commitNote = useCallback(() => {
    if (noteDraft !== task.note) {
      void saveTask(task.id, { note: noteDraft });
    }
  }, [noteDraft, task.id, task.note, saveTask]);

  const commitProgress = useCallback(
    (nextValue: number) => {
      pendingProgressRef.current = nextValue;
      if (nextValue === lastCommittedProgressRef.current) return;
      lastCommittedProgressRef.current = nextValue;
      void setTaskProgress(task.id, nextValue);
    },
    [task.id, setTaskProgress]
  );

  const handleStrike = useCallback(() => {
    if (strikeDisabled) {
      showToast("进度满 100% 后可划掉");
      return;
    }
    lastCommittedProgressRef.current = task.isStriked ? task.progress : 100;
    pendingProgressRef.current = lastCommittedProgressRef.current;
    runWithViewTransition(() => {
      void toggleStrike(task.id, task.isStriked);
    });
  }, [strikeDisabled, task.id, task.isStriked, task.progress, toggleStrike]);

  const handleDeleteRequest = useCallback(async () => {
    const ok = await confirm({
      title: "删除任务",
      message: `确定删除「${task.title}」？此操作不可恢复。`,
      confirmLabel: "删除",
      danger: true,
    });
    if (ok) void deleteTask(task.id);
  }, [confirm, task.id, task.title, deleteTask]);

  const overdueClass = hasOverdue ? (overdueDays <= 3 ? styles.overdueSoon : styles.overdueCritical) : "";

  return (
    <div
      className={`${styles.card} ${overdueClass} ${task.isStriked ? styles.striked : ""} ${expanded ? styles.expanded : ""}`}
      style={{ viewTransitionName: `task-${task.id}` } as CSSProperties}
    >
      <TaskCardHeader
        task={task}
        editable={editable}
        showCategory={showCategory}
        titleDraft={titleDraft}
        isComplete={isComplete}
        strikeDisabled={strikeDisabled}
        hasOverdue={hasOverdue}
        overdueDays={overdueDays}
        expanded={expanded}
        onTitleChange={setTitleDraft}
        onTitleCommit={commitTitle}
        onStrike={handleStrike}
        onToggleExpand={() => setExpanded((v) => !v)}
      />

      <div className={styles.progressRow}>
        <div className={styles.sliderWrap}>
          <div className={styles.track} aria-hidden="true">
            <div
              className={`${styles.trackFill} ${isComplete ? styles.trackComplete : ""}`}
              style={{ transform: `scaleX(${progressDraft / 100})` }}
            />
          </div>
          <input
            type="range"
            className={`${styles.slider} ${isComplete ? styles.sliderComplete : ""}`}
            min="0"
            max="100"
            value={progressDraft}
            aria-label="任务进度"
            onChange={(e) => {
              const next = Number(e.target.value);
              pendingProgressRef.current = next;
              setProgressDraft(next);
            }}
            onPointerDown={(e) => {
              // Capture mouse/pen outside track without disrupting native Android touch pan-y scrolling.
              if (e.pointerType !== "touch") {
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {}
              }
            }}
            onPointerUp={(e) => commitProgress(Number(e.currentTarget.value))}
            onPointerCancel={(e) => commitProgress(Number(e.currentTarget.value))}
            onKeyUp={(e) => commitProgress(Number(e.currentTarget.value))}
            onBlur={(e) => commitProgress(Number(e.currentTarget.value))}
            disabled={task.isStriked}
          />
        </div>
        <span className={`${styles.progressText} ${isComplete ? styles.progressReady : ""}`}>
          {progressDraft}%
        </span>
      </div>

      <div className={`${styles.detailsWrap} ${expanded ? styles.detailsOpen : ""}`} inert={!expanded}>
        <div className={styles.detailsInner}>
          <TaskCardDetails
            task={task}
            editable={editable}
            noteDraft={noteDraft}
            urgency={urgency}
            quadrant={quadrant}
            onNoteChange={setNoteDraft}
            onNoteCommit={commitNote}
            onDeadlineChange={(deadline) => void saveTask(task.id, { deadline })}
            onImportanceChange={(importanceLevel) => void saveTask(task.id, { importanceLevel })}
            onDeleteRequest={() => void handleDeleteRequest()}
          />
        </div>
      </div>
    </div>
  );
}
