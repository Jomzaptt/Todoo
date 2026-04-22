import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTodoStore } from "../store/useTodoStore";
import { colors } from "../theme";
import { ImportanceLevel } from "../types";
import { formatDateLocal } from "../utils/date";
import { importanceLabelMap } from "../utils/priorities";
import { isDesktop } from "../utils/platform";

// 平台适配的组件
const DateTimePicker = isDesktop()
  ? require("../components/DateTimePicker.web").default
  : require("@react-native-community/datetimepicker").default;

const levelOptions: ImportanceLevel[] = ["important", "secondary", "minor", "optional"];

export function CategoriesScreen() {
  const { categories, tasks, addCategory, renameCategory, removeCategory, reorderCategory, addTask } = useTodoStore();
  const [categoryName, setCategoryName] = useState("");
  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(null);
  const [editingCategoryName, setEditingCategoryName] = useState("");
  const [taskTitle, setTaskTitle] = useState("");
  const [taskNote, setTaskNote] = useState("");
  const [taskDeadline, setTaskDeadline] = useState<string | null>(null);
  const [taskImportance, setTaskImportance] = useState<ImportanceLevel>("secondary");
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);

  const grouped = useMemo(
    () =>
      categories.map((category) => ({
        category,
        tasks: tasks.filter((task) => task.categoryId === category.id),
      })),
    [categories, tasks]
  );

  const onCreateCategory = async () => {
    const nextName = categoryName.trim();
    if (!nextName) {
      return;
    }
    await addCategory(nextName);
    setCategoryName("");
  };

  const onCreateTask = async () => {
    if (!taskTitle.trim() || !selectedCategoryId) {
      return;
    }
    await addTask({
      categoryId: selectedCategoryId,
      title: taskTitle.trim(),
      note: taskNote.trim(),
      deadline: taskDeadline,
      importanceLevel: taskImportance,
    });
    setTaskTitle("");
    setTaskNote("");
    setTaskDeadline(null);
    setTaskImportance("secondary");
  };

  const onPickDate = (event: DateTimePickerEvent, date?: Date) => {
    setShowDatePicker(false);
    if (event.type === "set" && date) {
      setTaskDeadline(formatDateLocal(date));
    }
  };

  const startEditingCategory = (categoryId: number, name: string) => {
    setEditingCategoryId(categoryId);
    setEditingCategoryName(name);
  };

  const saveCategoryName = async () => {
    const nextName = editingCategoryName.trim();
    if (!editingCategoryId || !nextName) {
      setEditingCategoryId(null);
      setEditingCategoryName("");
      return;
    }
    await renameCategory(editingCategoryId, nextName);
    setEditingCategoryId(null);
    setEditingCategoryName("");
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <Text style={styles.title}>分类与项目</Text>

      <View style={styles.block}>
        <Text style={styles.blockTitle}>创建分类</Text>
        <TextInput
          style={[styles.input, styles.singleLineInput]}
          value={categoryName}
          placeholder="例如：学习"
          placeholderTextColor={colors.subText}
          onChangeText={setCategoryName}
        />
        <Pressable style={styles.primaryBtn} onPress={onCreateCategory}>
          <Text style={styles.primaryBtnText}>添加分类</Text>
        </Pressable>
      </View>

      <View style={styles.block}>
        <Text style={styles.blockTitle}>创建任务</Text>
        <TextInput
          style={[styles.input, styles.singleLineInput]}
          value={taskTitle}
          placeholder="任务标题"
          placeholderTextColor={colors.subText}
          onChangeText={setTaskTitle}
        />
        <TextInput
          style={[styles.input, styles.noteInput]}
          value={taskNote}
          placeholder="备注"
          placeholderTextColor={colors.subText}
          multiline
          onChangeText={setTaskNote}
        />
        <View style={styles.deadlineRow}>
          <Text style={styles.metaText}>Deadline: {taskDeadline ?? "未设置"}</Text>
          <Pressable style={styles.ghostBtn} onPress={() => setShowDatePicker(true)}>
            <Text style={styles.ghostBtnText}>选择日期</Text>
          </Pressable>
        </View>
        {showDatePicker ? <DateTimePicker value={new Date()} mode="date" onChange={onPickDate} /> : null}

        <View style={styles.levelRow}>
          {levelOptions.map((level) => (
            <Pressable
              key={level}
              style={[styles.levelChip, taskImportance === level && styles.levelChipActive]}
              onPress={() => setTaskImportance(level)}
            >
              <Text style={styles.levelChipText}>{importanceLabelMap[level]}</Text>
            </Pressable>
          ))}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categorySelect}>
          {categories.map((category) => (
            <Pressable
              key={category.id}
              style={[styles.categoryChip, selectedCategoryId === category.id && styles.categoryChipActive]}
              onPress={() => setSelectedCategoryId(category.id)}
            >
              <Text style={styles.categoryChipText}>{category.name}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <Pressable style={[styles.primaryBtn, styles.fullBtn]} onPress={onCreateTask}>
          <Text style={styles.primaryBtnText}>保存任务</Text>
        </Pressable>
      </View>

      {grouped.map(({ category, tasks: categoryTasks }, index) => {
        const isEditing = editingCategoryId === category.id;
        return (
          <View key={category.id} style={styles.block}>
            <View style={styles.categoryHeader}>
              <View style={styles.categoryInfo}>
                {isEditing ? (
                  <TextInput
                    style={[styles.input, styles.categoryNameInput]}
                    value={editingCategoryName}
                    onChangeText={setEditingCategoryName}
                    onEndEditing={saveCategoryName}
                    autoFocus
                  />
                ) : (
                  <Text style={styles.blockTitle}>{category.name}</Text>
                )}
                <Text style={styles.empty}>任务数：{categoryTasks.length}</Text>
              </View>

              <View style={styles.categoryActions}>
                <Pressable
                  style={[styles.smallBtn, index === 0 && styles.disabledBtn]}
                  disabled={index === 0}
                  onPress={() => reorderCategory(category.id, "up")}
                >
                  <Text style={styles.smallBtnText}>上移</Text>
                </Pressable>
                <Pressable
                  style={[styles.smallBtn, index === grouped.length - 1 && styles.disabledBtn]}
                  disabled={index === grouped.length - 1}
                  onPress={() => reorderCategory(category.id, "down")}
                >
                  <Text style={styles.smallBtnText}>下移</Text>
                </Pressable>
                <Pressable
                  style={styles.smallBtn}
                  onPress={() => (isEditing ? saveCategoryName() : startEditingCategory(category.id, category.name))}
                >
                  <Text style={styles.smallBtnText}>{isEditing ? "保存" : "重命名"}</Text>
                </Pressable>
                <Pressable style={[styles.smallBtn, styles.dangerBtn]} onPress={() => removeCategory(category.id)}>
                  <Text style={[styles.smallBtnText, styles.dangerText]}>删除</Text>
                </Pressable>
              </View>
            </View>
          </View>
        );
      })}
    </ScrollView>
  </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 16,
    paddingBottom: 30,
  },
  title: {
    color: colors.text,
    fontSize: 22,
    fontWeight: "800",
    marginBottom: 12,
  },
  block: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
  },
  blockTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 8,
  },
  input: {
    backgroundColor: "#F8FAFD",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    color: colors.text,
    marginBottom: 8,
  },
  singleLineInput: {
    height: 48,
    paddingVertical: 0,
    textAlignVertical: "center",
  },
  noteInput: {
    minHeight: 60,
    textAlignVertical: "top",
  },
  categoryNameInput: {
    marginBottom: 4,
  },
  primaryBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  fullBtn: {
    marginTop: 10,
  },
  primaryBtnText: {
    color: "#FFF",
    fontWeight: "700",
  },
  ghostBtn: {
    backgroundColor: "#EAF1FF",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  ghostBtnText: {
    color: colors.primary,
    fontWeight: "700",
  },
  deadlineRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 2,
  },
  metaText: {
    color: colors.subText,
  },
  levelRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 10,
  },
  levelChip: {
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 99,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  levelChipActive: {
    borderColor: colors.primary,
    backgroundColor: "#EAF1FF",
  },
  levelChipText: {
    color: colors.subText,
    fontSize: 12,
  },
  categorySelect: {
    marginTop: 10,
    maxHeight: 40,
  },
  categoryChip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 8,
  },
  categoryChipActive: {
    borderColor: colors.primary,
    backgroundColor: "#EAF1FF",
  },
  categoryChipText: {
    color: colors.text,
    fontSize: 12,
  },
  empty: {
    color: colors.subText,
  },
  categoryHeader: {
    gap: 12,
  },
  categoryInfo: {
    gap: 2,
  },
  categoryActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  smallBtn: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: "#F8FAFD",
  },
  smallBtnText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "600",
  },
  dangerBtn: {
    borderColor: "#F1C5C5",
    backgroundColor: "#FFF4F4",
  },
  dangerText: {
    color: colors.danger,
  },
  disabledBtn: {
    opacity: 0.4,
  },
});
