"use client";
import { localize } from "@/lib/localize";
import { useLocale as useRenderLocale } from "@/app/components/LanguageProvider";

import { useEffect, useMemo, useState } from "react";
import type { PackageFilters } from "@/app/data/travelPackages";
import GuestSelector from "./GuestSelector";
import { defaultSearchRooms, parseSearchRooms } from "@/lib/search-guests";
import CustomSelect from "./CustomSelect";
import SearchAutocomplete from "./SearchAutocomplete";
import { addDays, todayRome } from "@/lib/format";
import { createPortal } from "react-dom";
import PlaneLoader from "./PlaneLoader";
import styles from "./TravelSearch.module.css";
export type SearchValues = { destination?: string; type?: string; check_in?: string; check_out?: string; search?: string; stars?: string; rooms?: string };
export default function TravelSearch({ filterOptions, initial = {}, compact = false }: { filterOptions: PackageFilters | null; initial?: SearchValues; compact?: boolean }) {
  const renderLocale = useRenderLocale();
  const [rooms, setRooms] = useState(() => parseSearchRooms(initial.rooms) || defaultSearchRooms());
  const [guestsOpen, setGuestsOpen] = useState(false);
  const [guestError, setGuestError] = useState(false);
  const [searching, setSearching] = useState(false);
  const [destination, setDestination] = useState(initial.destination || "");
  const [arrival, setArrival] = useState(initial.check_in || ""); const [departure, setDeparture] = useState(initial.check_out || "");
  const [flexible, setFlexible] = useState(!initial.check_in); const [hotel, setHotel] = useState(initial.search || "");
  const [hotels, setHotels] = useState<{ value: string; label: string; detail?: string }[]>([]); const [loading, setLoading] = useState(false);
  const destinations = useMemo(() => (filterOptions?.destinations || []).map(item => ({ value: item.slug, label: item.name, detail: item.country })), [filterOptions]);
  useEffect(() => {
    const controller = new AbortController(); const timer = setTimeout(async () => {
      setLoading(true);
      try { const query = new URLSearchParams({ destination, search: hotel }); const response = await fetch(`/api/search-options?${query}`, { signal: controller.signal }); if (response.ok) setHotels((await response.json()).data); }
      catch { /* Il nome digitato rimane comunque ricercabile. */ } finally { if (!controller.signal.aborted) setLoading(false); }
    }, 350);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [destination, hotel]);
  // Tornando indietro il browser può ripristinare la pagina con l'attesa ancora aperta.
  useEffect(() => { const reset = () => setSearching(false); window.addEventListener("pageshow", reset); return () => window.removeEventListener("pageshow", reset); }, []);
  return localize(<form className={`${styles.search} ${compact ? styles.compact : ""}`} action="/pacchetti#catalogo" method="get" onSubmit={(event) => { if (rooms.some(room => room.children.includes(null))) { event.preventDefault(); setGuestError(true); setGuestsOpen(true); return; } setGuestsOpen(false); setSearching(true); }}>
    <div className={styles.topRow}>
      <SearchAutocomplete label="Destinazione" name="destination" options={destinations} value={destination} onChange={(next) => { setDestination(next); setHotel(""); }} />
      <label className={styles.date}><span>Data di arrivo</span><input type="date" name="check_in" aria-label="Data di arrivo" min={todayRome()} disabled={flexible} required={!flexible} value={arrival} onChange={(event) => { setArrival(event.target.value); if (departure <= event.target.value) setDeparture(""); }} /></label>
      <label className={styles.date}><span>Data di partenza</span><input type="date" name="check_out" aria-label="Data di partenza" min={arrival ? addDays(arrival, 1) : todayRome()} disabled={flexible} required={!flexible} value={departure} onChange={(event) => setDeparture(event.target.value)} /></label>
      <GuestSelector rooms={rooms} onChange={setRooms} open={guestsOpen} onOpenChange={setGuestsOpen} error={guestError} />
      <button className={styles.submit} type="submit">Cerca <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/></svg></button>
    </div>
    <div className={styles.bottomRow}>
      <CustomSelect label="Numero di stelle" name="stars" defaultValue={initial.stars || ""} options={[{ value: "", label: "Tutte le stelle" }, ...[5, 4, 3, 2, 1].map(stars => ({ value: String(stars), label: `${stars} ${stars === 1 ? "stella" : "stelle"}` }))]} />
      <CustomSelect label="Tipo di offerta" name="type" defaultValue={initial.type || ""} options={[{ value: "", label: "Tutte le categorie" }, ...(filterOptions?.types || []).map(type => ({ value: type.key, label: type.label }))]} />
      <SearchAutocomplete hideLabel label="Nome hotel" name="search" value={hotel} onChange={setHotel} options={hotels} loading={loading} freeText />
      <label className={styles.flexible}><input type="checkbox" checked={flexible} onChange={(event) => setFlexible(event.target.checked)} /><span>Non ho deciso le date</span></label>
    </div>
    {searching && createPortal(<div className={styles.searching}><PlaneLoader title="Cerchiamo le soluzioni migliori per te" detail={arrival && departure ? "Controlliamo camere, prezzi e disponibilità di ogni hotel per le tue date." : "Prepariamo le proposte più adatte."} /></div>, document.body)}
  </form>, renderLocale);
}
