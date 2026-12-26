import { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { TaskCard } from "../components/TaskCard";
import { colors } from "../theme";
import { useTodoStore } from "../store/useTodoStore";
import { isOverdue } from "../utils/date";

export function TodayScreen() {
  const { loading, todayTasks, currentDate, categories, saveTask, setTaskProgress, toggleStrike, deleteTask } = useTodoStore();
  const [activeCategoryId, setActiveCategoryId] = useState<number | null>(null);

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

  const grouped = useMemo(() => {
    const map = new Map<string, typeof todayTasks>();
    for (const task of filteredTasks) {
      const key = task.categoryName;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(task);
    }
    for (const [, tasks] of map) {
      tasks.sort((a, b) => {
        const oA = isOverdue(a.deadline, currentDate) ? 1 : 0;
        const oB = isOverdue(b.deadline, currentDate) ? 1 : 0;
        return oB - oA;
      });
    }
    return Array.from(map.entries());
  }, [filteredTasks, currentDate]);

  const completedCount = todayTasks.filter((t) => t.isStriked).length;
  const totalCount = todayTasks.length;
  const overdueCount = todayTasks.filter((t) => !t.isStriked && t.progress < 100 && isOverdue(t.deadline, currentDate)).length;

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
            {overdueCount > 0 && (
              <Text style={styles.overdueStats}>  逾期 {overdueCount} 个</Text>
            )}
          </Text>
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
        ) : filteredTasks.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyTitle}>该分类暂无任务</Text>
          </View>
        ) : null}

        {/* 任务列表 */}
        {grouped.map(([categoryName, tasks]) => (
          <View key={categoryName}>
            <Text style={styles.groupHeader}>{categoryName}</Text>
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
  overdueStats: {
    color: colors.danger,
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
