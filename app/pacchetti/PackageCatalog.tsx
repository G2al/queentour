"use client";
import { localize } from "@/lib/localize";
import { useLocale as useRenderLocale } from "@/app/components/LanguageProvider";


import HotelResultCard from "@/app/components/HotelResultCard";
import { useEffect, useRef, useState } from "react";
import type { PackageFilters, PaginatedPackages } from "@/app/data/travelPackages";
import styles from "./PackageCatalog.module.css";
import CustomSelect from "@/app/components/CustomSelect";
import { money } from "@/lib/format";

type FiltersState = { search: string; destination: string; type: string; airport: string; maxPrice: string; days: string; departure: string; board: string; date: string; check_in: string; check_out: string; stars: string; rooms: string };
const initialFilters: FiltersState = { search: "", destination: "", type: "", airport: "", maxPrice: "", days: "", departure: "", board: "", date: "", check_in: "", check_out: "", stars: "", rooms: "" };
const formatPrice = money;

export default function PackageCatalog({ initialData, filterOptions, selectedFilters }: { initialData: PaginatedPackages; filterOptions: PackageFilters; selectedFilters?: Partial<FiltersState> }) {
  const renderLocale = useRenderLocale();
  const [filters, setFilters] = useState({ ...initialFilters, ...selectedFilters });
  const [sort, setSort] = useState("recommended");
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [packages, setPackages] = useState(initialData.data);
  const [total, setTotal] = useState(initialData.meta.total);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const firstRender = useRef(true);
  const updateFilter = (key: keyof FiltersState, value: string) => setFilters((current) => ({ ...current, [key]: value }));

  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setLoading(true); setError("");
      const query = new URLSearchParams({ per_page: "100", sort });
      Object.entries(filters).forEach(([key, value]) => { if (value) query.set(key === "maxPrice" ? "max_price" : key, value); });
      try {
        const response = await fetch(`/api/packages?${query.toString()}`, { signal: controller.signal, cache: "no-store" });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.message || "Impossibile aggiornare il catalogo.");
        setPackages(payload.data ?? []); setTotal(payload.meta?.total ?? payload.data?.length ?? 0);
      } catch (requestError) {
        if (requestError instanceof DOMException && requestError.name === "AbortError") return;
        setError(requestError instanceof Error ? requestError.message : "Impossibile aggiornare il catalogo.");
      } finally { if (!controller.signal.aborted) setLoading(false); }
    }, filters.search ? 350 : 0);
    return () => { window.clearTimeout(timeout); controller.abort(); };
  }, [filters, sort]);

  const activeFilters = Object.values(filters).filter(Boolean).length;
  const maxBudget = Math.max(1, filterOptions.priceRange?.max ?? 1);
  const budgetOptions = [0.25, 0.5, 0.75, 1].map((part) => Math.ceil((maxBudget * part) / 10) * 10).filter((value, index, values) => value > 0 && values.indexOf(value) === index);

  return localize((
    <section className={styles.catalog} id="catalogo" aria-labelledby="catalog-title">
      <div className={styles.headingRow}><div><span className={styles.eyebrow}>Queen Travel · Egitto</span><h2 id="catalog-title">Le proposte per il tuo viaggio</h2></div><p>Hotel selezionati, esperienze e servizi. Trova la tua combinazione.</p></div>
      <button className={`${styles.mobileFilterToggle} ${advancedOpen ? styles.mobileFilterToggleOpen : ""}`} type="button" onClick={() => setAdvancedOpen((open) => !open)} aria-expanded={advancedOpen} aria-controls="package-filter-panel"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M7 12h10M10 17h4" /></svg>Filtra i servizi{activeFilters > 0 && <span>{activeFilters}</span>}</button>
      <div className={styles.catalogLayout}>
        <aside className={`${styles.filterPanel} ${advancedOpen ? styles.filterPanelOpen : ""}`} id="package-filter-panel">
          <div className={styles.filterHeading}><div><span>La tua vacanza in Egitto</span><h3>Filtra i servizi</h3></div>{activeFilters > 0 && <span className={styles.activeCount}>{activeFilters}</span>}</div>
          <label className={styles.field}><span>Cerca</span><div className={styles.inputWrap}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4 4" /></svg><input value={filters.search} onChange={(event) => updateFilter("search", event.target.value)} placeholder="Hurghada, hotel, escursione..." type="search" /></div></label>
          <div className={styles.field}><span>Destinazione</span><CustomSelect label="Destinazione" value={filters.destination} onChange={(value) => updateFilter("destination", value)} options={[{ value: "", label: "Tutte" }, ...filterOptions.destinations.map((item) => ({ value: item.slug, label: item.name }))]} /></div>
          <div className={styles.field}><span>Numero di stelle</span><CustomSelect label="Numero di stelle" value={filters.stars} onChange={value => updateFilter("stars", value)} options={[{ value: "", label: "Tutte le stelle" }, ...[5, 4, 3, 2, 1].map(stars => ({ value: String(stars), label: `${stars} ${stars === 1 ? "stella" : "stelle"}` }))]} /></div>
          <div className={styles.field}><span>Tipologia</span><CustomSelect label="Tipologia" value={filters.type} onChange={(value) => updateFilter("type", value)} options={[{ value: "", label: "Tutte" }, ...filterOptions.types.map((type) => ({ value: type.key, label: type.label }))]} /></div>
          <div className={styles.field}><span>Partenza da</span><CustomSelect label="Partenza da" value={filters.airport} onChange={(value) => updateFilter("airport", value)} options={[{ value: "", label: "Tutti gli aeroporti" }, ...(filterOptions.airports ?? []).map((airport) => ({ value: airport.code, label: `${airport.city} (${airport.code})` }))]} /></div>
          <div className={styles.field}><span>Budget massimo</span><CustomSelect label="Budget massimo" value={filters.maxPrice} onChange={(value) => updateFilter("maxPrice", value)} options={[{ value: "", label: "Qualsiasi" }, ...budgetOptions.map((price) => ({ value: String(price), label: `Fino a ${formatPrice(price)}` }))]} /></div>
          <label className={styles.field}><span>Data di partenza</span><input className={styles.dateInput} type="date" value={filters.date} onChange={(event) => updateFilter("date", event.target.value)} /></label>
          <div className={styles.field}><span>Durata</span><CustomSelect label="Durata" value={filters.days} onChange={(value) => updateFilter("days", value)} options={[{ value: "", label: "Qualsiasi durata" }, ...filterOptions.days.map((days) => ({ value: String(days), label: days === 1 ? "1 giorno" : `${days} giorni` }))]} /></div>
          <div className={styles.field}><span>Punto di incontro</span><CustomSelect label="Punto di incontro" value={filters.departure} onChange={(value) => updateFilter("departure", value)} options={[{ value: "", label: "Qualsiasi punto" }, ...filterOptions.departures.map((point) => ({ value: point, label: point }))]} /></div>
          <div className={styles.field}><span>Trattamento</span><CustomSelect label="Trattamento" value={filters.board} onChange={(value) => updateFilter("board", value)} options={[{ value: "", label: "Qualsiasi formula" }, ...filterOptions.boards.map((board) => ({ value: board, label: board }))]} /></div>
          <button className={styles.resetButton} type="button" onClick={() => setFilters({ ...initialFilters })} disabled={activeFilters === 0}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7v5h5M6.4 16a7 7 0 1 0-.8-7" /></svg>Cancella tutti i filtri</button>
        </aside>
        <div className={`${styles.resultsColumn} ${loading ? styles.resultsLoading : ""}`} aria-busy={loading}>
          <div className={styles.resultsBar} aria-live="polite"><p><strong>{total}</strong> proposte trovate</p><CustomSelect variant="compact" label="Ordina per" value={sort} onChange={setSort} options={[{ value: "recommended", label: "Consigliati" }, { value: "price_asc", label: "Prezzo crescente" }, { value: "price_desc", label: "Prezzo decrescente" }, { value: "duration", label: "Durata" }, { value: "newest", label: "Più recenti" }]} /></div>
          {error && <div className={styles.error} role="alert">{error}<button type="button" onClick={() => setFilters((current) => ({ ...current }))}>Riprova</button></div>}
          {packages.length > 0 ? <div className={styles.list}>{packages.map((item) => (
            <HotelResultCard key={item.slug} product={item} arrival={filters.check_in || filters.date} departure={filters.check_out} guests={filters.rooms} />
          ))}</div> : !error && <div className={styles.empty}><span aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4 4" /></svg></span>{activeFilters > 0 ? <><h3>Nessun servizio corrisponde ai filtri</h3><p>Modifica la ricerca oppure ripristina tutti i filtri.</p><button type="button" onClick={() => setFilters({ ...initialFilters })}>Mostra tutte le proposte</button></> : <><h3>Nessuna proposta disponibile al momento</h3><p>Scrivici: prepariamo insieme il tuo viaggio su misura.</p></>}</div>}
        </div>
      </div>
    </section>
  ), renderLocale);
}
