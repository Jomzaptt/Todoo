# Todoo

Todoo 是一个跨端任务管理应用（电脑端 + 手机端 Monorepo），围绕分类管理、进度推进、艾森豪威尔四象限排序、每日归档与阶段结算设计。

## 仓库结构

```text
Todoo/
├─ apps/
│  ├─ desktop/        # 电脑端（Electron 33 + Vite 6 + React 18 + sql.js）
│  └─ mobile/         # 手机端（Expo 54 + React Native 0.81 + React 19 + expo-sqlite）
├─ packages/
│  └─ core/           # 共享核心包（@todoo/core：类型、配色、日期、四象限算法、Store 工厂）
├─ pnpm-workspace.yaml
└─ package.json
```

## 核心功能

- **今日待办**：按分类展示今日可见任务，支持 0-100 进度调节、逾期高亮与到达 100% 后划掉（不删除）
- **任务与分类**：分类增删改与排序，任务标题、备注、Deadline、重要程度（重要 / 次要 / 不重要 / 可选）编辑
- **每日建议**：结合重要程度与 Deadline 紧迫度按四象限（Q1 -> Q2 -> Q3 -> Q4）自动排序
- **已归档**：跨日自动执行 Rollover 归档历史完成任务，支持恢复或删除
- **阶段结算**：每日 / 每周 / 每月完成率统计与历史趋势

## 快速开始

需要 Node.js 与 `pnpm`：

```bash
pnpm install
```

### 电脑端

```bash
pnpm dev:desktop        # 启动 Electron + Vite 开发模式
pnpm build:desktop      # 类型检查并构建桌面端
```

### 手机端

```bash
pnpm dev:mobile         # 启动 Expo 开发服务
pnpm android:mobile     # 运行 Android
pnpm ios:mobile         # 运行 iOS
pnpm web:mobile         # 启动 Web 预览（localStorage）
```

### 全仓库类型检查

```bash
pnpm typecheck
```

## 版本与发布

安装包与 APK 均通过 GitHub Releases 分发，不提交到源码仓库：

- 电脑端：`desktop-vX.Y.Z`（历史旧版保留在 `archive/expo-electron-v1.0.0` 分支与 `v1.0.0` Release）
- 手机端：`mobile-vX.Y.Z`（原独立仓库 `Todoo_mobile` 已合并至 `apps/mobile` 并归档）

## 许可

[MIT](LICENSE)
