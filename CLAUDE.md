# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Todoo is a mobile task management app (MVP) built with React Native + Expo. It emphasizes priority-based task ordering using the Eisenhower Matrix (四象限法则), daily rollover, and settlement tracking.

## Commands

### Development
```bash
npm install          # Install dependencies
npm start            # Start Expo dev server (choose platform)
npm run android      # Start on Android
npm run ios          # Start on iOS
npm run web          # Start on web (localStorage-based)
```

### Building for Production
```bash
# Build Android APK using EAS (requires EAS CLI and login)
eas build -p android --profile preview   # Build preview APK
eas build -p android --profile production # Build production AAB/APK

# Build for iOS (requires Apple Developer account)
eas build -p ios --profile preview

# Web build (outputs to `dist/`)
expo export --platform web
```

### Other Useful Commands
```bash
# Prebuild native projects (iOS/Android directories)
npx expo prebuild

# TypeScript type checking (no emit)
npx tsc --noEmit
```

## Architecture

### Data Layer (`src/db.ts`)
- **Dual storage**: SQLite on native, localStorage on web (`isWeb` flag)
- **Key tables**: `categories`, `tasks`, `task_daily_state`, `settlement_snapshots`, `app_meta`
- **Daily rollover**: `runDailyRollover()` archives completed tasks from previous days
- **Settlement snapshots**: Pre-computed daily/weekly/monthly completion stats

### State Management (`src/store/useTodoStore.ts`)
Zustand store that wraps all db operations. Always call `refresh()` after mutations to sync UI. The store handles:
- Initialization with daily rollover check
- Task/category CRUD operations
- Settlement data aggregation

### Business Rules
1. **Task completion**: Progress must reach 100% before striking (划掉). Struck tasks are NOT deleted.
2. **Daily rollover**: Tasks struck on a different day are archived (`isArchived: true`) and hidden from today's list.
3. **Suggestion ordering**: Uses `sortBySuggestion()` in `src/utils/priorities.ts`:
   - Quadrant priority: Q1 (重要且紧急) → Q2 → Q3 → Q4
   - Within same quadrant: earlier deadline first, then lower progress
   - Urgency is derived from `daysUntil(deadline)`: ≤1=urgent, ≤3=soon, ≤7=normal, >7=relaxed
   - Importance levels: `important` and `secondary` count as "important" for quadrant calculation

### Theme (`src/theme.ts`)
Semantic color constants. Importance levels map to specific colors (important=danger red, secondary=warning orange, minor=primary blue, optional=muted gray).

### Types (`src/types.ts`)
Core types: `Category`, `Task`, `TaskWithCategory`, `ImportanceLevel`, `UrgencyLevel`, `Quadrant`, `SettlementData`.

## Screens
- **TodayScreen**: Shows today's visible tasks (not archived, not struck on different day)
- **CategoriesScreen**: Manage categories and tasks within them
- **DailySuggestionsScreen**: Tasks sorted by priority suggestion
- **SettlementScreen**: Daily/weekly/monthly completion rates
- **ArchivedScreen**: View archived tasks (struck on previous days)
- **SettingsScreen**: Color legend and app info

## Development Notes

### Code Quality
- TypeScript strict mode enabled (`tsconfig.json`)
- No linting or formatting configuration currently
- No automated tests currently (consider adding with Jest/Testing Library)
- UI text is in Chinese; code comments are minimal
- No emoji in UI (explicit requirement)

### Expo Configuration
- Uses Expo new architecture (`newArchEnabled: true`)
- Metro config includes WASM asset extension (for potential future use)
- EAS project configured for Android APK builds (`eas.json`)
- App version managed locally (see `app.json` version)

### Key Implementation Details
- `lastActiveDate` on tasks tracks when the task was last interacted with
- Dual storage implementation uses `Platform.OS === "web"` check
- Web storage serializes entire DB state to `localStorage` under key `todoo-web-db`
- Daily rollover runs automatically on app start via store initialization
- Settlement snapshots are computed on-demand and cached for performance

## File Structure
```
src/
├── components/           # Reusable UI components
│   ├── TaskCard.tsx     # Main task card with progress slider
│   └── SimpleTaskCard.tsx # Compact card for archived view
├── screens/             # App screens
│   ├── TodayScreen.tsx
│   ├── CategoriesScreen.tsx
│   ├── DailySuggestionsScreen.tsx
│   ├── SettlementScreen.tsx
│   ├── ArchivedScreen.tsx
│   └── SettingsScreen.tsx
├── store/
│   └── useTodoStore.ts  # Zustand store with db operations
├── utils/
│   ├── date.ts          # Date formatting and period keys
│   └── priorities.ts    # Eisenhower matrix and sorting logic
├── db.ts                # Dual storage implementation
├── theme.ts             # Color constants
└── types.ts             # TypeScript type definitions
```

## Common Development Tasks

### Adding a New Screen
1. Create screen component in `src/screens/`
2. Add to navigation stack in `App.tsx`
3. Update bottom tab navigator if needed
4. Follow existing patterns for data access via `useTodoStore`

### Modifying Task Data Model
1. Update `src/types.ts` definitions
2. Modify `src/db.ts` SQL schema and web storage serialization
3. Update `src/store/useTodoStore.ts` CRUD operations
4. Run daily rollover logic if needed

### Changing UI Colors
- Update semantic color constants in `src/theme.ts`
- Import `theme` in components instead of hardcoding hex values

## Troubleshooting

### Database Issues
- On web: check `localStorage` for `todoo-web-db` key
- On native: SQLite database file `todoo.db` in app document directory
- Use `expo-sqlite` debugging tools for native queries

### Build Issues
- Ensure EAS CLI is installed and logged in: `eas login`
- For Android APK builds, verify `eas.json` preview profile
- For web build, check `dist/` output and serve with a static server

## References
- [Expo Documentation](https://docs.expo.dev/)
- [React Navigation](https://reactnavigation.org/)
- [Zustand Documentation](https://docs.pmnd.rs/zustand/)
- [SQLite (expo-sqlite)](https://docs.expo.dev/versions/latest/sdk/sqlite/)
