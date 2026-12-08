"use client";
import { localize } from "@/lib/localize";
import { useLocale as useRenderLocale } from "@/app/components/LanguageProvider";

import styles from "@/app/components/booking/booking.module.css";
export default function ErrorPage({ reset }: { reset: () => void }) {
  const renderLocale = useRenderLocale(); return localize(<main className={styles.page}><p className={styles.error}>Non è possibile caricare il documento.<button className={styles.secondary} type="button" onClick={reset}>Riprova</button></p></main>, renderLocale); }
