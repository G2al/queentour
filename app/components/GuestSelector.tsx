"use client";
import type React from "react";
import { useEffect, useId, useRef, useState } from "react";
import { revealBelow } from "@/lib/reveal";
import { createPortal } from "react-dom";
import type { SearchRoom } from "@/lib/search-guests";
import type { Settings } from "@/lib/booking-types";
import { roomOccupants } from "@/lib/search-guests";
import { useResource } from "./booking/useResources";
import { useLocale } from "./LanguageProvider";
import { localize } from "@/lib/localize";
import CustomSelect from "./CustomSelect";
import styles from "./GuestSelector.module.css";
/** Adulti dai 18 anni e minori con l'età reale (§1.2): le fasce d'età di ogni hotel le applica il backend. `note` spiega le regole dell'hotel, se note. */
/**
 * `single`: solo passeggeri, senza camere (volo, transfer, escursioni): un gruppo fino a 9 persone, inviato come `name`.
 */
export default function GuestSelector({ rooms, onChange, open, onOpenChange, error, note, single = false, label, name = "rooms" }: { rooms: SearchRoom[]; onChange: (rooms: SearchRoom[]) => void; open: boolean; onOpenChange: (open: boolean) => void; error: boolean; note?: string; single?: boolean; label?: string; name?: string }) {
  const maxGuests = single ? 9 : 4;
  const locale = useLocale(); const id = useId(); const trigger = useRef<HTMLButtonElement>(null); const panel = useRef<HTMLDivElement>(null);
  const settings = useResource<Settings>("settings");
  const maxChildAge = settings.data?.child_max_age;
  const [position, setPosition] = useState<React.CSSProperties>({ top: 0, left: 0, width: 380 });
  const [sheet, setSheet] = useState(false);
  useEffect(() => {
    if (!open) return;
    // Sotto il campo, con la pagina che scorre quanto basta (revealBelow); su telefono un foglio dal basso.
    const measure = () => {
      const narrow = innerWidth <= 720; setSheet(narrow);
      const rect = trigger.current?.getBoundingClientRect(); if (!rect || narrow) { setPosition({}); return; }
      const width = Math.min(380, innerWidth - 24); const top = rect.bottom + 8;
      setPosition({ top, left: Math.max(12, Math.min(rect.right - width, innerWidth - width - 12)), width, maxHeight: Math.max(300, innerHeight - top - 12) });
    };
    const outside = (event: PointerEvent) => { const target = event.target as Element; if (!trigger.current?.contains(target) && !panel.current?.contains(target) && !target.closest?.('[role="listbox"]')) onOpenChange(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") { onOpenChange(false); trigger.current?.focus(); } };
    const frame = requestAnimationFrame(() => { measure(); panel.current?.focus({ preventScroll: true }); requestAnimationFrame(() => { if (innerWidth > 720 && trigger.current && panel.current) revealBelow(trigger.current, panel.current.scrollHeight); }); });
    window.addEventListener("resize", measure); window.addEventListener("scroll", measure, true); document.addEventListener("pointerdown", outside); document.addEventListener("keydown", escape);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("resize", measure); window.removeEventListener("scroll", measure, true); document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, [open, onOpenChange]);
  const guests = rooms.reduce((sum, room) => sum + roomOccupants(room), 0);
  const update = (index: number, room: SearchRoom) => onChange(rooms.map((value, i) => i === index ? room : value));
  const counter = (label: string, count: number, min: number, max: number, change: (next: number) => void) => <div className={styles.counter}><span>{label}</span><div><button type="button" aria-label={`${label} −`} disabled={count <= min} onClick={() => change(count - 1)}>−</button><output>{count}</output><button type="button" aria-label={`${label} +`} disabled={count >= max} onClick={() => change(count + 1)}>+</button></div></div>;
  return localize(<div className={styles.root} data-guest-selector><span className={styles.label}>{label ?? (single ? "Passeggeri" : "Camere e ospiti")}</span><button ref={trigger} className={styles.trigger} type="button" aria-haspopup="dialog" aria-expanded={open} aria-controls={id} onClick={() => onOpenChange(!open)}><span className={styles.summary}><svg viewBox="0 0 24 24" aria-hidden="true">{single ? <><circle cx="12" cy="8" r="3.5" /><path d="M5 20c.6-3.6 3.4-5.5 7-5.5s6.4 1.9 7 5.5" /></> : <path d="M4 19v-7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7M4 15h16M7 10V7a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v3" />}</svg>{single ? `${guests} ${guests === 1 ? "passeggero" : "passeggeri"}` : `${rooms.length} ${rooms.length === 1 ? "camera" : "camere"} · ${guests} ${guests === 1 ? "ospite" : "ospiti"}`}</span><svg className={styles.arrow} viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5" /></svg></button><input type="hidden" name={name} value={JSON.stringify(single ? rooms[0] : rooms)} />{open && createPortal(<>{sheet && <div className={styles.backdrop} aria-hidden="true" />}<div ref={panel} tabIndex={-1} role="dialog" aria-label={single ? "Numero di passeggeri" : "Numero di camere e ospiti"} id={id} className={`${styles.panel} ${sheet ? styles.sheet : ""}`} style={position}><header><strong>{single ? "Numero di passeggeri" : "Numero di camere e ospiti"}</strong><button type="button" aria-label="Chiudi ospiti" onClick={() => { onOpenChange(false); trigger.current?.focus(); }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg></button></header>
    {!single && counter("Camere", rooms.length, 1, 4, count => onChange(count > rooms.length ? [...rooms, { adults: 2, children: [] }] : rooms.slice(0, count)))}
    {rooms.map((room, index) => <section key={index} className={styles.room}>{!single && <h3>Camera {index + 1}</h3>}<div className={styles.counters}>{counter(maxChildAge != null ? `Adulti (${maxChildAge + 1}+)` : "Adulti", room.adults, 1, maxGuests - room.children.length, adults => update(index, { ...room, adults }))}{counter(maxChildAge != null ? `Bambini e ragazzi (0–${maxChildAge})` : "Bambini", room.children.length, 0, maxChildAge != null ? maxGuests - room.adults : 0, count => update(index, { ...room, children: count > room.children.length ? [...room.children, null] : room.children.slice(0, count) }))}</div>{room.children.length > 0 && <div className={styles.ages}><p>Età dei bambini e ragazzi all’arrivo</p>{room.children.map((age, child) => <div key={child}><span>Minore {child + 1}</span><CustomSelect label={`Età minore ${child + 1}`} value={age == null ? "" : String(age)} onChange={value => update(index, { ...room, children: room.children.map((current, position) => position === child ? value === "" ? null : Number(value) : current) })} options={[{ value: "", label: "Seleziona età" }, ...Array.from({ length: (maxChildAge ?? 0) + 1 }, (_, value) => ({ value: String(value), label: `${value} ${value === 1 ? "anno" : "anni"}` }))]} /></div>)}</div>}</section>)}
    <p className={styles.hint}>{single ? "Fino a 9 passeggeri, con almeno un adulto. Indica l’età reale di ogni minore." : <>Massimo 4 ospiti per camera. Indica l’età di ogni minore all’arrivo: il prezzo segue le regole dell’hotel. {note ?? ""}</>}</p>{settings.error && <p className={styles.error}>{settings.error}<button type="button" onClick={settings.retry}>Riprova</button></p>}{error && rooms.some(room => room.children.includes(null)) && <p className={styles.error} role="alert">Seleziona l’età di ogni bambino.</p>}<button type="button" className={styles.done} disabled={rooms.some(room => room.children.includes(null))} onClick={() => { if (rooms.every(room => !room.children.includes(null))) { onOpenChange(false); trigger.current?.focus(); } }}>Fatto</button>
  </div></>, document.body)}</div>, locale);
}
