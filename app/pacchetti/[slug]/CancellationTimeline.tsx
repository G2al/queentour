"use client";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import { localize } from "@/lib/localize";
import { useLocale } from "@/app/components/LanguageProvider";
import styles from "./CancellationTimeline.module.css";

type Tone = "free" | "partial" | "full" | "neutral";

/** Colore della tappa dal testo del listino: solo parole chiave evidenti, altrimenti neutra. */
function toneOf(text: string): Tone {
  if (/no.?show|full stay|intero soggiorno|100\s?%/i.test(text)) return "full";
  if (/free|gratuit|senza penal|no charge/i.test(text)) return "free";
  if (/charge|penal|fee|night|nott/i.test(text)) return "partial";
  return "neutral";
}

const toneLabel: Record<Tone, string> = { free: "Gratuita", partial: "Con penale", full: "Penale totale", neutral: "Condizione" };

/** Righe della politica come tappe: "Quando: cosa succede". Il testo resta quello originale del listino. */
function steps(policy: string) {
  return policy.split("\n").map((line) => line.trim()).filter(Boolean).map((line) => {
    const colon = line.indexOf(":");
    const when = colon > 0 ? line.slice(0, colon).trim() : "";
    const what = colon > 0 ? line.slice(colon + 1).trim() : line;
    return { when, what, tone: toneOf(line) };
  });
}

export default function CancellationTimeline({ policy, notes }: { policy?: string | null; notes?: string | null }) {
  const locale = useLocale();
  const root = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  const items = policy ? steps(policy) : [];

  // Le tappe entrano una volta sola, quando il blocco arriva sullo schermo.
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setShown(true); observer.disconnect(); } }, { threshold: 0.25 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return localize(<div ref={root} className={styles.root} data-shown={shown}>
    {items.length > 0 && <>
      <div className={styles.head}>
        <span className={styles.icon} aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.9 7.5-9.5V6L12 3Z" /><path d="m8.8 12.2 2.2 2.2 4.4-4.6" /></svg></span>
        <div>
          <h3>Politica di cancellazione dell’hotel</h3>
          <p>Come cambiano le penali man mano che si avvicina l’arrivo. Le penali calcolate per le tue date le trovi nel riepilogo, alla voce «Penali di cancellazione».</p>
        </div>
      </div>
      <div className={styles.timeline} style={{ "--count": items.length } as React.CSSProperties}>
      <span className={styles.track} aria-hidden="true"><span /></span>
      <ol className={styles.steps}>
        {items.map((item, index) => <li key={index} className={styles.step} data-tone={item.tone} style={{ "--i": index } as React.CSSProperties}>
          <span className={styles.dot} aria-hidden="true">{index + 1}</span>
          <div className={styles.card}>
            <span className={styles.badge}>{toneLabel[item.tone]}</span>
            {item.when && <strong>{item.when}</strong>}
            <p>{item.what}</p>
          </div>
        </li>)}
      </ol>
      </div>
      <p className={styles.source}>Testo originale del listino dell’hotel.</p>
    </>}
    {notes && <div className={styles.notes}><strong>Note</strong><p>{notes}</p></div>}
  </div>, locale);
}
