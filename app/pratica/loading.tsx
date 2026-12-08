import { localize } from "@/lib/localize";
import { getLocale } from "@/lib/server-locale";
import styles from "@/app/components/booking/booking.module.css";
export default async function Loading() {
  const renderLocale = await getLocale(); return localize(<main className={styles.page}><p className={styles.loading}>Caricamento della pratica…</p></main>, renderLocale); }
