"use client";
import { localize } from "@/lib/localize";
import { useLocale as useRenderLocale } from "@/app/components/LanguageProvider";

import type { ValidationErrors } from "@/app/data/travelPackages";
import type { Passenger } from "@/lib/booking-types";
import { useState } from "react";
import { ageAt, italianDate, todayRome } from "@/lib/format";
import { birthDateFromAge, GUEST_ADULT_FROM_AGE } from "@/lib/stays";
import styles from "./booking.module.css";

export function FieldErrors({ errors, path }: { errors?: ValidationErrors; path: string }) {
  const renderLocale = useRenderLocale(); return localize(<>{errors?.[path]?.map((message) => <small className={styles.errorText} key={message}>{message}</small>)}</>, renderLocale); }
export function ErrorSummary({ errors }: { errors: ValidationErrors }) { return Object.keys(errors).length ? <div role="alert" className={styles.error}><strong>Controlla i dati indicati:</strong><ul>{Object.entries(errors).map(([path, messages]) => <li key={path}>{messages.join(" ")}</li>)}</ul></div> : null; }
const MONTHS = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];

/**
 * Data di nascita di un minore di cui conosciamo già l'età all'arrivo: bastano giorno e mese,
 * l'anno è l'unico compatibile con quell'età (§9.1). Mostra la data completa per controllo.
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
    {passenger.birth_date ? <small className={styles.birthResult}>Nato/a il {italianDate(passenger.birth_date)}</small> : invalid ? <small className={styles.errorText}>Questa data non esiste: controlla giorno e mese.</small> : <small className={styles.muted}>L’anno lo calcoliamo noi dall’età indicata nella ricerca.</small>}
    <FieldErrors path={`passengers.${index}.birth_date`} errors={errors} /><FieldErrors path={`passengers.${index}.age`} errors={errors} />
  </fieldset>, renderLocale);
}

/** `ageAt`: data a cui si riferisce l'età del viaggiatore (check-in del soggiorno), se è stato aggiunto con la sola età. */
export function PassengerFields({ passenger, onChange, index, required = false, errors = {}, birthReadOnly = false, documents = true, ageAtDate }: { passenger: Passenger; onChange: (next: Passenger) => void; index: number; required?: boolean; errors?: ValidationErrors; birthReadOnly?: boolean; documents?: boolean; ageAtDate?: string }) {
  const renderLocale = useRenderLocale();
  const minorWithAge = passenger.age != null && passenger.age < GUEST_ADULT_FROM_AGE && !!ageAtDate && !birthReadOnly;
  const adultTooYoung = passenger.age != null && passenger.age >= GUEST_ADULT_FROM_AGE && !!ageAtDate && !!passenger.birth_date && ageAt(passenger.birth_date, ageAtDate) < GUEST_ADULT_FROM_AGE;
  const field = (key: keyof Passenger, label: string, type = "text", mandatory = false) => <label className={styles.field}><span>{label}{mandatory ? " *" : ""}</span><input type={type} value={passenger[key] ?? ""} onChange={(event) => onChange({ ...passenger, [key]: event.target.value })} required={mandatory} max={key === "birth_date" ? todayRome() : undefined} readOnly={key === "birth_date" && birthReadOnly} autoComplete="off" /><FieldErrors path={`passengers.${index}.${key}`} errors={errors} /></label>;
  return localize(<div className={styles.stack}><div className={styles.grid}>{field("first_name", "Nome", "text", required)}{field("last_name", "Cognome", "text", required)}{minorWithAge ? null : field("birth_date", "Data di nascita", "date", true)}<label className={styles.field}><span>Sesso{required ? " *" : ""}</span><select value={passenger.gender ?? ""} onChange={(event) => onChange({ ...passenger, gender: event.target.value as Passenger["gender"] })} required={required}><option value="">Seleziona</option><option value="M">M</option><option value="F">F</option></select><FieldErrors errors={errors} path={`passengers.${index}.gender`} /></label></div>{minorWithAge && <MinorBirthDate passenger={passenger} onChange={onChange} index={index} errors={errors} at={ageAtDate!} />}{adultTooYoung && <small className={styles.errorText}>Con questa data risulta minorenne all’arrivo: nella ricerca era indicato come adulto. Controlla la data oppure modifica gli ospiti del soggiorno.</small>}{documents && <details className={styles.details}><summary>Documenti e altri dati facoltativi</summary><div className={styles.grid}>{field("tax_code", "Codice fiscale")}{field("nationality", "Nazionalità")}<label className={styles.field}><span>Tipo documento</span><select value={passenger.document_type ?? ""} onChange={(event) => onChange({ ...passenger, document_type: event.target.value as Passenger["document_type"] })}><option value="">Seleziona</option><option value="identity_card">Carta d’identità</option><option value="passport">Passaporto</option></select><FieldErrors errors={errors} path={`passengers.${index}.document_type`} /></label>{field("document_number", "Numero documento")}{field("document_expiry", "Scadenza documento", "date")}</div></details>}</div>, renderLocale);
}
