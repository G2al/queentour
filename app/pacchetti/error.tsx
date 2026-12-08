"use client";
import { localize } from "@/lib/localize";
import { useLocale as useRenderLocale } from "@/app/components/LanguageProvider";

import styles from "./error.module.css";
export default function PackagesError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const renderLocale = useRenderLocale();
  return localize(<main className={styles.error}><span>Connessione al catalogo</span><h1>Non riusciamo a caricare le proposte.</h1><p>Controlla che il backend TourFlow sia attivo e riprova.</p><button type="button" onClick={reset}>Riprova ora</button></main>, renderLocale);
}
