import type { ReactNode } from "react";
import styles from "./Chip.module.css";

interface Props {
  active?: boolean;
  tone?: string;
  role?: "tab";
  disabled?: boolean;
  className?: string;
  onClick: () => void;
  children: ReactNode;
}

export default function Chip({
  active = false,
  tone,
  role,
  disabled = false,
  className = "",
  onClick,
  children,
}: Props) {
  const cls = `${styles.chip} ${active ? styles.active : ""} ${tone ? styles.toned : ""} ${className}`;

  if (role === "tab") {
    return (
      <button
        type="button"
        role="tab"
        data-tone={tone}
        aria-selected={active}
        disabled={disabled}
        onClick={onClick}
        className={cls}
      >
        <span className={styles.inner}>{children}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      data-tone={tone}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={cls}
    >
      <span className={styles.inner}>{children}</span>
    </button>
  );
}
