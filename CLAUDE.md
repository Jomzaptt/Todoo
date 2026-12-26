# CLAUDE.md

Todoo is a unified cross-platform task management app: one responsive React 19 + Vite 6 + CSS Modules frontend wrapped by **Tauri v2 (Rust)** on desktop (`src-tauri/`) and **Capacitor 9** on Android (`android/`).

## Commands

```bash
pnpm install              # Install dependencies
pnpm dev                  # Run Vite browser preview (localStorage fallback)
pnpm typecheck            # Run TypeScript check
pnpm build                # Typecheck and build dist/
pnpm dev:desktop          # Launch Tauri v2 desktop dev window
pnpm build:desktop        # Build native Rust desktop binary & NSIS installer
pnpm sync:android         # Build dist/ and sync Capacitor Android project
```

## Architecture

### Domain Core (`src/core/`)
- `types.ts`: `Category`, `Task`, `TaskWithCategory`, `ImportanceLevel`, `UrgencyLevel`, `Quadrant`, `PeriodType`, `SettlementData`, `SettlementSnapshot`, `TodoRepository`
- `theme.ts`: semantic `colors` palette
- `date.ts`: `todayKey`, `getWeekKey`, `getMonthKey`, `daysUntil`, `formatDateLocal`, `isOverdue`, `getOverdueDays`, `getWeekDateRange`, `getMonthDateRange`
- `priorities.ts`: Eisenhower Matrix labels/colors, `getUrgency`, `getQuadrant`, `sortBySuggestion`
- `store.ts`: `createTodoStoreSlice(repo)` consumed by `src/store/useTodoStore.ts`

### Unified Storage (`src/storage/`)
- `sqlRepository.ts`: single source of truth for all SQLite DDL (`categories`, `tasks`, `task_daily_state`, `settlement_snapshots`, `app_meta`), CRUD, 7-day rollover archival/cleanup, and settlement snapshot aggregation.
- `driver.ts` + `index.ts` auto-selects platform driver at runtime:
  - **Desktop (`tauriDriver.ts`)**: invokes Rust commands `db_exec`, `db_run`, `db_query` backed by bundled `rusqlite` (`todoo.db` in `app_data_dir`, WAL enabled) in `src-tauri/src/lib.rs`.
  - **Android (`capacitorDriver.ts`)**: uses `@capacitor-community/sqlite` (`todoo` database).
  - **Browser (`webRepository.ts`)**: `localStorage` fallback for `pnpm dev`.

### Responsive UI (`src/components/`, `src/screens/`)
- Breakpoint at `768px`: left `220px` sidebar on desktop, fixed bottom 5-tab navigation bar with `env(safe-area-inset-top/bottom)` on mobile.
- Screens: `TodayScreen`, `CategoriesScreen`, `SuggestionsScreen`, `ArchivedScreen`, `SettlementScreen`.
- Task inputs and progress sliders buffer drafts locally and commit on blur / pointer-up to avoid per-keystroke SQL churn.

## Business Rules & Conventions
- Progress must reach 100% before a task can be struck (`isStriked`).
- Daily rollover archives tasks struck on earlier days and purges archived tasks older than 7 days.
- Suggestion ordering: Q1 -> Q2 -> Q3 -> Q4 (`important` & `secondary` count as important; `daysUntil <= 3` counts as urgent), then earlier deadline, then lower progress.
- UI text is in Chinese; **no emoji in UI**.
- Never commit `*.apk`, `*.exe`, `*.msi`, `*.log`, `dist/`, `src-tauri/target/`, `android/app/build/`, or `.claude/`.
