import { Calendar, Grid3X3, Zap, Archive, BarChart3 } from 'lucide-react';
import type { ScreenKey } from '../App';
import styles from './Sidebar.module.css';

interface Props {
  active: ScreenKey;
  onNavigate: (screen: ScreenKey) => void;
}

const navItems: { key: ScreenKey; label: string; icon: React.ReactNode }[] = [
  { key: 'today', label: '今日', icon: <Calendar size={20} /> },
  { key: 'categories', label: '任务', icon: <Grid3X3 size={20} /> },
  { key: 'suggestions', label: '建议', icon: <Zap size={20} /> },
  { key: 'archived', label: '归档', icon: <Archive size={20} /> },
  { key: 'settlement', label: '结算', icon: <BarChart3 size={20} /> },
];

export default function Sidebar({ active, onNavigate }: Props) {
  return (
    <aside className={styles.sidebar}>
      <div className={styles.brand}>Todoo</div>
      <nav className={styles.nav}>
        {navItems.map((item) => (
          <button
            key={item.key}
            className={`${styles.navItem} ${active === item.key ? styles.active : ''}`}
            onClick={() => onNavigate(item.key)}
          >
            <span className={styles.icon}>{item.icon}</span>
            <span className={styles.label}>{item.label}</span>
          </button>
        ))}
      </nav>
    </aside>
  );
}
