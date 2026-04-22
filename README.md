# Todoo

Todoo 是一个移动端计划管理应用（MVP），用于管理分类任务、进度推进与阶段结算，强调轻重缓急与每日执行建议。

## 核心功能

- 创建多个大类（分类）与对应的小项目（任务）
- 每个任务支持：
  - 拖动进度条（0-100）
  - 到 100% 后可划掉（不删除）
  - 备注编辑
  - Deadline 设置
  - 重要程度标注（重要/次要/不重要/可选）
- 每日自动更新：
  - 前一日已划掉任务在次日不再出现在今日待办
- 每日建议顺序：
  - 基于轻重（重要程度）+ 缓急（deadline）+ 四象限法则自动排序
- 结算页：
  - 每日 / 每周 / 每月完成率与成就反馈
- 视觉风格：
  - 简洁卡片化、统一颜色语义、无 emoji

## 技术栈

- React Native + Expo
- SQLite (`expo-sqlite`)
- Zustand
- React Navigation
- dayjs

## 快速开始

## 1) 安装依赖

```bash
npm install
```

## 2) 启动开发

```bash
npm run start
```

或直接运行：

```bash
npm run android
npm run ios
npm run web
```

## 项目结构

```text
.
├─ App.tsx
├─ src
│  ├─ components
│  │  └─ TaskCard.tsx
│  ├─ screens
│  │  ├─ TodayScreen.tsx
│  │  ├─ CategoriesScreen.tsx
│  │  ├─ SettlementScreen.tsx
│  │  └─ SettingsScreen.tsx
│  ├─ store
│  │  └─ useTodoStore.ts
│  ├─ utils
│  │  ├─ date.ts
│  │  └─ priorities.ts
│  ├─ db.ts
│  ├─ theme.ts
│  └─ types.ts
└─ package.json
```

## 关键业务规则

- 任务进度到 100% 才允许“划掉”
- “划掉”代表完成，不会删除原任务记录
- 新一天会执行 rollover：
  - 非当天划掉的已完成任务会归档，不再进入今日待办
- 今日待办默认按四象限排序：
  - Q1（重要且紧急）→ Q2（重要不紧急）→ Q3（不重要但紧急）→ Q4（不重要不紧急）
  - 同象限按 deadline 更近优先

## 已实现页面

- 今日：展示建议顺序和任务卡片
- 分类：分类管理与任务创建/编辑
- 结算：日周月完成率与成就文案
- 设置：颜色语义图例

## 后续可扩展方向

- 任务历史复盘视图（按天回看）
- 结算维度增强（延迟数、连续达成天数）
- 数据导出/导入
- 本地备份与恢复
- 云同步与账号体系

## 许可

当前仓库未声明开源许可，如需开源请补充 `LICENSE` 文件。
"# Todoo_mobile"  
"# Todoo"  
