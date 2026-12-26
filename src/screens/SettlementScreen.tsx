import { useEffect, useState } from "react";
import Chip from "../components/Chip";
import type { PeriodType, SettlementData } from "../core";
import { useTodoStore } from "../store/useTodoStore";
import styles from "./SettlementScreen.module.css";

const PERIOD_TABS: readonly { type: PeriodType; label: string }[] = [
  { type: "day", label: "日" },
  { type: "week", label: "周" },
  { type: "month", label: "月" },
];

function getAchievementText(rate: number): string {
  if (rate >= 90) return "执行稳定，节奏出色。";
  if (rate >= 70) return "推进顺畅，继续保持。";
  if (rate >= 40) return "优先攻克 Q1 事项。";
  return "从最紧要的一项开始。";
}

function useCountUp(target: number): number {
  const [value, setValue] = useState(0);

  useEffect(() => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced || target === 0) {
      setValue(target);
      return;
    }
    const start = performance.now();
    const duration = 340;
    let raf = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - t) ** 3;
      setValue(Math.round(target * eased));
      if (t < 1) raf = window.requestAnimationFrame(tick);
    };

    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [target]);

  return value;
}

function SettlementCard({
  label,
  data,
  revealed,
}: {
  label: string;
  data: SettlementData;
  revealed: boolean;
}) {
  const displayRate = useCountUp(data.completionRate);
  const isFull = data.completionRate >= 100;

  return (
    <div className="dna-frame dna-cut-md">
      <div className={`dna-frame-inner dna-cut-md ${styles.card}`}>
        <div className={styles.cardHeader}>
          <span className={styles.cardLabel}>{label}</span>
          <span className={`${styles.cardRate} ${isFull ? styles.rateFull : ""}`}>{displayRate}%</span>
        </div>
        <div
          className={styles.progressBar}
          role="progressbar"
          aria-label={`${label}完成率`}
          aria-valuenow={data.completionRate}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className={`${styles.progressFill} ${isFull ? styles.fillFull : ""}`}
            style={{ transform: `scaleX(${revealed ? Math.min(data.completionRate, 100) / 100 : 0})` }}
          />
        </div>
        <div className={styles.cardStats}>
          {data.completed} / {data.total} 已完成
        </div>
        <div className={styles.achievement}>{getAchievementText(data.completionRate)}</div>
      </div>
    </div>
  );
}

export default function SettlementScreen() {
  const dailySettlement = useTodoStore((s) => s.dailySettlement);
  const weeklySettlement = useTodoStore((s) => s.weeklySettlement);
  const monthlySettlement = useTodoStore((s) => s.monthlySettlement);
  const settlementHistory = useTodoStore((s) => s.settlementHistory);
  const loadSettlementHistory = useTodoStore((s) => s.loadSettlementHistory);
  const [historyType, setHistoryType] = useState<PeriodType>("day");
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    void loadSettlementHistory(historyType);
  }, [historyType, loadSettlementHistory]);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => setRevealed(true));
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const settlements = [
    { label: "今日", data: dailySettlement },
    { label: "本周", data: weeklySettlement },
    { label: "本月", data: monthlySettlement },
  ];

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <span className={styles.eyebrow}>SETTLEMENT · METRICS</span>
        <h1 className={styles.heading}>任务结算</h1>
        <div className="dna-dash" aria-hidden="true" />
      </header>

      <div className={styles.cards}>
        {settlements.map(({ label, data }) => (
          <SettlementCard key={label} label={label} data={data} revealed={revealed} />
        ))}
      </div>

      <section className={styles.historySection}>
        <div className={styles.historyHeader}>
          <h2 className={styles.sectionTitle}>历史记录</h2>
          <div className={styles.historyTabs} role="tablist" aria-label="历史周期切换">
            {PERIOD_TABS.map(({ type, label }) => (
              <Chip key={type} role="tab" active={historyType === type} onClick={() => setHistoryType(type)}>
                {label}
              </Chip>
            ))}
          </div>
        </div>

        {settlementHistory.length === 0 ? (
          <div className="dna-frame dna-cut-md">
            <div className={`dna-frame-inner dna-cut-md ${styles.empty}`}>暂无历史记录。</div>
          </div>
        ) : (
          <div className="dna-frame dna-cut-md">
            <div className={`dna-frame-inner dna-cut-md ${styles.historyList}`}>
              {settlementHistory.map((item) => (
                <div key={`${item.periodType}-${item.periodKey}`} className={styles.historyItem}>
                  <span className={styles.historyKey}>{item.periodKey}</span>
                  <div className={styles.historyBar}>
                    <div
                      className={styles.historyFill}
                      style={{
                        transform: `scaleX(${revealed ? Math.min(item.completionRate, 100) / 100 : 0})`,
                      }}
                    />
                  </div>
                  <span className={styles.historyRate}>{item.completionRate}%</span>
                  <span className={styles.historyCount}>
                    {item.completed}/{item.total}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
