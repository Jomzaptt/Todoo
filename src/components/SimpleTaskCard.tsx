import { StyleSheet, Text, View } from "react-native";
import { colors } from "../theme";
import { TaskWithCategory } from "../types";
import { getQuadrant, quadrantColorMap, quadrantLabelMap } from "../utils/priorities";

interface SimpleTaskCardProps {
  task: TaskWithCategory;
  currentDate: string;
}

export function SimpleTaskCard({ task, currentDate }: SimpleTaskCardProps) {
  const quadrant = getQuadrant(task, currentDate);

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{task.title}</Text>
      <Text style={styles.category}>{task.categoryName}</Text>
      <View style={[styles.quadrantBadge, { backgroundColor: quadrantColorMap[quadrant] }]}>
        <Text style={styles.quadrantText}>{quadrantLabelMap[quadrant]}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  title: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 4,
  },
  category: {
    color: colors.subText,
    fontSize: 14,
    marginBottom: 8,
  },
  quadrantBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  quadrantText: {
    color: "#FFF",
    fontSize: 13,
    fontWeight: "600",
  },
});