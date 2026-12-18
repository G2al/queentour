"use client";
import { localize } from "@/lib/localize";
import { useLocale } from "./LanguageProvider";
import styles from "./PlaneLoader.module.css";

/** Attesa di una ricerca: un aereo segue la rotta tratteggiata. Con "riduci animazioni" resta fermo. */
export default function PlaneLoader({ title, detail, compact = false }: { title: string; detail?: string; compact?: boolean }) {
  const locale = useLocale();
  return localize(<div className={`${styles.loader} ${compact ? styles.compact : ""}`} role="status" aria-live="polite">
    <div className={styles.sky} aria-hidden="true">
      <span className={`${styles.cloud} ${styles.cloudA}`} />
      <span className={`${styles.cloud} ${styles.cloudB}`} />
      <svg className={styles.route} viewBox="0 0 320 90" preserveAspectRatio="none"><path d="M6 78 C 90 78, 120 14, 314 12" /></svg>
      <span className={styles.origin} />
      <span className={styles.track}><span className={styles.plane}>
        <svg viewBox="0 0 24 24"><path d="M21.5 11.1 14 9.2 10.3 2.6a.9.9 0 0 0-.8-.5H8.3a.5.5 0 0 0-.5.6l1.6 6.3-4.6.1-1.6-2a.6.6 0 0 0-.5-.2H1.6a.4.4 0 0 0-.4.5L2.4 12l-1.2 4.6a.4.4 0 0 0 .4.5h1.1a.6.6 0 0 0 .5-.2l1.6-2 4.6.1-1.6 6.3a.5.5 0 0 0 .5.6h1.2a.9.9 0 0 0 .8-.5L14 14.8l7.5-1.9a.9.9 0 0 0 0-1.8Z" /></svg>
      </span></span>
    </div>
    <p className={styles.title}>{title}</p>
    {detail && <p className={styles.detail}>{detail}</p>}
  </div>, locale);
}
