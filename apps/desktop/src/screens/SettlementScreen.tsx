import { useState, useEffect } from 'react';
import { useTodoStore } from '../store/useTodoStore';
import styles from './SettlementScreen.module.css';

function getAchievementText(rate: number): string {
  if (rate >= 90) return '执行力稳定，保持节奏';
  if (rate >= 70) return '节奏优秀，继续加油';
  if (rate >= 40) return '基础不错，先攻克最紧急重要的任务';
  return '从最紧急重要的任务开始吧';
}

export default function SettlementScreen() {
  const dailySettlement = useTodoStore((s) => s.dailySettlement);
  const weeklySettlement = useTodoStore((s) => s.weeklySettlement);
  const monthlySettlement = useTodoStore((s) => s.monthlySettlement);
  const settlementHistory = useTodoStore((s) => s.settlementHistory);
  const loadSettlementHistory = useTodoStore((s) => s.loadSettlementHistory);
  const [historyType, setHistoryType] = useState<'day' | 'week' | 'month'>('day');

  useEffect(() => {
    loadSettlementHistory(historyType);
  }, [historyType, loadSettlementHistory]);

  const settlements = [
    { label: '今日', data: dailySettlement, periodType: 'day' as const },
    { label: '本周', data: weeklySettlement, periodType: 'week' as const },
    { label: '本月', data: monthlySettlement, periodType: 'month' as const },
  ];

  return (
    <div className={styles.container}>
      <h1 className={styles.heading}>任务结算</h1>

      {/* Settlement cards */}
      <div className={styles.cards}>
        {settlements.map(({ label, data }) => (
          <div key={label} className={styles.card}>
            <div className={styles.cardHeader}>
              <span className={styles.cardLabel}>{label}</span>
              <span className={styles.cardRate}>{data.completionRate}%</span>
            </div>
            <div className={styles.progressBar}>
              <div
                className={styles.progressFill}
                style={{ width: `${Math.min(data.completionRate, 100)}%` }}
              />
            </div>
            <div className={styles.cardStats}>
              已完成 {data.completed} / {data.total} 个任务
            </div>
            <div className={styles.achievement}>{getAchievementText(data.completionRate)}</div>
          </div>
        ))}
      </div>

      {/* History section */}
      <div className={styles.historySection}>
        <h2 className={styles.sectionTitle}>历史记录</h2>
        <div className={styles.historyTabs}>
          {(['day', 'week', 'month'] as const).map((type) => (
            <button
              key={type}
              className={`${styles.historyTab} ${historyType === type ? styles.historyTabActive : ''}`}
              onClick={() => setHistoryType(type)}
            >
              {type === 'day' ? '日' : type === 'week' ? '周' : '月'}
            </button>
          ))}
        </div>

        {settlementHistory.length === 0 ? (
          <div className={styles.empty}>暂无历史记录</div>
        ) : (
          <div className={styles.historyList}>
            {settlementHistory.map((item) => (
              <div key={`${item.periodType}-${item.periodKey}`} className={styles.historyItem}>
                <span className={styles.historyKey}>{item.periodKey}</span>
                <div className={styles.historyBar}>
                  <div
                    className={styles.historyFill}
                    style={{ width: `${Math.min(item.completionRate, 100)}%` }}
                  />
                </div>
                <span className={styles.historyRate}>{item.completionRate}%</span>
                <span className={styles.historyCount}>{item.completed}/{item.total}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
