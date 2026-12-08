"use client";
import { localize } from "@/lib/localize";
import { useLocale as useRenderLocale } from "@/app/components/LanguageProvider";

import type { ValidationErrors } from "@/app/data/travelPackages";
import type { Passenger } from "@/lib/booking-types";
import { todayRome } from "@/lib/format";
import styles from "./booking.module.css";

export function FieldErrors({ errors, path }: { errors?: ValidationErrors; path: string }) {
  const renderLocale = useRenderLocale(); return localize(<>{errors?.[path]?.map((message) => <small className={styles.errorText} key={message}>{message}</small>)}</>, renderLocale); }
export function ErrorSummary({ errors }: { errors: ValidationErrors }) { return Object.keys(errors).length ? <div role="alert" className={styles.error}><strong>Controlla i dati indicati:</strong><ul>{Object.entries(errors).map(([path, messages]) => <li key={path}>{messages.join(" ")}</li>)}</ul></div> : null; }
export function PassengerFields({ passenger, onChange, index, required = false, errors = {}, birthReadOnly = false, documents = true }: { passenger: Passenger; onChange: (next: Passenger) => void; index: number; required?: boolean; errors?: ValidationErrors; birthReadOnly?: boolean; documents?: boolean }) {
  const renderLocale = useRenderLocale();
  const field = (key: keyof Passenger, label: string, type = "text", mandatory = false) => <label className={styles.field}><span>{label}{mandatory ? " *" : ""}</span><input type={type} value={passenger[key] ?? ""} onChange={(event) => onChange({ ...passenger, [key]: event.target.value })} required={mandatory} max={key === "birth_date" ? todayRome() : undefined} readOnly={key === "birth_date" && birthReadOnly} autoComplete="off" /><FieldErrors path={`passengers.${index}.${key}`} errors={errors} /></label>;
  return localize(<div className={styles.stack}><div className={styles.grid}>{field("first_name", "Nome", "text", required)}{field("last_name", "Cognome", "text", required)}{field("birth_date", "Data di nascita", "date", true)}<label className={styles.field}><span>Sesso{required ? " *" : ""}</span><select value={passenger.gender ?? ""} onChange={(event) => onChange({ ...passenger, gender: event.target.value as Passenger["gender"] })} required={required}><option value="">Seleziona</option><option value="M">M</option><option value="F">F</option></select><FieldErrors errors={errors} path={`passengers.${index}.gender`} /></label></div>{documents && <details className={styles.details}><summary>Documenti e altri dati facoltativi</summary><div className={styles.grid}>{field("tax_code", "Codice fiscale")}{field("nationality", "Nazionalità")}<label className={styles.field}><span>Tipo documento</span><select value={passenger.document_type ?? ""} onChange={(event) => onChange({ ...passenger, document_type: event.target.value as Passenger["document_type"] })}><option value="">Seleziona</option><option value="identity_card">Carta d’identità</option><option value="passport">Passaporto</option></select><FieldErrors errors={errors} path={`passengers.${index}.document_type`} /></label>{field("document_number", "Numero documento")}{field("document_expiry", "Scadenza documento", "date")}</div></details>}</div>, renderLocale);
}
