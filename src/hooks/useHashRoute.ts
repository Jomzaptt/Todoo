import { useCallback, useEffect, useState } from "react";

export type ScreenKey = "today" | "categories" | "suggestions" | "archived" | "settlement";

const VALID_SCREENS = new Set<string>(["today", "categories", "suggestions", "archived", "settlement"]);

function parseHash(hash: string): ScreenKey {
  const cleaned = hash.replace(/^#\/?/, "").split(/[?#]/)[0];
  return VALID_SCREENS.has(cleaned) ? (cleaned as ScreenKey) : "today";
}

export function useHashRoute(): [ScreenKey, (screen: ScreenKey) => void] {
  const [screen, setScreen] = useState<ScreenKey>(() => parseHash(window.location.hash));

  useEffect(() => {
    const syncFromHash = () => setScreen(parseHash(window.location.hash));
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, []);

  const navigate = useCallback((next: ScreenKey) => {
    const targetHash = `#/${next}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    setScreen(next);
  }, []);

  return [screen, navigate];
}
