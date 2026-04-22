import { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { TaskCard } from "../components/TaskCard";
import { colors } from "../theme";
import { useTodoStore } from "../store/useTodoStore";
import { TaskWithCategory } from "../types";

type SortType = "default" | "importance" | "urgency" | "deadline";

const sortOptions: { key: SortType; label: string }[] = [
  { key: "default", label: "默认" },
  { key: "importance", label: "重要性" },
  { key: "urgency", label: "紧急度" },
  { key: "deadline", label: "截止日期" },
];

function compareByDeadline(a: TaskWithCategory, b: TaskWithCategory): number {
  if (!a.deadline && !b.deadline) return 0;
  if (!a.deadline) return 1;
  if (!b.deadline) return -1;
  return a.deadline.localeCompare(b.deadline);
}

function compareByImportance(a: TaskWithCategory, b: TaskWithCategory): number {
  const order = { important: 0, secondary: 1, minor: 2, optional: 3 };
  return order[a.importanceLevel] - order[b.importanceLevel];
}

function compareByUrgency(a: TaskWithCategory, b: TaskWithCategory, currentDate: string): number {
  const urgencyOrder = { urgent: 0, soon: 1, normal: 2, relaxed: 3 };
  const day = (d: string) => {
    const diff = new Date(d).getTime() - new Date(currentDate).getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };
  const urgency = (t: TaskWithCategory) => {
    if (!t.deadline) return 3;
    const days = day(t.deadline);
    if (days <= 1) return 0;
    if (days <= 3) return 1;
    if (days <= 7) return 2;
    return 3;
  };
  return urgencyOrder[urgency(a)] - urgencyOrder[urgency(b)];
}

export function TodayScreen() {
  const { loading, todayTasks, currentDate, categories, saveTask, setTaskProgress, toggleStrike, deleteTask } = useTodoStore();
  const [activeCategoryId, setActiveCategoryId] = useState<number | null>(null);
  const [sortType, setSortType] = useState<SortType>("default");
  const [showSortMenu, setShowSortMenu] = useState(false);

  const categoryChips = useMemo(
    () => [
      { id: null, name: "全部" },
      ...categories.map((c) => ({ id: c.id, name: c.name })),
    ],
    [categories]
  );

  const filteredTasks = useMemo(() => {
    if (activeCategoryId === null) return todayTasks;
    return todayTasks.filter((task) => task.categoryId === activeCategoryId);
  }, [todayTasks, activeCategoryId]);

  const sortedTasks = useMemo(() => {
    if (sortType === "default") return filteredTasks;
    const tasks = [...filteredTasks];
    switch (sortType) {
      case "importance":
        return tasks.sort(compareByImportance);
      case "urgency":
        return tasks.sort((a, b) => compareByUrgency(a, b, currentDate));
      case "deadline":
        return tasks.sort(compareByDeadline);
      default:
        return tasks;
    }
  }, [filteredTasks, sortType, currentDate]);

  const grouped = useMemo(() => {
    if (sortType !== "default") {
      return [{ categoryName: "", tasks: sortedTasks }];
    }
    const map = new Map<string, typeof todayTasks>();
    for (const task of sortedTasks) {
      const key = task.categoryName;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(task);
    }
    return Array.from(map.entries());
  }, [sortedTasks, sortType]);

  const completedCount = todayTasks.filter((t) => t.isStriked).length;
  const totalCount = todayTasks.length;

  if (loading) {
    return <ActivityIndicator style={styles.loader} color={colors.primary} />;
  }

  const isEmpty = todayTasks.length === 0;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <Text style={styles.title}>今日任务</Text>

        {/* 统计行 */}
        {!isEmpty && (
          <Text style={styles.statsText}>
            已完成 {completedCount} / {totalCount} 个任务
          </Text>
        )}

        {/* 排序行 */}
        {!isEmpty && (
          <View style={styles.sortRow}>
            <Pressable style={styles.sortBtn} onPress={() => setShowSortMenu(!showSortMenu)}>
              <Text style={styles.sortBtnText}>排序：{sortOptions.find((o) => o.key === sortType)?.label}</Text>
              <Text style={styles.sortArrow}>{showSortMenu ? "▲" : "▼"}</Text>
            </Pressable>
          </View>
        )}

        {/* 排序菜单 */}
        {showSortMenu && !isEmpty && (
          <View style={styles.sortMenu}>
            {sortOptions.map((opt) => (
              <Pressable
                key={opt.key}
                style={[styles.sortMenuItem, sortType === opt.key && styles.sortMenuItemActive]}
                onPress={() => {
                  setSortType(opt.key);
                  setShowSortMenu(false);
                }}
              >
                <Text style={[styles.sortMenuText, sortType === opt.key && styles.sortMenuTextActive]}>
                  {opt.label}
                </Text>
              </Pressable>
            ))}
          </View>
        )}

        {/* 分类筛选 */}
        {!isEmpty && (
          <View style={styles.filterRow}>
            {categoryChips.map((chip) => {
              const isActive = activeCategoryId === chip.id;
              return (
                <Pressable
                  key={chip.id ?? "all"}
                  style={[styles.filterChip, isActive && styles.filterChipActive]}
                  onPress={() => setActiveCategoryId(chip.id)}
                >
                  <Text style={[styles.filterText, isActive && styles.filterTextActive]}>{chip.name}</Text>
                </Pressable>
              );
            })}
          </View>
        )}

        {/* 空状态 */}
        {isEmpty ? (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyIcon}>*</Text>
            <Text style={styles.emptyTitle}>今日已清空</Text>
            <Text style={styles.emptySubtitle}>继续保持，效率满满</Text>
            <Text style={styles.emptyTip}>去「分类」添加新任务吧</Text>
          </View>
        ) : sortedTasks.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyTitle}>该分类暂无任务</Text>
          </View>
        ) : null}

        {/* 任务列表 */}
        {grouped.map(([categoryName, tasks]) => (
          <View key={categoryName || "sorted"}>
            {sortType === "default" && <Text style={styles.groupHeader}>{categoryName}</Text>}
            {tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                currentDate={currentDate}
                editable
                onSave={saveTask}
                onProgressChange={setTaskProgress}
                onToggleStrike={toggleStrike}
                onDelete={deleteTask}
              />
            ))}
          </View>
        ))}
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
  loader: {
    flex: 1,
    backgroundColor: colors.background,
  },
  title: {
    color: colors.text,
    fontSize: 22,
    fontWeight: "800",
  },
  statsText: {
    color: colors.success,
    fontSize: 13,
    marginTop: 4,
    fontWeight: "600",
  },
  sortRow: {
    marginTop: 10,
  },
  sortBtn: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: colors.card,
    gap: 6,
  },
  sortBtnText: {
    color: colors.subText,
    fontSize: 12,
    fontWeight: "600",
  },
  sortArrow: {
    color: colors.subText,
    fontSize: 10,
  },
  sortMenu: {
    marginTop: 6,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 4,
  },
  sortMenuItem: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  sortMenuItemActive: {
    backgroundColor: "#EAF1FF",
  },
  sortMenuText: {
    color: colors.subText,
    fontSize: 13,
  },
  sortMenuTextActive: {
    color: colors.primary,
    fontWeight: "700",
  },
  filterRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 10,
  },
  filterChip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: colors.card,
  },
  filterChipActive: {
    borderColor: colors.primary,
    backgroundColor: "#EAF1FF",
  },
  filterText: {
    color: colors.subText,
    fontWeight: "600",
    fontSize: 12,
  },
  filterTextActive: {
    color: colors.primary,
  },
  groupHeader: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "700",
    marginTop: 14,
    marginBottom: 6,
  },
  emptyWrap: {
    alignItems: "center",
    marginTop: 60,
    paddingHorizontal: 20,
  },
  emptyIcon: {
    fontSize: 56,
    color: colors.success,
    marginBottom: 16,
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 8,
  },
  emptySubtitle: {
    color: colors.success,
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 16,
  },
  emptyTip: {
    color: colors.subText,
    fontSize: 13,
  },
});
