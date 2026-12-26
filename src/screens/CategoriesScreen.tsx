import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, Pencil, Trash2 } from "lucide-react";
import { importanceColorMap, importanceLabelMap, type ImportanceLevel } from "../core";
import ConfirmDialog from "../components/ConfirmDialog";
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

  const [newCategoryName, setNewCategoryName] = useState("");
  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(null);
  const [editCategoryName, setEditCategoryName] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<number | null>(null);

  const [taskTitle, setTaskTitle] = useState("");
  const [taskNote, setTaskNote] = useState("");
  const [taskDeadline, setTaskDeadline] = useState("");
  const [taskImportance, setTaskImportance] = useState<ImportanceLevel>("secondary");
  const [taskCategoryId, setTaskCategoryId] = useState<number | null>(null);

  useEffect(() => {
    if (categories.length === 0) {
      if (taskCategoryId !== null) setTaskCategoryId(null);
      return;
    }
    if (taskCategoryId === null || !categories.some((c) => c.id === taskCategoryId)) {
      setTaskCategoryId(categories[0].id);
    }
  }, [categories, taskCategoryId]);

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

  const handleDeleteCategory = async () => {
    if (deleteTarget === null) return;
    await removeCategory(deleteTarget);
    setDeleteTarget(null);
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
      <h1 className={styles.heading}>任务分类</h1>

      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>新建分类</h2>
        <div className={styles.inputRow}>
          <input
            className={styles.input}
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            placeholder="输入分类名称..."
            onKeyDown={(e) => e.key === "Enter" && handleAddCategory()}
          />
          <button className={styles.btnPrimary} onClick={handleAddCategory}>
            添加分类
          </button>
        </div>
      </div>

      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>新建任务</h2>
        <div className={styles.taskForm}>
          <input
            className={styles.input}
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
            placeholder="任务标题"
          />
          <textarea
            className={styles.textarea}
            value={taskNote}
            onChange={(e) => setTaskNote(e.target.value)}
            placeholder="备注（可选）"
            rows={2}
          />
          <div className={styles.formRow}>
            <div className={styles.formField}>
              <label className={styles.formLabel}>截止日期</label>
              <input
                type="date"
                className={styles.input}
                value={taskDeadline}
                onChange={(e) => setTaskDeadline(e.target.value)}
              />
            </div>
            <div className={styles.formField}>
              <label className={styles.formLabel}>重要性</label>
              <div className={styles.importanceChips}>
                {LEVELS.map((level) => (
                  <button
                    key={level}
                    className={`${styles.impChip} ${taskImportance === level ? styles.impChipActive : ""}`}
                    style={{
                      borderColor: importanceColorMap[level],
                      ...(taskImportance === level
                        ? { background: importanceColorMap[level], color: "#fff" }
                        : { color: importanceColorMap[level] }),
                    }}
                    onClick={() => setTaskImportance(level)}
                  >
                    {importanceLabelMap[level]}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className={styles.formField}>
            <label className={styles.formLabel}>所属分类</label>
            <div className={styles.categoryChips}>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  className={`${styles.catChip} ${taskCategoryId === cat.id ? styles.catChipActive : ""}`}
                  onClick={() => setTaskCategoryId(cat.id)}
                >
                  {cat.name}
                </button>
              ))}
              {categories.length === 0 && <span className={styles.hint}>请先创建分类</span>}
            </div>
          </div>
          <button
            className={styles.btnPrimary}
            onClick={handleAddTask}
            disabled={!taskTitle.trim() || taskCategoryId === null}
          >
            创建任务
          </button>
        </div>
      </div>

      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>分类列表</h2>
        {categories.length === 0 ? (
          <div className={styles.empty}>暂无分类，请先创建</div>
        ) : (
          <div className={styles.categoryList}>
            {categories.map((cat, index) => {
              const taskCount = tasks.filter((t) => t.categoryId === cat.id).length;
              const isEditing = editingCategoryId === cat.id;

              return (
                <div key={cat.id} className={styles.categoryCard}>
                  <div className={styles.categoryHeader}>
                    {isEditing ? (
                      <input
                        className={styles.inlineInput}
                        value={editCategoryName}
                        onChange={(e) => setEditCategoryName(e.target.value)}
                        onBlur={() => handleSaveRename(cat.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleSaveRename(cat.id);
                          if (e.key === "Escape") setEditingCategoryId(null);
                        }}
                        autoFocus
                      />
                    ) : (
                      <span className={styles.categoryName}>{cat.name}</span>
                    )}
                    <span className={styles.taskCount}>{taskCount} 个任务</span>
                  </div>
                  <div className={styles.categoryActions}>
                    <button
                      className={styles.iconBtn}
                      onClick={() => reorderCategory(cat.id, "up")}
                      disabled={index === 0}
                      title="上移"
                    >
                      <ChevronUp size={16} />
                    </button>
                    <button
                      className={styles.iconBtn}
                      onClick={() => reorderCategory(cat.id, "down")}
                      disabled={index === categories.length - 1}
                      title="下移"
                    >
                      <ChevronDown size={16} />
                    </button>
                    <button
                      className={styles.iconBtn}
                      onClick={() => handleStartRename(cat.id, cat.name)}
                      title="重命名"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      className={`${styles.iconBtn} ${styles.dangerBtn}`}
                      onClick={() => setDeleteTarget(cat.id)}
                      title="删除"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="删除分类"
        message="删除分类将同时删除该分类下的所有任务，确定要删除吗？"
        confirmLabel="删除"
        danger
        onConfirm={handleDeleteCategory}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
