import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors } from "@todoo/core";
import { useTodoStore } from "../store/useTodoStore";

const renderAchievement = (rate: number): string => {
  if (rate >= 90) return "完成度非常高，执行稳定。";
  if (rate >= 70) return "节奏优秀，继续保持。";
  if (rate >= 40) return "基础不错，建议优先处理重要且紧急任务。";
  return "先从一个最紧急且最重要任务开始。";
};

export function SettlementScreen() {
  const { dailySettlement, weeklySettlement, monthlySettlement, settlementHistory, loadSettlementHistory } = useTodoStore();
  const [historyType, setHistoryType] = useState<"day" | "week" | "month">("day");

  useEffect(() => {
    loadSettlementHistory(historyType, 30);
  }, [historyType, loadSettlementHistory]);

  const cards = [
    { title: "每日结算", data: dailySettlement },
    { title: "每周结算", data: weeklySettlement },
    { title: "每月结算", data: monthlySettlement },
  ];

  const historyFilters = [
    { key: "day" as const, label: "每日" },
    { key: "week" as const, label: "每周" },
    { key: "month" as const, label: "每月" },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <Text style={styles.title}>结算与成就</Text>
      {cards.map((card) => (
        <View key={card.title} style={styles.card}>
          <Text style={styles.cardTitle}>{card.title}</Text>
          <Text style={styles.metric}>完成率 {card.data.completionRate}%</Text>
          <Text style={styles.meta}>
            完成 {card.data.completed} / {card.data.total}
          </Text>
          <View style={styles.progressTrack}>
            <View style={[styles.progressInner, { width: `${Math.min(100, card.data.completionRate)}%` }]} />
          </View>
          <Text style={styles.achievement}>{renderAchievement(card.data.completionRate)}</Text>
        </View>
      ))}

      <Text style={styles.sectionTitle}>历史记录</Text>
      <View style={styles.filterRow}>
        {historyFilters.map((item) => {
          const isActive = historyType === item.key;
          return (
            <Pressable
              key={item.key}
              style={[styles.filterChip, isActive && styles.filterChipActive]}
              onPress={() => setHistoryType(item.key)}
            >
              <Text style={[styles.filterText, isActive && styles.filterTextActive]}>{item.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {settlementHistory.length === 0 ? (
        <Text style={styles.empty}>暂无历史数据。</Text>
      ) : (
        settlementHistory.map((snapshot) => (
          <View key={`${snapshot.periodType}-${snapshot.periodKey}`} style={styles.historyCard}>
            <View style={styles.historyHeader}>
              <Text style={styles.historyPeriodKey}>{snapshot.periodKey}</Text>
              <Text style={styles.historyRate}>{snapshot.completionRate}%</Text>
            </View>
            <Text style={styles.historyMeta}>
              完成 {snapshot.completed} / {snapshot.total}
            </Text>
            <View style={styles.progressTrack}>
              <View style={[styles.progressInner, { width: `${Math.min(100, snapshot.completionRate)}%` }]} />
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
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 12,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "700",
    marginBottom: 8,
  },
  metric: {
    color: colors.primary,
    fontSize: 18,
    fontWeight: "800",
  },
  meta: {
    color: colors.subText,
    marginTop: 3,
  },
  progressTrack: {
    marginTop: 10,
    height: 10,
    borderRadius: 8,
    backgroundColor: "#E9EEF6",
    overflow: "hidden",
  },
  progressInner: {
    height: "100%",
    backgroundColor: colors.success,
  },
  achievement: {
    marginTop: 10,
    color: colors.text,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "700",
    marginTop: 20,
    marginBottom: 10,
  },
  filterRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  filterChip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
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
  historyCard: {
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    marginBottom: 10,
  },
  historyHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  historyPeriodKey: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "600",
  },
  historyRate: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: "800",
  },
  historyMeta: {
    color: colors.subText,
    fontSize: 13,
    marginBottom: 6,
  },
  empty: {
    color: colors.subText,
    marginTop: 8,
  },
});
