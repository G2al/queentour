"use client";
import { localize } from "@/lib/localize";
import { useLocale as useRenderLocale } from "@/app/components/LanguageProvider";

import type { ValidationErrors } from "@/app/data/travelPackages";
import type { BirthPlace, Passenger } from "@/lib/booking-types";
import { useEffect, useId, useState } from "react";
import { travelRequest } from "@/lib/client-api";
import { ageAt, italianDate, todayRome } from "@/lib/format";
import { birthDateFromAge, GUEST_ADULT_FROM_AGE } from "@/lib/stays";
import styles from "./booking.module.css";

export function FieldErrors({ errors, path }: { errors?: ValidationErrors; path: string }) {
  const renderLocale = useRenderLocale(); return localize(<>{errors?.[path]?.map((message) => <small className={styles.errorText} key={message}>{message}</small>)}</>, renderLocale); }
export function ErrorSummary({ errors }: { errors: ValidationErrors }) { return Object.keys(errors).length ? <div role="alert" className={styles.error}><strong>Controlla i dati indicati:</strong><ul>{Object.entries(errors).map(([path, messages]) => <li key={path}>{messages.join(" ")}</li>)}</ul></div> : null; }

/** Come chiamiamo il viaggiatore nei titoli: il primo è sempre il "1° adulto". */
export function travellerTitle(index: number) { return index === 0 ? "1° adulto" : `Viaggiatore ${index + 1}`; }

/** Messaggio del limite giornaliero dell'agenzia (422 `limit`): va mostrato così com'è, non nell'elenco dei campi. */
export function splitLimitError(errors: ValidationErrors) {
  const { limit, ...rest } = errors;
  return { limit: limit?.[0] ?? "", errors: rest };
}

const MONTHS = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];

/**
 * Data di nascita di un minore di cui conosciamo già l'età all'arrivo (pacchetti con volo): bastano giorno e mese,
 * l'anno è l'unico compatibile con quell'età. Mostra la data completa per controllo.
 */
function MinorBirthDate({ passenger, onChange, index, errors, at }: { passenger: Passenger; onChange: (next: Passenger) => void; index: number; errors: ValidationErrors; at: string }) {
  const renderLocale = useRenderLocale();
  const [draft, setDraft] = useState(() => { const [, month, day] = passenger.birth_date ? passenger.birth_date.split("-").map(Number) : []; return { day: day ? String(day) : "", month: month ? String(month) : "" }; });
  const age = passenger.age ?? 0;
  const update = (next: { day: string; month: string }) => {
    setDraft(next);
    const birth = next.day && next.month ? birthDateFromAge(Number(next.day), Number(next.month), age, at) : null;
    onChange({ ...passenger, birth_date: birth ?? "" });
  };
  const invalid = !!draft.day && !!draft.month && !passenger.birth_date;
  return localize(<fieldset className={styles.birthFields}>
    <legend>Data di nascita * <small>· {age} {age === 1 ? "anno" : "anni"} all’arrivo del {italianDate(at)}</small></legend>
    <div className={styles.birthRow}>
      <label className={styles.field}><span>Giorno</span><select value={draft.day} onChange={(event) => update({ ...draft, day: event.target.value })}><option value="">Giorno</option>{Array.from({ length: 31 }, (_, value) => <option key={value} value={value + 1}>{value + 1}</option>)}</select></label>
      <label className={styles.field}><span>Mese</span><select value={draft.month} onChange={(event) => update({ ...draft, month: event.target.value })}><option value="">Mese</option>{MONTHS.map((name, value) => <option key={name} value={value + 1}>{name}</option>)}</select></label>
    </div>
    {passenger.birth_date ? <span className={styles.birthResult}>Nato/a il {italianDate(passenger.birth_date)}</span> : invalid ? <small className={styles.errorText}>Questa data non esiste: controlla giorno e mese.</small> : <span className={styles.hint}>L’anno lo calcoliamo noi dall’età indicata nella ricerca.</span>}
    <FieldErrors path={`passengers.${index}.birth_date`} errors={errors} /><FieldErrors path={`passengers.${index}.age`} errors={errors} />
  </fieldset>, renderLocale);
}

const SMALL_WORDS = new Set(["di", "del", "della", "dei", "delle", "de", "da", "in", "sul", "sulla", "al", "e", "ed"]);
/** I nomi arrivano in maiuscolo ("CASALNUOVO DI NAPOLI"): li mostriamo come "Casalnuovo di Napoli". Si invia solo il codice. */
const placeName = (name: string) => name.toLowerCase().replace(/[\p{L}]+/gu, (word, offset: number) => offset > 0 && SMALL_WORDS.has(word) ? word : word.charAt(0).toUpperCase() + word.slice(1));
const placeLabel = (place: BirthPlace) => place.type === "country" ? `${placeName(place.name)} (estero)` : place.province ? `${placeName(place.name)} (${place.province})` : placeName(place.name);

/** Luogo di nascita con autocompletamento (GET /birth-places): si invia il codice, il nome serve solo a mostrarlo. */
function BirthPlaceField({ passenger, onChange, index, errors, required }: { passenger: Passenger; onChange: (next: Passenger) => void; index: number; errors: ValidationErrors; required: boolean }) {
  const renderLocale = useRenderLocale();
  const id = useId();
  const query = passenger.birth_place ?? "";
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [found, setFound] = useState<{ query: string; places: BirthPlace[]; failed?: boolean }>({ query: "", places: [] });
  const searchable = query.trim().length >= 2 && !passenger.birth_place_code;
  useEffect(() => {
    if (!searchable) return;
    const term = query.trim();
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      travelRequest<{ data: BirthPlace[] }>(`birth-places?search=${encodeURIComponent(term)}`, { signal: controller.signal })
        .then((result) => { if (!controller.signal.aborted) setFound({ query: term, places: result.data.slice(0, 8) }); })
        .catch(() => { if (!controller.signal.aborted) setFound({ query: term, places: [], failed: true }); });
    }, 300);
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [query, searchable]);
  const current = found.query === query.trim() ? found : null;
  const places = searchable && current ? current.places : [];
  const choose = (place: BirthPlace) => { onChange({ ...passenger, birth_place: placeLabel(place), birth_place_code: place.code }); setOpen(false); };
  const showList = open && searchable;
  return localize(<label className={`${styles.field} ${styles.placeField}`}>
    <span>Luogo di nascita{required ? " *" : ""}</span>
    <input role="combobox" aria-expanded={showList} aria-controls={`${id}-places`} aria-autocomplete="list" aria-activedescendant={showList && places[active] ? `${id}-${active}` : undefined} autoComplete="off" placeholder="Comune italiano o stato estero" value={query}
      onChange={(event) => { onChange({ ...passenger, birth_place: event.target.value, birth_place_code: "" }); setOpen(true); setActive(0); }}
      onFocus={() => setOpen(true)} onBlur={() => window.setTimeout(() => setOpen(false), 120)}
      onKeyDown={(event) => {
        if (!showList || !places.length) return;
        if (event.key === "ArrowDown") { event.preventDefault(); setActive((value) => (value + 1) % places.length); }
        else if (event.key === "ArrowUp") { event.preventDefault(); setActive((value) => (value - 1 + places.length) % places.length); }
        else if (event.key === "Enter") { event.preventDefault(); choose(places[active]); }
        else if (event.key === "Escape") setOpen(false);
      }} />
    {showList && <ul className={styles.placeList} id={`${id}-places`} role="listbox" aria-label="Luoghi di nascita">
      {!current ? <li className={styles.placeEmpty}>Ricerca…</li> : current.failed ? <li className={styles.placeEmpty}>Ricerca non disponibile, riprova tra poco.</li> : !places.length ? <li className={styles.placeEmpty}>Nessun luogo trovato.</li> : places.map((place, position) => <li key={place.code} id={`${id}-${position}`} role="option" aria-selected={position === active} className={styles.placeOption} onPointerDown={(event) => { event.preventDefault(); choose(place); }} onPointerMove={() => setActive(position)}><span>{placeName(place.name)}</span><small>{place.type === "country" ? "Stato estero" : place.province ?? ""}</small></li>)}
    </ul>}
    {query && !passenger.birth_place_code && !showList && <span className={styles.hint}>Scegli il luogo dall’elenco.</span>}
    <FieldErrors path={`passengers.${index}.birth_place_code`} errors={errors} />
  </label>, renderLocale);
}

/** Anteprima del codice fiscale: lo calcola il backend (POST /tax-code), qui non si chiede. */
function TaxCodePreview({ passenger }: { passenger: Passenger }) {
  const renderLocale = useRenderLocale();
  const { first_name, last_name, birth_date, gender, birth_place_code } = passenger;
  const complete = !!(first_name?.trim() && last_name?.trim() && birth_date && gender && birth_place_code);
  const key = complete ? JSON.stringify([first_name!.trim(), last_name!.trim(), birth_date, gender, birth_place_code]) : "";
  const [result, setResult] = useState<{ key: string; code?: string; message?: string }>({ key: "" });
  useEffect(() => {
    if (!key) return;
    const [first, last, birth, sex, place] = JSON.parse(key) as string[];
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      travelRequest<{ data: { taxCode: string } }>("tax-code", { method: "POST", signal: controller.signal, body: JSON.stringify({ first_name: first, last_name: last, birth_date: birth, gender: sex, birth_place_code: place }) })
        .then((response) => { if (!controller.signal.aborted) setResult({ key, code: response.data.taxCode }); })
        .catch((error: Error) => { if (!controller.signal.aborted) setResult({ key, message: error.message }); });
    }, 500);
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [key]);
  const current = result.key === key ? result : null;
  return localize(<div className={styles.taxCode} aria-live="polite">
    <span>Codice fiscale</span>
    {!complete ? <p className={styles.hint}>Lo calcoliamo noi da nome, cognome, data e luogo di nascita e sesso.</p>
      : !current ? <p className={styles.hint}>Calcolo in corso…</p>
      : current.code ? <><strong>{current.code}</strong><p className={styles.hint}>Calcolato automaticamente: controlla che sia corretto.</p></>
      : <p className={styles.hint}>{current.message || "Non riusciamo a calcolarlo ora: lo verificherà Queen Travel."}</p>}
  </div>, renderLocale);
}

/**
 * Dati di un viaggiatore.
 * - Solo Land (`flight` falso): nome e cognome; per i minori anche l'età all'arrivo. Niente data di nascita né sesso.
 * - Pacchetti con volo: data di nascita e sesso per tutti; il 1° adulto (`lead`) anche luogo di nascita e residenza.
 * `ageAtDate`: data a cui si riferisce l'età dei minori aggiunti dalla ricerca (check-in o partenza).
 */
export function PassengerFields({ passenger, onChange, index, required = false, errors = {}, birthReadOnly = false, flight = false, lead = false, ageAtDate }: { passenger: Passenger; onChange: (next: Passenger) => void; index: number; required?: boolean; errors?: ValidationErrors; birthReadOnly?: boolean; flight?: boolean; lead?: boolean; ageAtDate?: string }) {
  const renderLocale = useRenderLocale();
  const minor = passenger.age != null && passenger.age < GUEST_ADULT_FROM_AGE;
  const readOnlyBirth = birthReadOnly && !!passenger.birth_date;
  const minorWithAge = flight && minor && !!ageAtDate && !readOnlyBirth;
  const adultTooYoung = flight && passenger.age != null && !minor && !!ageAtDate && !!passenger.birth_date && ageAt(passenger.birth_date, ageAtDate) < GUEST_ADULT_FROM_AGE;
  const field = (key: keyof Passenger, label: string, options: { type?: string; mandatory?: boolean; autoComplete?: string; className?: string } = {}) => <label className={`${styles.field} ${options.className ?? ""}`}><span>{label}{options.mandatory ? " *" : ""}</span><input type={options.type ?? "text"} value={(passenger[key] as string | undefined) ?? ""} onChange={(event) => onChange({ ...passenger, [key]: event.target.value })} max={key === "birth_date" ? todayRome() : undefined} readOnly={key === "birth_date" && readOnlyBirth} autoComplete={options.autoComplete ?? "off"} /><FieldErrors path={`passengers.${index}.${key}`} errors={errors} /></label>;
  return localize(<div className={styles.stack}>
    <div className={styles.grid}>
      {field("first_name", "Nome", { mandatory: required })}
      {field("last_name", "Cognome", { mandatory: required })}
      {!flight && minor && <label className={styles.field}><span>Età all’arrivo *</span><input type="number" inputMode="numeric" min={0} max={GUEST_ADULT_FROM_AGE - 1} value={passenger.age ?? ""} onChange={(event) => { const value = Math.trunc(Number(event.target.value)); if (event.target.value !== "" && value >= 0 && value < GUEST_ADULT_FROM_AGE) onChange({ ...passenger, age: value }); }} /><span className={styles.hint}>Cambiando l’età il prezzo viene ricalcolato.</span><FieldErrors path={`passengers.${index}.age`} errors={errors} /></label>}
      {flight && !minorWithAge && field("birth_date", "Data di nascita", { type: "date", mandatory: true })}
      {flight && <label className={styles.field}><span>Sesso{required ? " *" : ""}</span><select value={passenger.gender ?? ""} onChange={(event) => onChange({ ...passenger, gender: event.target.value as Passenger["gender"] })}><option value="">Seleziona</option><option value="M">Maschio</option><option value="F">Femmina</option></select><FieldErrors errors={errors} path={`passengers.${index}.gender`} /></label>}
    </div>
    {minorWithAge && <MinorBirthDate passenger={passenger} onChange={onChange} index={index} errors={errors} at={ageAtDate!} />}
    {adultTooYoung && <small className={styles.errorText}>Con questa data risulta minorenne alla partenza: nella ricerca era indicato come adulto. Controlla la data oppure modifica i passeggeri.</small>}
    {flight && lead && <fieldset className={styles.leadFields}>
      <legend>Dati del 1° adulto <small>· richiesti per i pacchetti con volo</small></legend>
      <div className={styles.grid}>
        <BirthPlaceField passenger={passenger} onChange={onChange} index={index} errors={errors} required={required} />
        {field("residence_address", "Indirizzo di residenza", { mandatory: required, autoComplete: "street-address" })}
        {field("residence_city", "Città di residenza", { mandatory: required, autoComplete: "address-level2" })}
        {field("residence_zip", "CAP di residenza", { mandatory: required, autoComplete: "postal-code" })}
      </div>
      <TaxCodePreview passenger={passenger} />
      <FieldErrors path={`passengers.${index}.tax_code`} errors={errors} />
    </fieldset>}
    {flight && <details className={styles.details}><summary>Documento e nazionalità · facoltativi</summary><div className={styles.grid}>{field("nationality", "Nazionalità")}<label className={styles.field}><span>Tipo documento</span><select value={passenger.document_type ?? ""} onChange={(event) => onChange({ ...passenger, document_type: event.target.value as Passenger["document_type"] })}><option value="">Seleziona</option><option value="identity_card">Carta d’identità</option><option value="passport">Passaporto</option></select><FieldErrors errors={errors} path={`passengers.${index}.document_type`} /></label>{field("document_number", "Numero documento")}{field("document_expiry", "Scadenza documento", { type: "date" })}</div></details>}
  </div>, renderLocale);
}
