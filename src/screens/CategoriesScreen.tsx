import { ChevronDown, ChevronUp, Pencil, Trash2 } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import Chip from "../components/Chip";
import { useConfirm } from "../components/ConfirmDialog";
import { type ImportanceLevel, importanceLabelMap } from "../core";
import { useTodoStore } from "../store/useTodoStore";
import styles from "./CategoriesScreen.module.css";

const LEVELS: readonly ImportanceLevel[] = ["important", "secondary", "minor", "optional"];

export default function CategoriesScreen() {
  const categories = useTodoStore((s) => s.categories);
  const tasks = useTodoStore((s) => s.tasks);
  const addCategory = useTodoStore((s) => s.addCategory);
  const renameCategory = useTodoStore((s) => s.renameCategory);
  const removeCategory = useTodoStore((s) => s.removeCategory);
  const reorderCategory = useTodoStore((s) => s.reorderCategory);
  const addTask = useTodoStore((s) => s.addTask);
  const confirm = useConfirm();

  const [newCategoryName, setNewCategoryName] = useState("");
  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(null);
  const [editCategoryName, setEditCategoryName] = useState("");
  const editInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (editingCategoryId !== null) {
      editInputRef.current?.focus();
    }
  }, [editingCategoryId]);

  const [taskTitle, setTaskTitle] = useState("");
  const [taskNote, setTaskNote] = useState("");
  const [taskDeadline, setTaskDeadline] = useState("");
  const [taskImportance, setTaskImportance] = useState<ImportanceLevel>("secondary");
  const [taskCategoryId, setTaskCategoryId] = useState<number | null>(null);

  const deadlineId = useId();
  const importanceLabelId = useId();
  const categoryLabelId = useId();

  useEffect(() => {
    if (categories.length === 0) {
      if (taskCategoryId !== null) setTaskCategoryId(null);
      return;
    }
    if (taskCategoryId === null || !categories.some((c) => c.id === taskCategoryId)) {
      setTaskCategoryId(categories[0].id);
    }
  }, [categories, taskCategoryId]);

  const taskCountByCategory = useMemo(() => {
    const counts = new Map<number, number>();
    for (const task of tasks) {
      counts.set(task.categoryId, (counts.get(task.categoryId) ?? 0) + 1);
    }
    return counts;
  }, [tasks]);

  const handleAddCategory = async () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    await addCategory(trimmed);
    setNewCategoryName("");
  };

  const handleStartRename = (id: number, name: string) => {
    setEditingCategoryId(id);
    setEditCategoryName(name);
  };

  const handleSaveRename = async (id: number) => {
    const trimmed = editCategoryName.trim();
    if (trimmed) {
      await renameCategory(id, trimmed);
    }
    setEditingCategoryId(null);
  };

  const handleDeleteCategory = async (categoryId: number, name: string) => {
    const confirmed = await confirm({
      title: "删除分类",
      message: `删除「${name}」将同时移除其下所有任务，确定继续？`,
      confirmLabel: "删除",
      danger: true,
    });
    if (confirmed) {
      await removeCategory(categoryId);
    }
  };

  const handleAddTask = async () => {
    const trimmed = taskTitle.trim();
    if (!trimmed || taskCategoryId === null) return;
    await addTask({
      categoryId: taskCategoryId,
      title: trimmed,
      note: taskNote.trim() || undefined,
      deadline: taskDeadline || null,
      importanceLevel: taskImportance,
    });
    setTaskTitle("");
    setTaskNote("");
    setTaskDeadline("");
    setTaskImportance("secondary");
  };

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <span className={styles.eyebrow}>STRUCTURE · TASKS</span>
        <h1 className={styles.heading}>任务分类</h1>
        <div className="dna-dash" aria-hidden="true" />
      </header>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>01 · 新建分类</h2>
        <div className={styles.inputRow}>
          <div className={`dna-frame dna-frame-input dna-cut-xs ${styles.inputFrame}`}>
            <input
              className={`dna-frame-inner dna-cut-xs ${styles.input}`}
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="输入分类名称..."
              aria-label="新建分类名称"
              onKeyDown={(e) => {
                if (e.key === "Enter") void handleAddCategory();
              }}
            />
          </div>
          <button
            type="button"
            className={styles.btnPrimary}
            onClick={() => void handleAddCategory()}
            disabled={!newCategoryName.trim()}
          >
            添加分类
          </button>
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>02 · 新建任务</h2>
        <div className="dna-frame dna-cut-md">
          <div className={`dna-frame-inner dna-cut-md ${styles.taskForm}`}>
            <div className="dna-frame dna-frame-input dna-cut-xs">
              <input
                className={`dna-frame-inner dna-cut-xs ${styles.input}`}
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder="任务标题"
                aria-label="任务标题"
              />
            </div>
            <div className="dna-frame dna-frame-input dna-cut-xs">
              <textarea
                className={`dna-frame-inner dna-cut-xs ${styles.textarea}`}
                value={taskNote}
                onChange={(e) => setTaskNote(e.target.value)}
                placeholder="备注（可选）"
                aria-label="任务备注"
                rows={2}
              />
            </div>
            <div className={styles.formRow}>
              <div className={styles.formField}>
                <label htmlFor={deadlineId} className={styles.formLabel}>
                  截止日期
                </label>
                <div className="dna-frame dna-frame-input dna-cut-xs">
                  <input
                    id={deadlineId}
                    type="date"
                    className={`dna-frame-inner dna-cut-xs ${styles.dateInput}`}
                    value={taskDeadline}
                    onChange={(e) => setTaskDeadline(e.target.value)}
                  />
                </div>
              </div>
              <div className={styles.formField}>
                <span id={importanceLabelId} className={styles.formLabel}>
                  重要性
                </span>
                <fieldset className={styles.chipGroup} aria-labelledby={importanceLabelId}>
                  {LEVELS.map((level) => (
                    <Chip
                      key={level}
                      tone={level}
                      active={taskImportance === level}
                      onClick={() => setTaskImportance(level)}
                    >
                      {importanceLabelMap[level]}
                    </Chip>
                  ))}
                </fieldset>
              </div>
            </div>
            <div className={styles.formField}>
              <span id={categoryLabelId} className={styles.formLabel}>
                所属分类
              </span>
              <fieldset className={styles.chipGroup} aria-labelledby={categoryLabelId}>
                {categories.map((cat) => (
                  <Chip
                    key={cat.id}
                    active={taskCategoryId === cat.id}
                    onClick={() => setTaskCategoryId(cat.id)}
                  >
                    {cat.name}
                  </Chip>
                ))}
                {categories.length === 0 && <span className={styles.hint}>请先创建分类</span>}
              </fieldset>
            </div>
            <div className={styles.formSubmitRow}>
              <button
                type="button"
                className={styles.btnPrimary}
                onClick={() => void handleAddTask()}
                disabled={!taskTitle.trim() || taskCategoryId === null}
              >
                创建任务
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>03 · 分类列表</h2>
        {categories.length === 0 ? (
          <div className="dna-frame dna-cut-md">
            <div className={`dna-frame-inner dna-cut-md ${styles.empty}`}>暂无分类，请先创建。</div>
          </div>
        ) : (
          <div className="dna-frame dna-cut-md">
            <div className={`dna-frame-inner dna-cut-md ${styles.categoryList}`}>
              {categories.map((cat, index) => {
                const taskCount = taskCountByCategory.get(cat.id) ?? 0;
                const isEditing = editingCategoryId === cat.id;

                return (
                  <div key={cat.id} className={styles.categoryCard}>
                    <div className={styles.categoryHeader}>
                      {isEditing ? (
                        <input
                          ref={editInputRef}
                          className={styles.inlineInput}
                          value={editCategoryName}
                          aria-label={`重命名分类 ${cat.name}`}
                          onChange={(e) => setEditCategoryName(e.target.value)}
                          onBlur={() => void handleSaveRename(cat.id)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") void handleSaveRename(cat.id);
                            if (e.key === "Escape") setEditingCategoryId(null);
                          }}
                        />
                      ) : (
                        <span className={styles.categoryName}>{cat.name}</span>
                      )}
                      <span className={styles.taskCount}>{String(taskCount).padStart(2, "0")}</span>
                    </div>
                    <div className={styles.categoryActions}>
                      <button
                        type="button"
                        className={styles.iconBtn}
                        onClick={() => void reorderCategory(cat.id, "up")}
                        disabled={index === 0}
                        aria-label={`上移分类 ${cat.name}`}
                      >
                        <ChevronUp size={16} strokeWidth={1.5} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className={styles.iconBtn}
                        onClick={() => void reorderCategory(cat.id, "down")}
                        disabled={index === categories.length - 1}
                        aria-label={`下移分类 ${cat.name}`}
                      >
                        <ChevronDown size={16} strokeWidth={1.5} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className={styles.iconBtn}
                        onClick={() => handleStartRename(cat.id, cat.name)}
                        aria-label={`重命名分类 ${cat.name}`}
                      >
                        <Pencil size={14} strokeWidth={1.5} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className={`${styles.iconBtn} ${styles.dangerBtn}`}
                        onClick={() => void handleDeleteCategory(cat.id, cat.name)}
                        aria-label={`删除分类 ${cat.name}`}
                      >
                        <Trash2 size={14} strokeWidth={1.5} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
