import { localize } from "@/lib/localize";
import { getLocale } from "@/lib/server-locale";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentAgency } from "@/lib/server-api";
import RegisterForm from "./RegisterForm";
import styles from "../area.module.css";

export const metadata: Metadata = { title: "Registrazione agenzie | Queen Travel", description: "Registra la tua agenzia, consulta la fee riservata e gestisci le pratiche Queen Travel." };

export default async function AgencyRegisterPage() {
  const renderLocale = await getLocale();
  if (await getCurrentAgency()) redirect("/area-agenzie/profilo");
  return localize(<main className={styles.page}><section className={styles.hero}><div className={styles.intro}><div><span className={styles.eyebrow}>Diventa partner</span><h1>Porta ai tuoi clienti l’Egitto che conosciamo davvero.</h1><p>La registrazione è immediata. Dopo l’invio potrai consultare la tua fee e creare pratiche per i tuoi clienti.</p></div><ul className={styles.benefits}><li><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6" /></svg></span>Attivazione senza attese</li><li><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6" /></svg></span>Prezzo pubblico e dettaglio della tua fee</li><li><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6" /></svg></span>Supporto specialistico sull’Egitto</li></ul></div><div className={styles.formPanel}><div className={styles.formHeading}><span>Nuova agenzia</span><h2>Iniziamo a collaborare.</h2><p>I campi segnati come facoltativi possono essere completati anche in seguito.</p></div><RegisterForm /><p className={styles.switch}>Hai già un account? <Link href="/area-agenzie/accedi">Accedi</Link></p></div></section></main>, renderLocale);
}
