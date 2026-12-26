import { useCallback, useMemo, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTodoStore } from "../store/useTodoStore";
import { colors } from "../theme";
import { TaskWithCategory } from "../types";

export function ArchivedTasksScreen() {
  const { archivedTasks, unarchiveTask, deleteTask } = useTodoStore();

  const handleUnarchive = useCallback(
    async (taskId: number) => {
      try {
        await unarchiveTask(taskId);
      } catch {
        Alert.alert("恢复失败", "请稍后重试");
      }
    },
    [unarchiveTask]
  );

  const handleDelete = useCallback(
    async (taskId: number, title: string) => {
      Alert.alert("确认删除", `确定要永久删除任务「${title}」吗？`, [
        { text: "取消", style: "cancel" },
        {
          text: "删除",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteTask(taskId);
            } catch {
              Alert.alert("删除失败", "请稍后重试");
            }
          },
        },
      ]);
    },
    [deleteTask]
  );
  const [activeCategoryId, setActiveCategoryId] = useState<number | null>(null);

  const categoryChips = useMemo(
    () => [
      { id: null, name: "全部" },
      ...Array.from(new Map(archivedTasks.map((t) => [t.categoryId, t.categoryName])).entries()).map(
        ([id, name]) => ({ id, name })
      ),
    ],
    [archivedTasks]
  );

  const filteredTasks = useMemo(() => {
    if (activeCategoryId === null) return archivedTasks;
    return archivedTasks.filter((task) => task.categoryId === activeCategoryId);
  }, [archivedTasks, activeCategoryId]);

  const grouped = useMemo(() => {
    const map = new Map<string, TaskWithCategory[]>();
    for (const task of filteredTasks) {
      const key = task.categoryName;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(task);
    }
    return Array.from(map.entries());
  }, [filteredTasks]);

  const isEmpty = archivedTasks.length === 0;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <Text style={styles.title}>归档</Text>
        <Text style={styles.subtitle}>划掉后隔日自动归档，归档7天后自动删除</Text>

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

        {isEmpty ? (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyIcon}>*</Text>
            <Text style={styles.emptyTitle}>暂无归档任务</Text>
            <Text style={styles.emptySubtitle}>完成并划掉任务，次日将归档至此</Text>
            <Text style={styles.emptyTip}>归档7天后自动删除</Text>
          </View>
        ) : filteredTasks.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyTitle}>该分类暂无归档任务</Text>
          </View>
        ) : null}

        {grouped.map(([categoryName, tasks]) => (
          <View key={categoryName}>
            <Text style={styles.groupHeader}>{categoryName}</Text>
            {tasks.map((task) => (
              <View key={task.id} style={styles.card}>
                <View style={styles.headerRow}>
                  <Text style={[styles.titleText, styles.striked]}>{task.title}</Text>
                </View>
                <View style={styles.metaRow}>
                  <Text style={styles.metaText}>
                    进度 {task.progress}% · 划掉日期 {task.strikedDate ?? "未知"}
                  </Text>
                </View>
                <View style={styles.actionRow}>
                  <Pressable
                    style={styles.ghostBtn}
                    onPress={() => handleUnarchive(task.id)}
                  >
                    <Text style={styles.ghostBtnText}>恢复</Text>
                  </Pressable>
                  <Pressable
                    style={styles.dangerBtn}
                    onPress={() => handleDelete(task.id, task.title)}
                  >
                    <Text style={styles.dangerBtnText}>删除</Text>
                  </Pressable>
                </View>
              </View>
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
  title: {
    color: colors.text,
    fontSize: 22,
    fontWeight: "800",
  },
  subtitle: {
    color: colors.subText,
    fontSize: 13,
    marginTop: 4,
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
    color: colors.subText,
    fontSize: 15,
    marginBottom: 8,
  },
  emptyTip: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: "600",
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  titleText: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
  },
  striked: {
    textDecorationLine: "line-through",
    color: colors.subText,
  },
  metaRow: {
    marginTop: 4,
  },
  metaText: {
    color: colors.subText,
    fontSize: 13,
  },
  actionRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 10,
  },
  ghostBtn: {
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: "#EAF1FF",
  },
  ghostBtnText: {
    color: colors.primary,
    fontWeight: "700",
    fontSize: 13,
  },
  dangerBtn: {
    borderWidth: 1,
    borderColor: "#F1C5C5",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: "#FFF4F4",
  },
  dangerBtnText: {
    color: colors.danger,
    fontWeight: "700",
    fontSize: 13,
  },
});
