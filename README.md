# Todoo

Todoo 是一个跨端任务管理应用，基于**单一响应式 Web 前端 + Rust Tauri v2（电脑端）+ Capacitor（Android 手机端）**统一架构构建，围绕分类管理、进度推进、艾森豪威尔四象限排序、每日归档与阶段结算设计。

## 架构与目录结构

```text
Todoo/
├─ src/
│  ├─ core/               # 领域模型、语义配色、日期工具、四象限排序、Zustand Store
│  ├─ storage/            # 统一 SQLite 仓库（sqlRepository）与三端驱动（Tauri / Capacitor / Web）
│  ├─ components/         # 响应式导航（宽屏左侧边栏 / 窄屏底部栏）与任务卡片
│  └─ screens/            # 统一页面（今日 / 任务 / 建议 / 归档 / 结算）
├─ src-tauri/             # Rust Tauri v2 桌面端（内置 rusqlite 原生 SQLite）
├─ android/               # Capacitor Android 手机端（内置 @capacitor-community/sqlite）
├─ capacitor.config.ts
├─ vite.config.ts
└─ package.json
```

## 核心功能

- **今日待办**：按分类展示今日可见任务，支持 0-100 进度调节、逾期高亮与到达 100% 后划掉（不删除）
- **任务与分类**：分类增删改与排序，任务标题、备注、截止日期、重要程度（重要 / 次要 / 不重要 / 可选）编辑
- **每日建议**：结合重要程度与截止日期紧迫度按四象限（Q1 -> Q2 -> Q3 -> Q4）自动排序
- **已归档**：跨日自动执行 Rollover 归档历史完成任务（满 7 天自动清理），支持恢复或删除
- **阶段结算**：每日 / 每周 / 每月完成率统计与历史趋势

## 快速开始

环境要求：Node.js + `pnpm`；构建桌面端需 Rust 工具链（MSVC），构建 Android 需 JDK 21 + Android SDK。

```bash
pnpm install
```

### Web 浏览器预览（localStorage）

```bash
pnpm dev
```

### 电脑端（Rust / Tauri v2）

```bash
pnpm dev:desktop          # 启动 Tauri 桌面开发窗口
pnpm build:desktop        # 编译打包原生桌面安装包（NSIS .exe）
```

### 手机端（Android / Capacitor）

```bash
pnpm sync:android         # 编译前端并同步至 Android 工程
cd android && ./gradlew assembleDebug
```

## 历史架构归档分支

- `archive/expo-electron-v1.0.0`：早期 Expo Web + Electron 28 版本
- `archive/monorepo-electron-rn`：Electron 33 + Expo React Native 双包 Monorepo 版本（对应 `mobile-v1.0.3` Release）

## 许可

[MIT](LICENSE)
