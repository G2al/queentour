"use client";
import { localize } from "@/lib/localize";
import { useLocale as useRenderLocale } from "@/app/components/LanguageProvider";
import { italianDate, money, todayRome } from "@/lib/format";
import { penaltyNeedsReview, visibleCancellation, type CancellationBand, type StayStatus } from "@/lib/stays";
import styles from "./booking.module.css";

function bandPeriod(band: CancellationBand) {
  if (band.from == null && band.to) return `Fino al ${italianDate(band.to)}`;
  if (band.from && band.to == null) return `Dal ${italianDate(band.from)}`;
  if (band.from && band.to) return band.from === band.to ? `Il ${italianDate(band.from)}` : `Dal ${italianDate(band.from)} al ${italianDate(band.to)}`;
  return "";
}

/** Penali calcolate dal listino: solo informative (§2.5, §8.12). */
export function CancellationList({ bands, currency = "EUR" }: { bands?: CancellationBand[]; currency?: string }) {
  const renderLocale = useRenderLocale();
  const visible = visibleCancellation(bands, todayRome());
  if (!visible.length) return null;
  return localize(<details className={styles.details}><summary>Penali di cancellazione</summary><ul className={styles.lines}>{visible.map((band, index) => <li key={index}><span><strong>{band.label}</strong><br /><small className={styles.muted}>{bandPeriod(band)}</small></span><strong>{penaltyNeedsReview(band) ? "Da verificare con l’operatore" : band.penalty === 0 ? "Nessuna penale" : money(band.penalty!, currency)}</strong></li>)}</ul><p className={styles.muted}>Importi indicativi: online non viene addebitata nessuna penale. Dopo la conferma, l’annullamento va concordato con Queen Travel.</p></details>, renderLocale);
}

/** Avviso per una soluzione non prenotabile subito: su richiesta (solo preventivo) o non disponibile. */
export function StayStatusNotice({ status, reasons }: { status?: StayStatus; reasons?: string[] }) {
  const renderLocale = useRenderLocale();
  if (!status || status === "available") return null;
  return localize(<div className={status === "on_request" ? styles.onRequest : styles.error} role="status">
    <strong>{status === "on_request" ? "Disponibilità da confermare" : "Non disponibile per queste date"}</strong>
    <p>{status === "on_request" ? "Per questa soluzione puoi solo richiedere un preventivo: Queen Travel verificherà la disponibilità con l’hotel e ti ricontatterà. Opzione e conferma online non sono possibili." : "Puoi scegliere altre camere o date, oppure salvare soltanto una richiesta di preventivo."}</p>
    {reasons && reasons.length > 0 && <ul>{reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>}
  </div>, renderLocale);
}
