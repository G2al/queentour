"use client";
import { localize } from "@/lib/localize";
import { useLocale as useRenderLocale } from "@/app/components/LanguageProvider";

import { FormEvent, useEffect, useMemo, useState } from "react";
import type { PackageFilters } from "@/app/data/travelPackages";
import GuestSelector from "./GuestSelector";
import { defaultSearchRooms, parseSearchRooms } from "@/lib/search-guests";
import CustomSelect from "./CustomSelect";
import SearchAutocomplete from "./SearchAutocomplete";
import { addDays, todayRome } from "@/lib/format";
import { checkSearchDates } from "@/lib/search-validation";
import { STAR_OPTIONS } from "@/lib/search-options";
import DateRangePicker from "./DateRangePicker";
import { createPortal } from "react-dom";
import PlaneLoader from "./PlaneLoader";
import styles from "./TravelSearch.module.css";
export type SearchValues = { destination?: string; type?: string; check_in?: string; check_out?: string; search?: string; stars?: string; rooms?: string; airport?: string; month?: string; mode?: string; tab?: string };
export default function TravelSearch({ filterOptions, initial = {}, compact = false }: { filterOptions: PackageFilters | null; initial?: SearchValues; compact?: boolean }) {
  const renderLocale = useRenderLocale();
  const [rooms, setRooms] = useState(() => parseSearchRooms(initial.rooms) || defaultSearchRooms());
  const [guestsOpen, setGuestsOpen] = useState(false);
  const [guestError, setGuestError] = useState(false);
  const [searching, setSearching] = useState(false);
  const [destination, setDestination] = useState(initial.destination || "");
  // Date del link solo se ancora valide: una data passata ripartirebbe da un errore.
  const initialDates = checkSearchDates(initial.check_in, initial.check_out, todayRome()).ok;
  const [arrival, setArrival] = useState(initialDates ? initial.check_in || "" : ""); const [departure, setDeparture] = useState(initialDates ? initial.check_out || "" : "");
  const [flexible, setFlexible] = useState(false); const [hotel, setHotel] = useState(initial.search || "");
  const [calendarOpen, setCalendarOpen] = useState(false); const [dateError, setDateError] = useState("");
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
  const submit = (event: FormEvent<HTMLFormElement>) => {
    if (rooms.some(room => room.children.includes(null))) { event.preventDefault(); setGuestError(true); setGuestsOpen(true); return; }
    if (!flexible) {
      const check = arrival || departure ? checkSearchDates(arrival, departure, todayRome()) : { ok: false as const, field: "check_in" as const, message: "Scegli le date del soggiorno, oppure seleziona «Non ho deciso le date»." };
      if (!check.ok) { event.preventDefault(); setDateError(check.message); setCalendarOpen(true); return; }
    }
    setGuestsOpen(false); setCalendarOpen(false); setSearching(true);
  };
  return localize(<form className={`${styles.search} ${compact ? styles.compact : ""}`} action="/pacchetti#catalogo" method="get" onSubmit={submit} noValidate>
    <div className={styles.topRow}>
      <div className={styles.destination}><SearchAutocomplete label="Destinazione" name="destination" options={destinations} value={destination} onChange={(next) => { setDestination(next); setHotel(""); }} /></div>
      <div className={styles.dates}><DateRangePicker aside={<label className={styles.flexible}><input type="checkbox" checked={flexible} onChange={(event) => { setFlexible(event.target.checked); setDateError(""); setCalendarOpen(false); }} /><span>Non ho deciso le date</span></label>} checkIn={arrival} checkOut={departure} min={addDays(todayRome(), 1)} disabled={flexible} error={dateError} open={calendarOpen} onOpenChange={setCalendarOpen} names={{ checkIn: "check_in", checkOut: "check_out" }} onChange={(checkIn, checkOut) => { setArrival(checkIn); setDeparture(checkOut); setDateError(""); }} /></div>
      <GuestSelector rooms={rooms} onChange={setRooms} open={guestsOpen} onOpenChange={setGuestsOpen} error={guestError} />
      <button className={styles.submit} type="submit">Cerca <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/></svg></button>
    </div>
    <div className={styles.bottomRow}>
      <CustomSelect label="Stelle · facoltativo" name="stars" defaultValue={initial.stars || ""} options={STAR_OPTIONS} />
      <CustomSelect label="Tipo di offerta" name="type" defaultValue={initial.type || ""} options={[{ value: "", label: "Tutti i tipi di offerta" }, ...(filterOptions?.types || []).map(type => ({ value: type.key, label: type.label }))]} />
      <SearchAutocomplete hideLabel label="Nome hotel" name="search" value={hotel} onChange={setHotel} options={hotels} loading={loading} freeText />
    </div>
    {searching && createPortal(<div className={styles.searching}><PlaneLoader title="Cerchiamo le soluzioni migliori per te" detail={arrival && departure && !flexible ? "Controlliamo camere, prezzi e disponibilità di ogni hotel per le tue date." : "Prepariamo le proposte più adatte."} /></div>, document.body)}
  </form>, renderLocale);
}
