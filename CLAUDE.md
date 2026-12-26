# CLAUDE.md

Todoo is a pnpm monorepo containing the desktop app (`apps/desktop`), mobile app (`apps/mobile`), and shared domain core (`packages/core`).

## Workspace Commands

```bash
pnpm install              # Install all workspace dependencies
pnpm dev:desktop          # Start Electron + Vite desktop dev server
pnpm build:desktop        # Typecheck and build desktop app
pnpm dev:mobile           # Start Expo dev server
pnpm android:mobile       # Run Android build
pnpm ios:mobile           # Run iOS build
pnpm web:mobile           # Run Expo web preview
pnpm typecheck            # Run TypeScript checks across all apps
```

## Architecture

### Shared Core (`packages/core` -> `@todoo/core`)
- Pure TypeScript (only depends on `dayjs`, zero React/Zustand/UI deps — safe for Electron main process, desktop React 18, and mobile React 19):
  - `types.ts`: `Category`, `Task`, `TaskWithCategory`, `ImportanceLevel`, `UrgencyLevel`, `Quadrant`, `PeriodType`, `SettlementData`, `SettlementSnapshot`, `TodoRepository`
  - `theme.ts`: semantic `colors` palette
  - `date.ts`: `todayKey`, `getWeekKey`, `getMonthKey`, `daysUntil`, `formatDateLocal`, `isOverdue`, `getOverdueDays`, `getWeekDateRange`, `getMonthDateRange`
  - `priorities.ts`: Eisenhower Matrix labels/colors, `getUrgency`, `getQuadrant`, `sortBySuggestion`
  - `store.ts`: `createTodoStoreSlice(repo)` framework-agnostic store slice consumed by each app's own `zustand` `create(...)`.

### Desktop (`apps/desktop` -> `@todoo/desktop`)
- Electron 33 + Vite 6 + React 18 + CSS Modules + `sql.js` (`todoo.db` in `app.getPath('userData')`).
- Main process (`electron/database.ts`, `electron/main.ts`, `electron/preload.ts`) exposes `window.electronAPI`; renderer wraps it in `src/api.ts` implementing `TodoRepository`.

### Mobile (`apps/mobile` -> `@todoo/mobile`)
- Expo 54 + React Native 0.81 + React 19 + React Navigation bottom tabs.
- `src/db.ts` implements `TodoRepository` with dual storage (`expo-sqlite` on native, `localStorage` on web).

### SQLite Schema (Shared Contract)
Both desktop and mobile maintain 5 matching tables: `categories`, `tasks`, `task_daily_state`, `settlement_snapshots`, `app_meta`. Any schema change must be applied to both `apps/desktop/electron/database.ts` and `apps/mobile/src/db.ts`.

### Screens (Both Apps)
- Today (`今日`)
- Categories (`分类` / `任务`)
- Suggestions (`建议`)
- Archived (`归档`)
- Settlement (`结算`)

## Business Rules & Conventions
- Progress must reach 100% before a task can be struck (`isStriked`); struck tasks are not deleted.
- Daily rollover archives tasks struck on a previous day (`isArchived: true`).
- Suggestion ordering: Q1 -> Q2 -> Q3 -> Q4 (`important` & `secondary` count as important; `daysUntil <= 3` counts as urgent), then earlier deadline (overdue first), then lower progress.
- UI language is Chinese; **no emoji in UI**.
- Never commit `*.apk`, `*.exe`, `*.log`, `dist/`, `dist-electron/`, `release/`, or `.claude/`.
