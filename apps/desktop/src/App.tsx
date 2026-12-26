import { useEffect, useState } from 'react';
import { useTodoStore } from './store/useTodoStore';
import Sidebar from './components/Sidebar';
import TodayScreen from './screens/TodayScreen';
import CategoriesScreen from './screens/CategoriesScreen';
import SuggestionsScreen from './screens/SuggestionsScreen';
import ArchivedScreen from './screens/ArchivedScreen';
import SettlementScreen from './screens/SettlementScreen';
import styles from './App.module.css';

export type ScreenKey = 'today' | 'categories' | 'suggestions' | 'archived' | 'settlement';

const screenMap: Record<ScreenKey, React.ComponentType> = {
  today: TodayScreen,
  categories: CategoriesScreen,
  suggestions: SuggestionsScreen,
  archived: ArchivedScreen,
  settlement: SettlementScreen,
};

export default function App() {
  const [activeScreen, setActiveScreen] = useState<ScreenKey>('today');
  const initialize = useTodoStore((s) => s.initialize);
  const loading = useTodoStore((s) => s.loading);

  useEffect(() => {
    initialize();
  }, [initialize]);

  const ActiveComponent = screenMap[activeScreen];

  return (
    <div className={styles.app}>
      <Sidebar active={activeScreen} onNavigate={setActiveScreen} />
      <main className={styles.content}>
        {loading ? (
          <div className={styles.loading}>加载中...</div>
        ) : (
          <ActiveComponent />
        )}
      </main>
    </div>
  );
}
