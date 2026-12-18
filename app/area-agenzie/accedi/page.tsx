import { localize } from "@/lib/localize";
import { getLocale } from "@/lib/server-locale";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentAgency } from "@/lib/server-api";
import LoginForm from "./LoginForm";
import styles from "../area.module.css";

export const metadata: Metadata = { title: "Accesso area agenzie | Queen Travel", description: "Accedi all'area riservata alle agenzie partner Queen Travel." };

export default async function AgencyLoginPage() {
  const renderLocale = await getLocale();
  if (await getCurrentAgency()) redirect("/area-agenzie/profilo");
  return localize(<main className={styles.page}><section className={styles.hero}><div className={styles.intro}><div><span className={styles.eyebrow}>Queen Travel per le agenzie</span><h1>Il tuo Egitto, con condizioni dedicate.</h1><p>Consulta i prezzi al pubblico, apri il dettaglio della tua fee e gestisci preventivi, opzioni e proforme.</p></div><ul className={styles.benefits}><li><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6" /></svg></span>Fee e netto in un dettaglio riservato</li><li><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6" /></svg></span>Soggiorni, voli e servizi in un’unica pratica</li><li><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6" /></svg></span>Contatto diretto con il nostro team</li></ul></div><div className={styles.formPanel}><div className={styles.formHeading}><span>Area riservata</span><h2>Bentornato.</h2><p>Inserisci le credenziali della tua agenzia.</p></div><LoginForm /><p className={styles.switch}>Non sei ancora partner? <Link href="/area-agenzie/registrati">Registra la tua agenzia</Link></p></div></section></main>, renderLocale);
}
