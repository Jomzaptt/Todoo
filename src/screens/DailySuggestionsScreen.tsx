import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { SimpleTaskCard } from "../components/SimpleTaskCard";
import { useTodoStore } from "../store/useTodoStore";
import { colors } from "../theme";
import { Quadrant } from "../types";
import { getQuadrant, quadrantColorMap, quadrantLabelMap } from "../utils/priorities";

type FilterValue = "all" | Quadrant;

const filters: { key: FilterValue; label: string }[] = [
  { key: "all", label: "全部" },
  { key: "Q1", label: quadrantLabelMap.Q1 },
  { key: "Q2", label: quadrantLabelMap.Q2 },
  { key: "Q3", label: quadrantLabelMap.Q3 },
  { key: "Q4", label: quadrantLabelMap.Q4 },
];

export function DailySuggestionsScreen() {
  const { suggestedTasks, currentDate } = useTodoStore();
  const [activeFilter, setActiveFilter] = useState<FilterValue>("all");

  const filteredTasks = useMemo(() => {
    if (activeFilter === "all") {
      return suggestedTasks;
    }
    return suggestedTasks.filter((task) => getQuadrant(task, currentDate) === activeFilter);
  }, [activeFilter, currentDate, suggestedTasks]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <Text style={styles.title}>每日任务建议顺序</Text>
      <View style={styles.filterRow}>
        {filters.map((item) => {
          const isActive = activeFilter === item.key;
          const activeColor = item.key === "all" ? colors.primary : quadrantColorMap[item.key];
          return (
            <Pressable
              key={item.key}
              style={[styles.filterChip, isActive && { borderColor: activeColor, backgroundColor: `${activeColor}20` }]}
              onPress={() => setActiveFilter(item.key)}
            >
              <Text style={[styles.filterText, isActive && { color: activeColor }]}>{item.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {filteredTasks.length === 0 ? <Text style={styles.empty}>当前筛选下暂无任务。</Text> : null}
        {filteredTasks.map((task, index) => (
          <View key={task.id}>
            <Text style={styles.rank}>建议 {index + 1}</Text>
            <SimpleTaskCard task={task} currentDate={currentDate} />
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
  filterRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 10,
  },
  filterChip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  filterText: {
    color: colors.subText,
    fontWeight: "600",
    fontSize: 12,
  },
  rank: {
    color: colors.primary,
    fontWeight: "700",
    marginBottom: 6,
    marginTop: 4,
  },
  empty: {
    color: colors.subText,
  },
});
