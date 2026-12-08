"use client";
import { localize } from "@/lib/localize";
import { useLocale as useRenderLocale } from "@/app/components/LanguageProvider";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { BookingList } from "@/lib/booking-types";
import { travelRequest } from "@/lib/client-api";
import { italianDate, money } from "@/lib/format";
import styles from "@/app/components/booking/booking.module.css";

const statuses = { quote: "Preventivo", option: "Opzione", confirmed: "Confermata", proforma_sent: "Proforma inviata", proforma_viewed: "Proforma visualizzata", deposit_received: "Acconto ricevuto", paid: "Saldata", expired: "Scaduta", cancelled: "Annullata" };
export default function AgencyBookings({ initial }: { initial: BookingList }) {
  const renderLocale = useRenderLocale();
  const [status, setStatus] = useState(""); const [page, setPage] = useState(1); const [data, setData] = useState(initial); const [loading, setLoading] = useState(false); const [error, setError] = useState(""); const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController(); setLoading(true); setError("");
    travelRequest<BookingList>(`bookings?${new URLSearchParams({ status, page: String(page) })}`, { signal: controller.signal }).then((result) => { if (!controller.signal.aborted) setData(result); }).catch((failure) => { if (!controller.signal.aborted) setError(failure.message); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [status, page, attempt]);
  return localize(<main className={styles.page}><section className={styles.hero}><span className={styles.eyebrow}>Area agenzie</span><h1>Le mie pratiche</h1><p>Preventivi, opzioni e prenotazioni della tua agenzia, sempre aggiornati.</p></section><section className={styles.panel}><div className={styles.row}><label className={styles.field}><span>Filtra per stato</span><select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option value="">Tutti gli stati</option>{Object.entries(statuses).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label><Link href="/pacchetti" className={styles.primary}>Crea una nuova pratica</Link></div>{error && <p className={styles.error}>{error}<button type="button" className={styles.secondary} onClick={() => setAttempt((value) => value + 1)}>Riprova</button></p>}{loading ? <p className={styles.loading}>Aggiornamento pratiche…</p> : data.data.length ? <div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>Pratica</th><th>Servizi e date</th><th>Totale pubblico</th><th>Da versare</th><th>Stato</th><th>Scadenza opzione</th></tr></thead><tbody>{data.data.map((booking) => <tr key={booking.code}><td><Link className={styles.link} href={`/pratica/${booking.code}`}>{booking.code} →</Link><br /><small>{booking.agencyReference}</small></td><td>{booking.items.map((item) => <div key={item.id}>{item.title}<br /><small>{italianDate(item.startDate)} – {italianDate(item.endDate)}</small></div>)}</td><td>{money(booking.totals.total, booking.currency)}</td><td>{money(booking.totals.amountDue, booking.currency)}</td><td><span className={styles.pill} data-status={booking.status}>{booking.statusLabel}</span></td><td>{italianDate(booking.optionExpiresAt, true)}</td></tr>)}</tbody></table></div> : <div className={styles.empty}><h2>Nessuna pratica trovata</h2><p>Modifica il filtro oppure crea una nuova proposta dal catalogo.</p></div>}<div className={styles.actions}><button type="button" className={styles.secondary} disabled={loading || page <= 1} onClick={() => setPage((value) => value - 1)}>Precedente</button><span className={styles.muted}>Pagina {data.meta.current_page} di {data.meta.last_page} · {data.meta.total} pratiche</span><button type="button" className={styles.secondary} disabled={loading || page >= data.meta.last_page} onClick={() => setPage((value) => value + 1)}>Successiva</button></div></section></main>, renderLocale);
}
