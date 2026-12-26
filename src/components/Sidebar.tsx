import { Archive, BarChart3, Calendar, Grid3X3, Moon, Sun, Zap } from "lucide-react";
import type { ScreenKey } from "../App";
import type { ThemeMode } from "../hooks/useThemeMode";
import styles from "./Sidebar.module.css";

interface Props {
  active: ScreenKey;
  onNavigate: (screen: ScreenKey) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

const navItems: readonly { key: ScreenKey; label: string; icon: React.ReactNode }[] = [
  { key: "today", label: "今日", icon: <Calendar size={18} strokeWidth={1.5} /> },
  { key: "categories", label: "任务", icon: <Grid3X3 size={18} strokeWidth={1.5} /> },
  { key: "suggestions", label: "建议", icon: <Zap size={18} strokeWidth={1.5} /> },
  { key: "archived", label: "归档", icon: <Archive size={18} strokeWidth={1.5} /> },
  { key: "settlement", label: "结算", icon: <BarChart3 size={18} strokeWidth={1.5} /> },
];

export default function Sidebar({ active, onNavigate, theme, onToggleTheme }: Props) {
  return (
    <aside className={styles.sidebar}>
      <div className={styles.brand}>
        <span className={styles.brandMark}>TODOO</span>
        <span className={styles.brandDash} aria-hidden="true" />
      </div>

      <nav className={styles.nav} aria-label="主导航">
        {navItems.map((item) => {
          const isActive = active === item.key;
          return (
            <button
              key={item.key}
              type="button"
              className={`${styles.navItem} ${isActive ? styles.active : ""}`}
              aria-current={isActive ? "page" : undefined}
              onClick={() => onNavigate(item.key)}
            >
              <span className={styles.iconPill} aria-hidden="true">
                {item.icon}
              </span>
              <span className={styles.label}>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className={styles.footer}>
        <button
          type="button"
          className={styles.themeToggle}
          onClick={onToggleTheme}
          aria-label={theme === "dark" ? "切换浅色模式" : "切换深色模式"}
        >
          {theme === "dark" ? (
            <Sun size={16} strokeWidth={1.5} aria-hidden="true" />
          ) : (
            <Moon size={16} strokeWidth={1.5} aria-hidden="true" />
          )}
          <span>{theme === "dark" ? "浅色" : "深色"}</span>
        </button>
      </div>
    </aside>
  );
}
