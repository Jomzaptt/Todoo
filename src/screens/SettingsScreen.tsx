import { StyleSheet, Text, View } from "react-native";
import { colors } from "../theme";

const legend = [
  { label: "重要任务", color: colors.important },
  { label: "次要任务", color: colors.secondary },
  { label: "不重要任务", color: colors.minor },
  { label: "可选任务", color: colors.optional },
  { label: "紧急", color: colors.urgent },
  { label: "较急", color: colors.soon },
  { label: "一般", color: colors.normal },
  { label: "宽松", color: colors.relaxed },
];

export function SettingsScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>颜色图例</Text>
      {legend.map((item) => (
        <View key={item.label} style={styles.row}>
          <View style={[styles.dot, { backgroundColor: item.color }]} />
          <Text style={styles.label}>{item.label}</Text>
        </View>
      ))}
      <Text style={styles.tip}>界面遵循无 emoji、简洁卡片化风格。</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: 16,
  },
  title: {
    color: colors.text,
    fontSize: 22,
    fontWeight: "800",
    marginBottom: 14,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 99,
    marginRight: 10,
  },
  label: {
    color: colors.text,
    fontSize: 15,
  },
  tip: {
    color: colors.subText,
    marginTop: 14,
  },
});
