import { localize } from "@/lib/localize";
import { getLocale } from "@/lib/server-locale";
import PlaneLoader from "@/app/components/PlaneLoader";
import styles from "./loading.module.css";

export default async function PackagesLoading() {
  const renderLocale = await getLocale();
  return localize(<main className={styles.loading} aria-label="Caricamento pacchetti"><div className={styles.hero} /><div className={styles.heading} /><div className={styles.layout}><div className={styles.filters} /><div className={styles.cards}>{Array.from({ length: 4 }, (_, index) => <div className={styles.card} key={index} />)}</div></div><div className={styles.searching}><PlaneLoader title="Cerchiamo le soluzioni migliori per te" detail="Controlliamo hotel, camere, prezzi e disponibilità." /></div></main>, renderLocale);
}
