"use client";
import { localize } from "@/lib/localize";
import { useLocale as useRenderLocale } from "@/app/components/LanguageProvider";

import { FormEvent, useEffect, useMemo, useState, type ComponentType, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { PackageFilters } from "@/app/data/travelPackages";
import type { SearchTab, SearchTabId } from "@/lib/search-tabs";
import { EXCURSION_CATEGORIES } from "@/lib/search-tabs";
import { defaultSearchRooms, parseSearchRooms, type SearchRoom } from "@/lib/search-guests";
import { addDays, todayRome } from "@/lib/format";
import { monthTitle } from "@/lib/calendar";
import TravelSearch, { type SearchValues } from "../TravelSearch";
import GuestSelector from "../GuestSelector";
import CustomSelect from "../CustomSelect";
import SearchAutocomplete from "../SearchAutocomplete";
import DateRangePicker from "../DateRangePicker";
import PlaneLoader from "../PlaneLoader";
import base from "../TravelSearch.module.css";
import styles from "./search.module.css";

export type SearchFormProps = { tab: SearchTab; filterOptions: PackageFilters | null; initial: SearchValues; compact: boolean };

const WHATSAPP = "https://wa.me/3908119348460?text=";

/** Prossimi 12 mesi come "2027-01" → "gennaio 2027". */
function upcomingMonths(locale: string) {
  const today = todayRome();
  return Array.from({ length: 12 }, (_, index) => {
    const [year, month] = today.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1 + index, 1));
    const value = date.toISOString().slice(0, 7);
    return { value, label: monthTitle(`${value}-01`, locale) };
  });
}

const searchIcon = <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6" /><path d="m15 15 5 5" /></svg>;

/** Scheda Hotel: il modulo di sempre (Solo Land, /stays/search). */
function HotelForm({ filterOptions, initial, compact }: SearchFormProps) {
  return <TravelSearch filterOptions={filterOptions} initial={initial} compact={compact} />;
}

/** Scheda Pacchetti volo + hotel: catalogo /packages filtrato sui pacchetti con volo (`mode=flight_hotel`). */
function PackagesForm({ filterOptions, initial, compact }: SearchFormProps) {
  const renderLocale = useRenderLocale();
  const [destination, setDestination] = useState(initial.destination || "");
  const [airport, setAirport] = useState(initial.airport || "");
  const [month, setMonth] = useState(initial.month || "");
  const [rooms, setRooms] = useState<SearchRoom[]>(() => { try { return parseSearchRooms(initial.rooms) || defaultSearchRooms(); } catch { return defaultSearchRooms(); } });
  const [guestsOpen, setGuestsOpen] = useState(false);
  const [guestError, setGuestError] = useState(false);
  const [searching, setSearching] = useState(false);
  const destinations = useMemo(() => (filterOptions?.destinations || []).map((item) => ({ value: item.slug, label: item.name, detail: item.country })), [filterOptions]);
  const months = useMemo(() => upcomingMonths(renderLocale), [renderLocale]);
  useEffect(() => { const reset = () => setSearching(false); window.addEventListener("pageshow", reset); return () => window.removeEventListener("pageshow", reset); }, []);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    if (rooms.some((room) => room.children.includes(null))) { event.preventDefault(); setGuestError(true); setGuestsOpen(true); return; }
    setGuestsOpen(false); setSearching(true);
  };
  return localize(<form className={`${base.search} ${compact ? base.compact : ""}`} action="/pacchetti#catalogo" method="get" onSubmit={submit} noValidate>
    <input type="hidden" name="tab" value="pacchetti" />
    <input type="hidden" name="mode" value="flight_hotel" />
    <div className={styles.row} data-columns="packages">
      <div className={styles.cell}><SearchAutocomplete label="Destinazione" name="destination" options={destinations} value={destination} onChange={setDestination} /></div>
      <div className={styles.cell}><span className={styles.label}>Aeroporto di partenza</span><CustomSelect label="Aeroporto di partenza" name="airport" value={airport} onChange={setAirport} options={[{ value: "", label: "Tutti gli aeroporti" }, ...(filterOptions?.airports || []).map((item) => ({ value: item.code, label: `${item.city} (${item.code})` }))]} /></div>
      <div className={styles.cell}><span className={styles.label}>Mese di partenza</span><CustomSelect label="Mese di partenza" name="month" value={month} onChange={setMonth} options={[{ value: "", label: "Qualsiasi mese" }, ...months]} /></div>
      <GuestSelector rooms={rooms} onChange={setRooms} open={guestsOpen} onOpenChange={setGuestsOpen} error={guestError} label="Camere e passeggeri" note="L’età dei bambini serve per il prezzo del volo e dell’hotel." />
      <button className={base.submit} type="submit">Cerca {searchIcon}</button>
    </div>
    {searching && createPortal(<div className={base.searching}><PlaneLoader title="Cerchiamo i pacchetti volo + hotel" detail="Controlliamo voli, partenze e disponibilità." /></div>, document.body)}
  </form>, renderLocale);
}

/** Avviso delle schede non ancora attive: il form è pronto ma disattivato, e invitiamo a contattarci. */
function ComingSoon({ tab, children, compact }: { tab: SearchTab; children: ReactNode; compact: boolean }) {
  const renderLocale = useRenderLocale();
  const message = encodeURIComponent(`Ciao Queen Travel, vorrei informazioni su: ${tab.label}.`);
  return localize(<div className={`${base.search} ${compact ? base.compact : ""}`}>
    <div className={styles.soon} role="status">
      <div><strong>{tab.label}: presto disponibile</strong><p>La ricerca online è in preparazione. Nel frattempo scrivici: organizziamo noi il servizio per il tuo viaggio.</p></div>
      <div className={styles.soonActions}><a className={styles.whatsapp} href={`${WHATSAPP}${message}`} target="_blank" rel="noreferrer">Scrivici su WhatsApp</a><a className={styles.contact} href="/contatti">Contattaci</a></div>
    </div>
    <fieldset className={styles.preview} disabled aria-label={`Ricerca ${tab.label} (non ancora disponibile)`}>{children}</fieldset>
  </div>, renderLocale);
}

const noop = () => {};

/** Volo: aeroporto di partenza, destinazione, andata/ritorno, passeggeri. */
function FlightForm({ tab, filterOptions, compact }: SearchFormProps) {
  const destinations = (filterOptions?.destinations || []).map((item) => ({ value: item.slug, label: item.name, detail: item.country }));
  return <ComingSoon tab={tab} compact={compact}><div className={styles.row} data-columns="flight">
    <div className={styles.cell}><span className={styles.label}>Aeroporto di partenza</span><CustomSelect label="Aeroporto di partenza" name="airport" defaultValue="" options={[{ value: "", label: "Scegli l’aeroporto" }, ...(filterOptions?.airports || []).map((item) => ({ value: item.code, label: `${item.city} (${item.code})` }))]} /></div>
    <div className={styles.cell}><SearchAutocomplete label="Destinazione" name="destination" options={destinations} value="" onChange={noop} /></div>
    <div className={styles.cell}><DateRangePicker label="Andata e ritorno" startLabel="Andata" endLabel="Ritorno" checkIn="" checkOut="" min={addDays(todayRome(), 1)} disabled={false} open={false} onOpenChange={noop} onChange={noop} /></div>
    <GuestSelector single rooms={defaultSearchRooms()} onChange={noop} open={false} onOpenChange={noop} error={false} name="passengers" />
    <button className={base.submit} type="submit">Cerca {searchIcon}</button>
  </div></ComingSoon>;
}

/** Transfer: da (aeroporto/hotel), a, data e ora, passeggeri, bagagli. */
function TransferForm({ tab, filterOptions, compact }: SearchFormProps) {
  const places = (filterOptions?.departures || []).map((value) => ({ value, label: value }));
  return <ComingSoon tab={tab} compact={compact}><div className={styles.row} data-columns="transfer">
    <div className={styles.cell}><SearchAutocomplete label="Da (aeroporto o hotel)" name="from" options={places} value="" onChange={noop} freeText placeholder="Aeroporto o hotel" /></div>
    <div className={styles.cell}><SearchAutocomplete label="A" name="to" options={places} value="" onChange={noop} freeText placeholder="Hotel o aeroporto" /></div>
    <label className={`${base.date} ${styles.cell}`}><span>Data e ora</span><input type="datetime-local" name="datetime" /></label>
    <GuestSelector single rooms={defaultSearchRooms()} onChange={noop} open={false} onOpenChange={noop} error={false} name="passengers" />
    <div className={styles.cell}><span className={styles.label}>Bagagli</span><CustomSelect label="Bagagli" name="luggage" defaultValue="2" options={Array.from({ length: 10 }, (_, value) => ({ value: String(value), label: `${value} ${value === 1 ? "bagaglio" : "bagagli"}` }))} /></div>
    <button className={base.submit} type="submit">Cerca {searchIcon}</button>
  </div></ComingSoon>;
}

/** Escursioni: destinazione, data, partecipanti, categoria. */
function ExcursionForm({ tab, filterOptions, compact }: SearchFormProps) {
  const destinations = (filterOptions?.destinations || []).map((item) => ({ value: item.slug, label: item.name, detail: item.country }));
  return <ComingSoon tab={tab} compact={compact}><div className={styles.row} data-columns="excursion">
    <div className={styles.cell}><SearchAutocomplete label="Destinazione" name="destination" options={destinations} value="" onChange={noop} /></div>
    <label className={`${base.date} ${styles.cell}`}><span>Data</span><input type="date" name="date" /></label>
    <GuestSelector single rooms={defaultSearchRooms()} onChange={noop} open={false} onOpenChange={noop} error={false} label="Partecipanti" name="passengers" />
    <div className={styles.cell}><span className={styles.label}>Categoria</span><CustomSelect label="Categoria" name="category" defaultValue="" options={[{ value: "", label: "Tutte le categorie" }, ...EXCURSION_CATEGORIES.map((value) => ({ value, label: value }))]} /></div>
    <button className={base.submit} type="submit">Cerca {searchIcon}</button>
  </div></ComingSoon>;
}

/** Un form per scheda: per una nuova scheda basta aggiungere qui il suo componente. */
export const SEARCH_FORMS: Record<SearchTabId, ComponentType<SearchFormProps>> = {
  hotel: HotelForm,
  pacchetti: PackagesForm,
  volo: FlightForm,
  transfer: TransferForm,
  escursioni: ExcursionForm,
};
