import { Moon, Sun } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import styles from "./App.module.css";
import { ConfirmProvider, dismissActiveConfirm } from "./components/ConfirmDialog";
import ErrorBoundary from "./components/ErrorBoundary";
import Sidebar from "./components/Sidebar";
import ScreenSkeleton from "./components/Skeleton";
import { Toaster } from "./components/Toast";
import { type ScreenKey, useHashRoute } from "./hooks/useHashRoute";
import { useThemeMode } from "./hooks/useThemeMode";
import ArchivedScreen from "./screens/ArchivedScreen";
import CategoriesScreen from "./screens/CategoriesScreen";
import SettlementScreen from "./screens/SettlementScreen";
import SuggestionsScreen from "./screens/SuggestionsScreen";
import TodayScreen from "./screens/TodayScreen";
import { useTodoStore } from "./store/useTodoStore";

export type { ScreenKey };

declare global {
  interface Window {
    __todooHandleBack?: () => boolean;
  }
}

const NON_KEYBOARD_INPUTS = new Set([
  "range",
  "date",
  "time",
  "month",
  "week",
  "checkbox",
  "radio",
  "button",
  "submit",
  "reset",
  "color",
  "file",
]);

function isTextInputElement(el: EventTarget | null): boolean {
  if (el instanceof HTMLTextAreaElement) return true;
  if (el instanceof HTMLInputElement) return !NON_KEYBOARD_INPUTS.has(el.type);
  return false;
}

function msUntilNextMidnight(): number {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 5);
  return Math.max(1000, next.getTime() - now.getTime());
}

export default function App() {
  const [activeScreen, navigate] = useHashRoute();
  const { theme, toggleTheme } = useThemeMode();
  const activeScreenRef = useRef(activeScreen);
  activeScreenRef.current = activeScreen;
  const [initError, setInitError] = useState<string | null>(null);
  const initialize = useTodoStore((s) => s.initialize);
  const checkDateRollover = useTodoStore((s) => s.checkDateRollover);
  const loading = useTodoStore((s) => s.loading);

  const runInit = useCallback(() => {
    setInitError(null);
    initialize().catch((err) => {
      setInitError(err instanceof Error ? err.message : String(err));
    });
  }, [initialize]);

  useEffect(() => {
    runInit();
  }, [runInit]);

  useEffect(() => {
    window.__todooHandleBack = () => {
      if (dismissActiveConfirm()) return true;
      if (activeScreenRef.current !== "today") {
        navigate("today");
        return true;
      }
      return false;
    };
    return () => {
      delete window.__todooHandleBack;
    };
  }, [navigate]);

  useEffect(() => {
    const root = document.documentElement;
    let rafId = 0;

    const setKeyboardOpen = (open: boolean) => {
      if (open) {
        root.dataset.keyboardOpen = "true";
      } else {
        delete root.dataset.keyboardOpen;
      }
    };

    const onFocusIn = (e: FocusEvent) => {
      if (window.innerWidth <= 768 && isTextInputElement(e.target)) {
        setKeyboardOpen(true);
      }
    };

    const onFocusOut = () => {
      window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        if (!isTextInputElement(document.activeElement)) {
          setKeyboardOpen(false);
        }
      });
    };

    const vv = window.visualViewport;
    let baselineHeight = vv?.height ?? window.innerHeight;
    const onViewportResize = () => {
      if (!vv) return;
      if (vv.height > baselineHeight) baselineHeight = vv.height;
      if (vv.height >= baselineHeight - 80 && !isTextInputElement(document.activeElement)) {
        setKeyboardOpen(false);
      }
    };

    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    vv?.addEventListener("resize", onViewportResize);
    return () => {
      window.cancelAnimationFrame(rafId);
      setKeyboardOpen(false);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
      vv?.removeEventListener("resize", onViewportResize);
    };
  }, []);

  useEffect(() => {
    let timer = 0;
    const scheduleNext = () => {
      timer = window.setTimeout(() => {
        void checkDateRollover();
        scheduleNext();
      }, msUntilNextMidnight());
    };
    const onActive = () => {
      if (document.visibilityState === "visible") {
        void checkDateRollover();
      }
    };
    const onFocus = () => {
      void checkDateRollover();
    };
    scheduleNext();

    document.addEventListener("visibilitychange", onActive);
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onActive);
      window.removeEventListener("focus", onFocus);
    };
  }, [checkDateRollover]);

  const renderScreen = () => {
    switch (activeScreen) {
      case "today":
        return <TodayScreen onNavigate={navigate} />;
      case "categories":
        return <CategoriesScreen />;
      case "suggestions":
        return <SuggestionsScreen />;
      case "archived":
        return <ArchivedScreen />;
      case "settlement":
        return <SettlementScreen />;
    }
  };

  return (
    <ErrorBoundary>
      <ConfirmProvider>
        <div className={styles.app}>
          <div className={styles.horizon} aria-hidden="true" />
          <Sidebar active={activeScreen} onNavigate={navigate} theme={theme} onToggleTheme={toggleTheme} />
          <main className={styles.content}>
            <div className={styles.canvas}>
              <div className={styles.gridLayer} aria-hidden="true" />
              <div className={styles.mobileBar}>
                <span className={styles.mobileBrand}>TODOO</span>
                <button
                  type="button"
                  className={styles.mobileThemeBtn}
                  onClick={toggleTheme}
                  aria-label={theme === "dark" ? "切换浅色模式" : "切换深色模式"}
                >
                  {theme === "dark" ? (
                    <Sun size={16} strokeWidth={1.5} aria-hidden="true" />
                  ) : (
                    <Moon size={16} strokeWidth={1.5} aria-hidden="true" />
                  )}
                </button>
              </div>
              <div className={styles.spine}>
                {initError ? (
                  <div className={styles.errorBox} role="alert">
                    <div className={styles.errorTitle}>初始化失败</div>
                    <div className={styles.errorDetail}>{initError}</div>
                    <button type="button" className={styles.retryBtn} onClick={runInit}>
                      重新加载
                    </button>
                  </div>
                ) : loading ? (
                  <ScreenSkeleton />
                ) : (
                  <div key={activeScreen} className={styles.stage}>
                    {renderScreen()}
                  </div>
                )}
              </div>
            </div>
          </main>
          <Toaster />
        </div>
      </ConfirmProvider>
    </ErrorBoundary>
  );
}
