import { useEffect, useState } from "react";
import styles from "./Toast.module.css";

export type ToastVariant = "info" | "error";

interface ToastItem {
  id: number;
  message: string;
  variant: ToastVariant;
}

type Listener = (item: ToastItem) => void;

const listeners = new Set<Listener>();
let nextToastId = 1;

export function showToast(message: string, variant: ToastVariant = "info") {
  const item: ToastItem = { id: nextToastId++, message, variant };
  for (const listener of listeners) listener(item);
}

export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(() => {
    const timers = new Map<number, number>();
    const onToast: Listener = (item) => {
      setItems((prev) => [...prev.slice(-2), item]);
      const timer = window.setTimeout(() => {
        timers.delete(item.id);
        setItems((prev) => prev.filter((t) => t.id !== item.id));
      }, 2600);
      timers.set(item.id, timer);
    };
    listeners.add(onToast);
    return () => {
      listeners.delete(onToast);
      for (const timer of timers.values()) window.clearTimeout(timer);
    };
  }, []);

  if (items.length === 0) return null;

  return (
    <div className={styles.container} role="status" aria-live="polite" aria-atomic="true">
      {items.map((item) => (
        <div
          key={item.id}
          role={item.variant === "error" ? "alert" : undefined}
          className={`${styles.toast} ${item.variant === "error" ? styles.error : ""}`}
        >
          {item.message}
        </div>
      ))}
    </div>
  );
}
