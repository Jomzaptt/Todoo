import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTodoStore } from "../store/useTodoStore";
import { colors } from "../theme";
import { showConfirm } from "../utils/alert";

export function ArchivedScreen() {
  const { archivedTasks, unarchiveTask, deleteTask } = useTodoStore();

  const handleDelete = (taskId: number, title: string) => {
    showConfirm("确认删除", `确定要永久删除任务「${title}」吗？此操作不可撤销。", () => deleteTask(taskId));
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <Text style={styles.title}>已归档任务</Text>
        {archivedTasks.length === 0 ? (
          <Text style={styles.empty}>暂无已归档任务。</Text>
        ) : (
          archivedTasks.map((task) => (
            <View key={task.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={[styles.taskTitle, styles.striked]}>{task.title}</Text>
                <Text style={styles.meta}>完成日期: {task.strikedDate ?? "未知"}</Text>
                <Text style={styles.meta}>分类: {task.categoryName}</Text>
              </View>
              <View style={styles.actions}>
                <Pressable style={styles.actionBtn} onPress={() => unarchiveTask(task.id)}>
                  <Text style={styles.actionBtnText}>恢复</Text>
                </Pressable>
                <Pressable style={[styles.actionBtn, styles.dangerBtn]} onPress={() => handleDelete(task.id, task.title)}>
                  <Text style={[styles.actionBtnText, styles.dangerText]}>删除</Text>
                </Pressable>
              </View>
            </View>
          ))
        )}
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
    marginBottom: 10,
  },
  empty: {
    color: colors.subText,
    marginTop: 10,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 10,
  },
  cardHeader: {
    marginBottom: 10,
  },
  taskTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
  },
  striked: {
    textDecorationLine: "line-through",
    color: colors.subText,
  },
  meta: {
    color: colors.subText,
    fontSize: 13,
    marginTop: 4,
  },
  actions: {
    flexDirection: "row",
    gap: 8,
  },
  actionBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#F8FAFD",
  },
  dangerBtn: {
    borderColor: "#F1C5C5",
    backgroundColor: "#FFF4F4",
  },
  actionBtnText: {
    color: colors.subText,
    fontWeight: "600",
    fontSize: 14,
  },
  dangerText: {
    color: colors.danger,
  },
});