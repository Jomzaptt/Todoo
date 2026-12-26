import styles from "./Skeleton.module.css";

export default function ScreenSkeleton() {
  return (
    <div className={styles.container} role="status" aria-label="正在加载任务数据">
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <div className={styles.eyebrow} />
          <div className={styles.heading} />
          <div className={styles.dash} />
        </div>
        <div className={styles.ring} />
      </div>
      <div className={`dna-frame dna-cut-md ${styles.slab}`}>
        <div className={`dna-frame-inner dna-cut-md ${styles.slabInner}`}>
          {[0, 1, 2].map((idx) => (
            <div key={idx} className={styles.row}>
              <div className={styles.rowTop}>
                <div className={styles.circle} />
                <div className={styles.title} />
              </div>
              <div className={styles.bar} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
