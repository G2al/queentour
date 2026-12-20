"use client";
import { localize } from "@/lib/localize";
import { useLocale } from "@/app/components/LanguageProvider";
import { useId, useState, type ReactNode } from "react";
import styles from "./StaySearchBar.module.css";

/**
 * Riepilogo della ricerca hotel sopra i risultati: dove, quando, chi.
 * Il modulo completo si apre solo con "Modifica", così i risultati sono subito visibili.
 */
export default function StaySearchBar({ where, when, who, children }: { where: string; when: string; who: string; children: ReactNode }) {
  const locale = useLocale();
  const id = useId();
  const [open, setOpen] = useState(false);
  return localize(<section className={styles.bar} aria-label="La tua ricerca">
    <div className={styles.summary}>
      <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></svg>
      <dl>
        <div><dt>Dove</dt><dd>{where}</dd></div>
        <div><dt>Quando</dt><dd>{when}</dd></div>
        <div><dt>Ospiti</dt><dd>{who}</dd></div>
      </dl>
      <button type="button" className={styles.edit} aria-expanded={open} aria-controls={id} onClick={() => setOpen((current) => !current)}>
        {open ? "Chiudi" : "Modifica ricerca"}
        <svg viewBox="0 0 24 24" aria-hidden="true">{open ? <path d="m6 6 12 12M18 6 6 18" /> : <path d="M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4" />}</svg>
      </button>
    </div>
    <div id={id} className={styles.form} hidden={!open}>{children}</div>
  </section>, locale);
}
