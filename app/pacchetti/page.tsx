import { localize } from "@/lib/localize";
import { getLocale } from "@/lib/server-locale";
import type { Metadata } from "next";
import Link from "next/link";
import PackageCatalog from "./PackageCatalog";
import { getServerPackageFilters } from "@/lib/server-api";
import SearchTabs from "@/app/components/search/SearchTabs";
import { searchCatalog } from "@/lib/search-catalog";
import { getAgencyToken } from "@/lib/session";
import styles from "./page.module.css";
import StayResults from "@/app/components/StayResults";
import { searchStayHotels } from "@/lib/stay-search";
import { parseSearchRooms } from "@/lib/search-guests";
import { canSearchStays } from "@/lib/stays";
import { checkSearchDates } from "@/lib/search-validation";
import { todayRome } from "@/lib/format";
import { nightsBetween, shortDate } from "@/lib/calendar";
import StaySearchBar from "@/app/components/StaySearchBar";

export const metadata: Metadata = {
  title: "Hurghada: hotel, transfer ed escursioni | Queen Travel",
  description: "Scopri le proposte Queen Travel in Egitto: hotel, volo + hotel, trasferimenti privati ed escursioni sul Mar Rosso.",
};

export default async function PackagesPage({ searchParams }: PageProps<"/pacchetti">) {
  const renderLocale = await getLocale();
  const query = await searchParams;
  const read = (key: string) => typeof query[key] === "string" ? query[key] as string : "";
  const selectedFilters = {
    search: read("search"), destination: read("destination"), type: read("type"),
    maxPrice: read("max_price"), days: read("days"), departure: read("departure"),
    board: read("board"), date: read("date"), airport: read("airport"), check_in: read("check_in"), check_out: read("check_out"), stars: read("stars"), rooms: read("rooms"),
    mode: read("mode") === "flight_hotel" ? "flight_hotel" : "", month: /^\d{4}-(0[1-9]|1[0-2])$/.test(read("month")) ? read("month") : "", tab: read("tab"),
  };
  // Ricerca non valida (date passate, link vecchi o modificati a mano): niente errore del backend,
  // si scartano i parametri sbagliati, si spiega cosa correggere e si mostrano comunque le proposte.
  const issues: string[] = [];
  const dates = checkSearchDates(selectedFilters.check_in || undefined, selectedFilters.check_out || undefined, todayRome());
  if (!dates.ok) { issues.push(dates.message); selectedFilters.check_in = ""; selectedFilters.check_out = ""; }
  if (selectedFilters.stars && !/^[1-5]$/.test(selectedFilters.stars)) { issues.push("Il filtro delle stelle non era valido ed è stato tolto."); selectedFilters.stars = ""; }
  if (selectedFilters.rooms) { try { parseSearchRooms(selectedFilters.rooms); } catch { issues.push("Controlla camere e ospiti: da 1 a 4 camere, almeno un adulto per camera e l’età di ogni bambino."); selectedFilters.rooms = ""; } }
  const token = await getAgencyToken();
  // Solo Land: con date e ospiti completi la ricerca hotel usa /stays/search (prezzi per le date). Le escursioni e i transfer non sono hotel.
  const stayRooms = (() => { try { return parseSearchRooms(selectedFilters.rooms) ?? undefined; } catch { return undefined; } })();
  const stayQuery = { destination: selectedFilters.destination || undefined, check_in: selectedFilters.check_in, check_out: selectedFilters.check_out, rooms: stayRooms };
  const searchStaysNow = canSearchStays(stayQuery) && !selectedFilters.mode && (!selectedFilters.type || selectedFilters.type === "hotel_only");
  const [packages, filters, stays] = await Promise.all([
    searchCatalog({
      per_page: 100, sort: "recommended", search: selectedFilters.search,
      destination: selectedFilters.destination, type: selectedFilters.type, airport: selectedFilters.airport,
      days: selectedFilters.days, departure: selectedFilters.departure,
      board: selectedFilters.board, date: selectedFilters.date, max_price: selectedFilters.maxPrice, check_in: selectedFilters.check_in, check_out: selectedFilters.check_out, stars: selectedFilters.stars, rooms: selectedFilters.rooms,
      mode: selectedFilters.mode, month: selectedFilters.month,
    }, token),
    getServerPackageFilters(),
    searchStaysNow ? searchStayHotels({ ...(stayQuery as Parameters<typeof searchStayHotels>[0]), stars: selectedFilters.stars, search: selectedFilters.search }, token) : null,
  ]);
  const issueBox = issues.length > 0 && <div className={styles.searchIssue} role="alert"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.5M12 16.5h.01" /></svg><div><strong>Controlla la ricerca</strong>{issues.map(issue => <p key={issue}>{issue}</p>)}<p>Intanto ti mostriamo tutte le proposte disponibili.</p></div></div>;
  const customTrip = <section className={styles.customTrip} aria-label="Egitto su misura">
    <div>
      <span>La tua combinazione ideale</span>
      <h2>Hotel, transfer, escursioni. Scegli tu.</h2>
      <p>Dicci date, numero di ospiti e stile di soggiorno: creeremo una proposta chiara e personalizzata, con i servizi che scegli tu.</p>
    </div>
    <a href="https://wa.me/3908119348460?text=Ciao%20Queen%20Travel%2C%20vorrei%20creare%20un%20viaggio%20su%20misura." target="_blank" rel="noreferrer">
      Parla con uno specialista Egitto
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M14 7l5 5-5 5" /></svg>
    </a>
  </section>;

  // Ricerca hotel con date e ospiti: riepilogo compatto e subito i risultati, senza il catalogo con i filtri laterali.
  if (stays && canSearchStays(stayQuery)) {
    const nights = nightsBetween(stayQuery.check_in, stayQuery.check_out);
    const guests = stayQuery.rooms.reduce((sum, room) => sum + room.adults + room.children.length, 0);
    const where = filters?.destinations.find((item) => item.slug === stayQuery.destination)?.name ?? "Tutte le destinazioni";
    const when = `${shortDate(stayQuery.check_in, renderLocale)} → ${shortDate(stayQuery.check_out, renderLocale)} · ${nights} ${nights === 1 ? "notte" : "notti"}`;
    const who = `${stayQuery.rooms.length} ${stayQuery.rooms.length === 1 ? "camera" : "camere"} · ${guests} ${guests === 1 ? "ospite" : "ospiti"}`;
    const params = { destination: selectedFilters.destination, check_in: selectedFilters.check_in, check_out: selectedFilters.check_out, rooms: selectedFilters.rooms, stars: selectedFilters.stars, search: selectedFilters.search };
    return localize(<main className={styles.staySearch}>
      <StaySearchBar where={where} when={when} who={who}><SearchTabs filterOptions={filters} initial={selectedFilters} compact defaultTab="hotel" /></StaySearchBar>
      {issueBox}
      <StayResults outcome={stays} query={stayQuery} params={params} stars={selectedFilters.stars} search={selectedFilters.search} />
      <p className={styles.otherOffers}>Cerchi anche volo + hotel o esperienze? <Link href="/pacchetti">Vedi tutte le proposte in Egitto</Link></p>
      {customTrip}
    </main>, renderLocale);
  }

  return localize((
    <main>
      <section className={styles.searchIntro}><div><span className={styles.eyebrow}>Queen Travel · Egitto</span><h1>Il viaggio che stavi cercando.</h1><p>Modifica la ricerca e scopri le proposte disponibili.</p></div><SearchTabs filterOptions={filters} initial={selectedFilters} compact defaultTab={selectedFilters.mode === "flight_hotel" ? "pacchetti" : "hotel"} />{issueBox}</section>

      <PackageCatalog key={JSON.stringify(selectedFilters)} initialData={packages} filterOptions={filters} selectedFilters={selectedFilters} />

      {customTrip}
    </main>
  ), renderLocale);
}
