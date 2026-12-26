import DateTimePicker, { DateTimePickerEvent } from "@react-native-community/datetimepicker";
import Slider from "@react-native-community/slider";
import { useEffect, useState } from "react";
import { Alert, Animated, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { colors } from "../theme";
import { ImportanceLevel, TaskWithCategory } from "../types";
import { formatDateLocal, getOverdueDays } from "../utils/date";
import {
  getQuadrant,
  getUrgency,
  importanceColorMap,
  importanceLabelMap,
  quadrantColorMap,
  quadrantLabelMap,
  urgencyColorMap,
  urgencyLabelMap,
} from "../utils/priorities";

interface TaskCardProps {
  task: TaskWithCategory;
  currentDate: string;
  editable?: boolean;
  onSave: (taskId: number, patch: Partial<TaskWithCategory>) => void;
  onProgressChange: (taskId: number, progress: number) => void;
  onToggleStrike: (taskId: number, isStriked: boolean) => void;
  onDelete?: (taskId: number) => void;
}

const levels: ImportanceLevel[] = ["important", "secondary", "minor", "optional"];

export function TaskCard({ task, currentDate, editable = false, onSave, onProgressChange, onToggleStrike, onDelete }: TaskCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [titleDraft, setTitleDraft] = useState(task.title);
  const [noteDraft, setNoteDraft] = useState(task.note);
  const [progressDraft, setProgressDraft] = useState(task.progress);
  const [rotateAnim] = useState(new Animated.Value(0));
  const urgency = getUrgency(task, currentDate);
  const quadrant = getQuadrant(task, currentDate);
  const isComplete = task.progress >= 100;
  const overdueDays = getOverdueDays(task.deadline, currentDate);
  const overdueBandColor = !task.isStriked && !isComplete && overdueDays > 0
    ? (overdueDays <= 3 ? colors.warning : colors.danger)
    : null;

  useEffect(() => {
    setTitleDraft(task.title);
  }, [task.title]);

  useEffect(() => {
    setNoteDraft(task.note);
  }, [task.note]);

  useEffect(() => {
    setProgressDraft(task.progress);
  }, [task.progress]);

  const toggleExpand = () => {
    const to = expanded ? 0 : 1;
    Animated.timing(rotateAnim, {
      toValue: to,
      duration: 200,
      useNativeDriver: true,
    }).start();
    setExpanded(!expanded);
  };

  const handleDateChange = (event: DateTimePickerEvent, date?: Date) => {
    setShowDatePicker(false);
    if (event.type === "set" && date) {
      onSave(task.id, { deadline: formatDateLocal(date) });
    }
  };

  const handleTitleBlur = () => {
    const nextTitle = titleDraft.trim();
    if (!editable || !nextTitle || nextTitle === task.title) {
      setTitleDraft(task.title);
      return;
    }
    onSave(task.id, { title: nextTitle });
  };

  const handleNoteBlur = () => {
    if (!editable || noteDraft === task.note) {
      setNoteDraft(task.note);
      return;
    }
    onSave(task.id, { note: noteDraft });
  };

  const chevronRotate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "180deg"],
  });

  return (
    <View style={[styles.card, overdueBandColor ? { borderLeftWidth: 4, borderLeftColor: overdueBandColor } : null]}>
      {/* 基础信息行：划掉图标 + 标题 + 展开图标 */}
      <View style={styles.headerRow}>
        <Pressable
          style={styles.strikeBtn}
          onPress={() => {
            if (isComplete) {
              onToggleStrike(task.id, task.isStriked);
            }
          }}
          disabled={!isComplete}
        >
          <Text style={[styles.strikeIcon, task.isStriked && styles.strikeIconStruck, !isComplete && styles.strikeIconDisabled]}>
            {task.isStriked ? "✓" : "○"}
          </Text>
        </Pressable>

        <Pressable
          style={styles.titleWrap}
          onPress={() => {
            if (isComplete) {
              onToggleStrike(task.id, task.isStriked);
            }
          }}
        >
          {editable && !isComplete ? (
            <TextInput
              style={[styles.titleInput, task.isStriked && styles.striked]}
              value={titleDraft}
              onChangeText={setTitleDraft}
              onEndEditing={handleTitleBlur}
              placeholder="点击编辑标题"
              placeholderTextColor={colors.subText}
            />
          ) : (
            <Text style={[styles.title, task.isStriked && styles.striked, isComplete && !task.isStriked && styles.titleReady]}>{task.title}</Text>
          )}
        </Pressable>

        <Pressable onPress={toggleExpand} style={styles.chevronWrap}>
          <Animated.Text style={[styles.chevron, { transform: [{ rotate: chevronRotate }] }]}>
            {expanded ? "▲" : "▼"}
          </Animated.Text>
        </Pressable>
      </View>

      <View style={styles.categoryRow}>
        <Text style={styles.category}>{task.categoryName}</Text>
        {isComplete && !task.isStriked && (
          <Text style={styles.readyHint}>点击标题或左侧图标可划掉</Text>
        )}
        {task.isStriked && <Text style={styles.strikedHint}>已划掉，点击可恢复</Text>}
      </View>

      {/* 进度条始终显示 */}
      <View style={styles.progressRow}>
        <Slider
          style={styles.slider}
          value={progressDraft}
          minimumValue={0}
          maximumValue={100}
          step={1}
          minimumTrackTintColor={isComplete ? colors.success : colors.primary}
          maximumTrackTintColor={colors.border}
          thumbTintColor={isComplete ? colors.success : colors.primary}
          onValueChange={(value) => setProgressDraft(value)}
          onSlidingComplete={(value) => {
            setProgressDraft(value);
            onProgressChange(task.id, value);
          }}
        />
        <Text style={[styles.progressText, isComplete && styles.progressComplete]}>{progressDraft}%</Text>
      </View>

      {/* 展开详情 */}
      {expanded && (
        <View style={styles.expandedContent}>
          {task.note || editable ? (
            <TextInput
              style={[styles.input, styles.noteInput]}
              value={noteDraft}
              editable={editable}
              multiline
              placeholder={editable ? "添加备注..." : "备注"}
              placeholderTextColor={colors.subText}
              onChangeText={setNoteDraft}
              onEndEditing={handleNoteBlur}
            />
          ) : null}

          <View style={styles.deadlineRow}>
            <Text style={styles.metaText}>Deadline: {task.deadline ?? "未设置"}</Text>
            {editable ? (
              <Pressable style={styles.metaAction} onPress={() => setShowDatePicker(true)}>
                <Text style={styles.metaActionText}>选择日期</Text>
              </Pressable>
            ) : null}
          </View>
          {overdueBandColor && (
            <Text style={[styles.overdueText, { color: overdueBandColor }]}>
              已逾期 {overdueDays} 天
            </Text>
          )}
          {showDatePicker ? (
            <DateTimePicker
              value={task.deadline ? new Date(task.deadline) : new Date()}
              mode="date"
              display="spinner"
              onChange={handleDateChange}
            />
          ) : null}

          <View style={styles.badges}>
            <View style={[styles.badge, { backgroundColor: importanceColorMap[task.importanceLevel] }]}>
              <Text style={styles.badgeText}>{importanceLabelMap[task.importanceLevel]}</Text>
            </View>
            <View style={[styles.badge, { backgroundColor: urgencyColorMap[urgency] }]}>
              <Text style={styles.badgeText}>{urgencyLabelMap[urgency]}</Text>
            </View>
            <View style={[styles.badge, { backgroundColor: quadrantColorMap[quadrant] }]}>
              <Text style={styles.badgeText}>{quadrantLabelMap[quadrant]}</Text>
            </View>
          </View>

          {editable ? (
            <View style={styles.levelRow}>
              {levels.map((level) => (
                <Pressable
                  key={level}
                  style={[styles.levelBtn, task.importanceLevel === level && { borderColor: importanceColorMap[level] }]}
                  onPress={() => onSave(task.id, { importanceLevel: level })}
                >
                  <Text style={styles.levelText}>{importanceLabelMap[level]}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}

          {editable && onDelete ? (
            <Pressable
              style={styles.deleteBtn}
              onPress={() => {
                Alert.alert("确认删除", `确定要删除任务「${task.title}」吗？此操作不可撤销。`, [
                  { text: "取消", style: "cancel" },
                  { text: "删除", style: "destructive", onPress: () => onDelete(task.id) },
                ]);
              }}
            >
              <Text style={styles.deleteBtnText}>删除</Text>
            </Pressable>
          ) : null}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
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
  strikeBtn: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 6,
  },
  strikeIcon: {
    fontSize: 22,
    color: colors.border,
  },
  strikeIconStruck: {
    color: colors.success,
  },
  strikeIconDisabled: {
    color: colors.border,
  },
  titleWrap: {
    flex: 1,
  },
  title: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
  },
  titleInput: {
    color: colors.text,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "700",
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    minHeight: 30,
    paddingTop: 2,
    paddingBottom: 6,
    textAlignVertical: "center",
    includeFontPadding: false,
  },
  titleReady: {
    color: colors.success,
  },
  striked: {
    textDecorationLine: "line-through",
    color: colors.subText,
  },
  chevronWrap: {
    paddingLeft: 8,
    paddingVertical: 4,
  },
  chevron: {
    fontSize: 14,
    color: colors.subText,
  },
  categoryRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
    gap: 8,
  },
  category: {
    color: colors.subText,
    fontSize: 13,
  },
  readyHint: {
    color: colors.success,
    fontSize: 12,
    fontWeight: "600",
  },
  strikedHint: {
    color: colors.subText,
    fontSize: 12,
  },
  progressRow: {
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
  },
  slider: {
    flex: 1,
  },
  progressText: {
    width: 46,
    textAlign: "right",
    color: colors.text,
    fontWeight: "700",
  },
  progressComplete: {
    color: colors.success,
  },
  expandedContent: {
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 10,
  },
  input: {
    backgroundColor: "#F8FAFD",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    color: colors.text,
  },
  noteInput: {
    minHeight: 55,
    textAlignVertical: "top",
  },
  deadlineRow: {
    marginTop: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  metaText: {
    color: colors.subText,
  },
  metaAction: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: "#EAF1FF",
  },
  metaActionText: {
    color: colors.primary,
    fontWeight: "600",
  },
  badges: {
    flexDirection: "row",
    gap: 8,
    marginTop: 10,
    flexWrap: "wrap",
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeText: {
    color: "#FFF",
    fontSize: 12,
    fontWeight: "600",
  },
  levelRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 10,
  },
  levelBtn: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  levelText: {
    color: colors.subText,
    fontSize: 12,
  },
  deleteBtn: {
    marginTop: 10,
    alignSelf: "flex-end",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: "#FFF4F4",
    borderWidth: 1,
    borderColor: "#F1C5C5",
  },
  deleteBtnText: {
    color: colors.danger,
    fontWeight: "700",
    fontSize: 14,
  },
  overdueText: {
    marginTop: 4,
    fontSize: 13,
    fontWeight: "700",
  },
});
