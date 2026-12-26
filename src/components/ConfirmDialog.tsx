import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import styles from "./ConfirmDialog.module.css";

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmFn | null>(null);

interface PendingConfirm {
  options: ConfirmOptions;
  resolve: (confirmed: boolean) => void;
}

let activeDismiss: (() => void) | null = null;

export function dismissActiveConfirm(): boolean {
  if (!activeDismiss) return false;
  activeDismiss();
  return true;
}

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<PendingConfirm | null>(null);
  const pendingRef = useRef<PendingConfirm | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);
  const confirmBtnRef = useRef<HTMLButtonElement | null>(null);
  const titleId = useId();
  const messageId = useId();

  pendingRef.current = pending;

  const close = useCallback((confirmed: boolean) => {
    const current = pendingRef.current;
    if (!current) return;
    pendingRef.current = null;
    setPending(null);
    current.resolve(confirmed);
    const trigger = triggerRef.current;
    triggerRef.current = null;
    if (trigger?.isConnected) {
      trigger.focus();
    }
  }, []);

  const confirm = useCallback<ConfirmFn>((options) => {
    if (pendingRef.current) {
      pendingRef.current.resolve(false);
    }
    triggerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    return new Promise<boolean>((resolve) => {
      const next = { options, resolve };
      pendingRef.current = next;
      setPending(next);
    });
  }, []);

  useEffect(() => {
    if (!pending) {
      activeDismiss = null;
      return;
    }
    activeDismiss = () => close(false);
    const focusTarget = pending.options.danger ? cancelBtnRef.current : confirmBtnRef.current;
    focusTarget?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close(false);
        return;
      }
      if (e.key !== "Tab") return;
      const focusables = [cancelBtnRef.current, confirmBtnRef.current].filter(
        (el): el is HTMLButtonElement => el !== null
      );
      if (focusables.length < 2) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      activeDismiss = null;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [pending, close]);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {pending &&
        createPortal(
          <div className={styles.overlay}>
            <button
              type="button"
              className={styles.backdrop}
              aria-label="关闭弹窗"
              tabIndex={-1}
              onClick={() => close(false)}
            />
            <div className={`dna-frame dna-cut-lg ${styles.dialogFrame}`}>
              <div
                className={`dna-frame-inner dna-cut-lg ${styles.dialog}`}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                aria-describedby={messageId}
              >
                <div className={styles.horizon} aria-hidden="true" />
                <div className={styles.body}>
                  <h3 id={titleId} className={styles.title}>
                    {pending.options.title}
                  </h3>
                  <p id={messageId} className={styles.message}>
                    {pending.options.message}
                  </p>
                  <div className={styles.actions}>
                    <button
                      ref={cancelBtnRef}
                      type="button"
                      className={styles.cancelBtn}
                      onClick={() => close(false)}
                    >
                      <span className={styles.cancelInner}>{pending.options.cancelLabel ?? "取消"}</span>
                    </button>
                    <button
                      ref={confirmBtnRef}
                      type="button"
                      className={`${styles.confirmBtn} ${pending.options.danger ? styles.danger : ""}`}
                      onClick={() => close(true)}
                    >
                      {pending.options.confirmLabel ?? "确认"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): ConfirmFn {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error("useConfirm must be used within ConfirmProvider");
  return ctx;
}
