"use client";
import { localize } from "@/lib/localize";
import { useLocale as useRenderLocale } from "@/app/components/LanguageProvider";
import type { PaymentInfo, QuotedInsurance, Totals } from "@/lib/booking-types";
import { money } from "@/lib/format";
import styles from "./booking.module.css";

/** Come si paga: "full" (Solo Land) saldo intero dopo la conferma; "deposit" (volo + hotel) acconto con la percentuale dell'API. */
export function PaymentNotice({ payment, totals, currency = "EUR" }: { payment?: PaymentInfo; totals: Totals; currency?: string }) {
  const renderLocale = useRenderLocale();
  const type = payment?.type ?? (totals.depositPercent >= 100 ? "full" : "deposit");
  return localize(<div className={styles.notice}>{type === "full"
    ? <><strong>Saldo intero con bonifico dopo la conferma.</strong><br />Nessun acconto e nessun pagamento online.</>
    : <>Acconto alla conferma ({totals.depositPercent}%): <strong>{money(totals.depositAmount, currency)}</strong><br />Acconto e saldo con bonifico. Nessun pagamento online.</>}</div>, renderLocale);
}

export default function PriceSummary({ totals, currency = "EUR", insurances = [], payment }: { totals: Totals; currency?: string; insurances?: QuotedInsurance[]; payment?: PaymentInfo }) {
  const renderLocale = useRenderLocale();
  return localize(<><dl className={styles.summary}><div><dt>Servizi</dt><dd>{money(totals.items, currency)}</dd></div>{insurances.map((insurance, index) => <div key={index}><dt>{insurance.name} · {insurance.quantity} persone</dt><dd>{money(insurance.total, currency)}</dd></div>)}{!insurances.length && totals.insurances > 0 && <div><dt>Assicurazioni</dt><dd>{money(totals.insurances, currency)}</dd></div>}{totals.priceLock > 0 && <div><dt>Blocca prezzo</dt><dd>{money(totals.priceLock, currency)}</dd></div>}</dl><div className={styles.total}><span>Totale</span><strong>{money(totals.total, currency)}</strong></div>{totals.feePercent != null && <details className={styles.fee}><summary>Dettaglio riservato agenzia</summary><dl><div><dt>Fee {totals.feePercent}%</dt><dd>{money(totals.feeAmount, currency)}</dd></div><div><dt>Da versare a Queen Travel</dt><dd>{money(totals.amountDue, currency)}</dd></div></dl></details>}<PaymentNotice payment={payment} totals={totals} currency={currency} /></>, renderLocale);
}
